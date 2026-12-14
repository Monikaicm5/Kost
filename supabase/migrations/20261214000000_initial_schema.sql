-- KOSTS — initial database schema for Supabase (PostgreSQL)
--
-- Not used by the public demo, which runs entirely in the browser.
-- Run this in the Supabase SQL editor (or `supabase db push`) when you are
-- ready to add real accounts. Every business table is owned by a restaurant,
-- and Row Level Security only lets members of that restaurant read or write it.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- People and restaurants
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  created_at timestamptz not null default now()
);

create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  restaurant_type text not null default 'restaurant'
    check (restaurant_type in ('restaurant', 'foodTruck', 'cafe', 'bakery', 'other')),
  currency char(3) not null default 'USD',
  default_target_food_cost_pct numeric(5, 2) not null default 30
    check (default_target_food_cost_pct > 0 and default_target_food_cost_pct <= 100),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);

-- Many-to-many so a restaurant can later have employees (Business plan).
create table public.restaurant_members (
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'manager', 'staff')),
  created_at timestamptz not null default now(),
  primary key (restaurant_id, user_id)
);

create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  language text not null default 'en' check (language in ('en', 'es')),
  active_restaurant_id uuid references public.restaurants (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Ingredients, recipes and menu
-- ---------------------------------------------------------------------------

create table public.ingredients (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  category text not null check (category in ('meat','dairy','vegetables','fruits','grains','oils','seasonings','beverages','packaging','other')),
  supplier text not null default '',
  purchase_price numeric(12, 2) not null check (purchase_price >= 0),
  purchase_quantity numeric(12, 4) not null check (purchase_quantity > 0),
  unit text not null check (unit in ('g','kg','oz','lb','ml','l','fl_oz','cup','tbsp','tsp','gal','unit')),
  updated_at timestamptz not null default now()
);

create table public.ingredient_price_history (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  ingredient_id uuid not null references public.ingredients (id) on delete cascade,
  effective_date date not null default current_date,
  purchase_price numeric(12, 2) not null check (purchase_price >= 0),
  purchase_quantity numeric(12, 4) not null check (purchase_quantity > 0),
  unit text not null,
  created_at timestamptz not null default now()
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  category text not null default 'mains',
  description text not null default '',
  servings numeric(10, 2) not null default 1 check (servings > 0),
  packaging_cost numeric(10, 2) not null default 0 check (packaging_cost >= 0),
  other_direct_cost numeric(10, 2) not null default 0 check (other_direct_cost >= 0),
  selling_price numeric(10, 2) not null check (selling_price >= 0),
  target_food_cost_pct numeric(5, 2) not null default 30 check (target_food_cost_pct > 0 and target_food_cost_pct <= 100),
  monthly_units integer not null default 0 check (monthly_units >= 0),
  updated_at timestamptz not null default now()
);

create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  menu_item_id uuid not null references public.menu_items (id) on delete cascade,
  -- RESTRICT: an ingredient used in a recipe cannot be deleted (same rule as the app).
  ingredient_id uuid not null references public.ingredients (id) on delete restrict,
  quantity numeric(12, 4) not null check (quantity > 0),
  unit text not null
);

-- ---------------------------------------------------------------------------
-- Money in and out
-- ---------------------------------------------------------------------------

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  expense_date date not null,
  amount numeric(12, 2) not null check (amount > 0),
  category text not null check (category in ('rent','payroll','ingredients','utilities','marketing','insurance','equipment','packaging','maintenance','software','deliveryFees','other')),
  description text not null,
  vendor text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.revenue_records (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  sale_date date not null,
  total_sales numeric(12, 2) not null check (total_sales >= 0), -- excludes sales tax and tips
  orders integer not null check (orders > 0),
  channel text not null check (channel in ('dineIn','takeout','delivery','online','catering','other')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index on public.ingredients (restaurant_id);
create index on public.ingredient_price_history (ingredient_id, effective_date);
create index on public.menu_items (restaurant_id);
create index on public.recipe_ingredients (menu_item_id);
create index on public.recipe_ingredients (ingredient_id);
create index on public.expenses (restaurant_id, expense_date);
create index on public.revenue_records (restaurant_id, sale_date);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

-- SECURITY DEFINER so policies can check membership without recursive RLS.
create or replace function public.is_member(rid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.restaurant_members m
    where m.restaurant_id = rid and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_owner(rid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.restaurant_members m
    where m.restaurant_id = rid and m.user_id = auth.uid() and m.role = 'owner'
  );
$$;

alter table public.profiles enable row level security;
alter table public.restaurants enable row level security;
alter table public.restaurant_members enable row level security;
alter table public.user_preferences enable row level security;
alter table public.ingredients enable row level security;
alter table public.ingredient_price_history enable row level security;
alter table public.menu_items enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.expenses enable row level security;
alter table public.revenue_records enable row level security;

create policy "own profile" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

create policy "own preferences" on public.user_preferences
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "members read restaurant" on public.restaurants
  for select using (public.is_member(id));
create policy "signed-in users create restaurant" on public.restaurants
  for insert with check (auth.uid() is not null and created_by = auth.uid());
create policy "owners update restaurant" on public.restaurants
  for update using (public.is_owner(id)) with check (public.is_owner(id));
create policy "owners delete restaurant" on public.restaurants
  for delete using (public.is_owner(id));

create policy "members see membership" on public.restaurant_members
  for select using (public.is_member(restaurant_id));
create policy "owners manage membership" on public.restaurant_members
  for all using (public.is_owner(restaurant_id)) with check (public.is_owner(restaurant_id));

-- Same rule for every restaurant-owned table: members only.
do $$
declare t text;
begin
  foreach t in array array['ingredients','ingredient_price_history','menu_items','recipe_ingredients','expenses','revenue_records']
  loop
    execute format(
      'create policy "restaurant members" on public.%I for all using (public.is_member(restaurant_id)) with check (public.is_member(restaurant_id));',
      t
    );
  end loop;
end $$;

-- When a user creates a restaurant, make them its owner automatically.
create or replace function public.add_creator_as_owner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.restaurant_members (restaurant_id, user_id, role)
  values (new.id, new.created_by, 'owner');
  return new;
end;
$$;

create trigger restaurants_add_owner
  after insert on public.restaurants
  for each row execute function public.add_creator_as_owner();

-- Create a profile row when someone signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  insert into public.user_preferences (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
