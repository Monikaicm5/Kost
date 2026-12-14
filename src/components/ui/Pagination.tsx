import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../../i18n';

export function Pagination({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const { t, fmt } = useI18n();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-[13px] text-muted">
      <span>{t('common.showing', { from: fmt.int(from), to: fmt.int(to), total: fmt.int(total) })}</span>
      <div className="flex gap-1">
        <button
          type="button"
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-line-strong bg-white px-2.5 font-medium text-carbon hover:bg-paper disabled:opacity-40"
          onClick={() => onPage(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft size={14} aria-hidden /> {t('common.previous')}
        </button>
        <button
          type="button"
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-line-strong bg-white px-2.5 font-medium text-carbon hover:bg-paper disabled:opacity-40"
          onClick={() => onPage(page + 1)}
          disabled={page >= pages}
        >
          {t('common.next')} <ChevronRight size={14} aria-hidden />
        </button>
      </div>
    </div>
  );
}
