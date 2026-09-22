import { AlertCircle, PackageOpen, Search } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: 'empty' | 'search' | 'error';
}

const icons = {
  empty: PackageOpen,
  search: Search,
  error: AlertCircle,
};

export function EmptyState({ title, description, action, icon = 'empty' }: EmptyStateProps) {
  const Icon = icons[icon];
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="p-4 rounded-2xl bg-gray-800/50 text-gray-500 mb-4">
        <Icon className="h-10 w-10" />
      </div>
      <h3 className="text-base font-semibold text-gray-300 mb-1">{title}</h3>
      {description && <p className="text-sm text-gray-500 max-w-xs">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
