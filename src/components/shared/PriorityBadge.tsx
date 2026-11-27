import type { FC } from 'react';
import { AlertCircle, AlertTriangle, Info } from 'lucide-react';
import type { Dossier } from '../../types';

export type PriorityLevel = Dossier['priorite'];

interface PriorityBadgeProps {
  priorite: PriorityLevel;
  showIcon?: boolean;
  className?: string;
}

const PRIORITY_CONFIG: Record<
  PriorityLevel,
  {
    label: string;
    classes: string;
    Icon: typeof Info;
  }
> = {
  normale: {
    label: 'Normale',
    classes: 'bg-blue-50 text-blue-700 border-blue-200/60',
    Icon: Info,
  },
  importante: {
    label: 'Importante',
    classes: 'bg-amber-50 text-amber-700 border-amber-200/60',
    Icon: AlertTriangle,
  },
  urgente: {
    label: 'Urgente',
    classes: 'bg-red-50 text-red-700 border-red-200/60',
    Icon: AlertCircle,
  },
};

const PriorityBadge: FC<PriorityBadgeProps> = ({
  priorite,
  showIcon = true,
  className = '',
}) => {
  const config = PRIORITY_CONFIG[priorite] ?? PRIORITY_CONFIG.normale;
  const { label, classes, Icon } = config;

  return (
    <span
      className={`badge inline-flex items-center gap-1.5 border px-2.5 py-0.5 rounded-full text-xs font-medium ${classes} ${className}`.trim()}
      aria-label={`Priorité : ${label}`}
    >
      {showIcon && <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
};

export default PriorityBadge;
