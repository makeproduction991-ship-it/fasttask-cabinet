import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="w-16 h-16 rounded-2xl bg-[#F6F7F9] border border-[#E7EAF0] flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-[#7B8493]" strokeWidth={1.5} />
      </div>
      <h3 className="text-base font-semibold text-[#202B3C]">{title}</h3>
      <p className="text-sm text-[#7B8493] max-w-sm mt-1.5 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="btn-primary mt-5"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
