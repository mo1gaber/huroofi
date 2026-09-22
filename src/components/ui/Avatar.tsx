import { cn } from '../../utils';
import { getInitials } from '../../utils';

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeClasses = {
  xs: 'h-6 w-6 text-xs',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
};

const colors = [
  'from-indigo-500 to-violet-500',
  'from-emerald-500 to-teal-500',
  'from-orange-500 to-rose-500',
  'from-cyan-500 to-blue-500',
  'from-pink-500 to-rose-500',
  'from-yellow-500 to-orange-500',
];

function getColorIndex(name: string) {
  return name.charCodeAt(0) % colors.length;
}

export function Avatar({ name, src, size = 'md', className }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn('rounded-full object-cover ring-2 ring-gray-800', sizeClasses[size], className)}
      />
    );
  }

  return (
    <div
      className={cn(
        'rounded-full flex items-center justify-center font-semibold text-white',
        `bg-gradient-to-br ${colors[getColorIndex(name)]}`,
        sizeClasses[size],
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
