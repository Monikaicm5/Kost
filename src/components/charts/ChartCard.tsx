import { Table2, ChartColumn } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useI18n } from '../../i18n';
import { Card, CardHeader } from '../ui/Card';

interface ChartCardProps {
  title: string;
  description?: ReactNode;
  /** Table fallback: column headers and pre-formatted rows. */
  columns: string[];
  rows: string[][];
  legend?: ReactNode;
  children: ReactNode;
  className?: string;
  empty?: boolean;
}

/** Card wrapper for charts, with an accessible table alternative. */
export function ChartCard({ title, description, columns, rows, legend, children, className, empty }: ChartCardProps) {
  const { t } = useI18n();
  const [asTable, setAsTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader
        title={title}
        description={description}
        action={
          !empty && (
            <button
              type="button"
              onClick={() => setAsTable((v) => !v)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12px] font-medium text-muted hover:bg-carbon/5 hover:text-carbon"
              aria-pressed={asTable}
            >
              {asTable ? <ChartColumn size={14} aria-hidden /> : <Table2 size={14} aria-hidden />}
              {asTable ? t('charts.chartView') : t('charts.tableView')}
            </button>
          )
        }
      />
      {legend && !asTable && !empty && <div className="px-5 pt-3">{legend}</div>}
      <div className="px-2 pb-4 pt-3 sm:px-3">
        {empty ? (
          <p className="flex h-48 items-center justify-center text-sm text-muted">{t('charts.noData')}</p>
        ) : asTable ? (
          <div className="max-h-72 overflow-auto px-3">
            <table className="w-full text-[13px]">
              <thead className="sticky top-0 bg-white">
                <tr>
                  {columns.map((c, i) => (
                    <th key={c} scope="col" className={`border-b border-line py-2 font-medium text-muted ${i === 0 ? 'text-left' : 'text-right'}`}>
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-b border-line/60 last:border-0">
                    {r.map((cell, j) => (
                      <td key={j} className={`py-2 tabular ${j === 0 ? 'text-left' : 'text-right'}`}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
    </Card>
  );
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
      {items.map((i) => (
        <li key={i.label} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: i.color }} aria-hidden />
          {i.label}
        </li>
      ))}
    </ul>
  );
}
