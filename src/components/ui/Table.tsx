import { cn } from '../../utils';

interface TableProps {
  headers: string[];
  children: React.ReactNode;
  className?: string;
  emptyMessage?: string;
  isEmpty?: boolean;
}

export function Table({ headers, children, className, emptyMessage, isEmpty }: TableProps) {
  return (
    <div className={cn('overflow-x-auto rounded-xl border border-gray-800', className)}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-800 bg-gray-900/50">
            {headers.map((h) => (
              <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800/50">
          {isEmpty ? (
            <tr>
              <td colSpan={headers.length} className="text-center py-12 text-gray-500">
                {emptyMessage || 'No data available'}
              </td>
            </tr>
          ) : children}
        </tbody>
      </table>
    </div>
  );
}

interface TrProps extends React.HTMLAttributes<HTMLTableRowElement> {
  children: React.ReactNode;
  className?: string;
}

export function Tr({ children, className, ...props }: TrProps) {
  return (
    <tr {...props} className={cn('hover:bg-gray-800/30 transition-colors', className)}>
      {children}
    </tr>
  );
}

export function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <td className={cn('px-4 py-3.5 text-gray-300', className)}>
      {children}
    </td>
  );
}
