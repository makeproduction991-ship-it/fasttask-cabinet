import type { FC } from 'react';

export type StatusBadgeType = 'dossier' | 'tache' | 'appel' | 'client';

interface StatusBadgeProps {
  statut: string;
  type: StatusBadgeType;
  className?: string;
}

interface StatusConfig {
  label: string;
  badgeClass: string;
}

const STATUS_MAPS: Record<StatusBadgeType, Record<string, StatusConfig>> = {
  dossier: {
    en_cours: { label: 'En cours', badgeClass: 'badge-info' },
    en_attente: { label: 'En attente', badgeClass: 'badge-warning' },
    cloture: { label: 'Clôturé', badgeClass: 'badge-neutral' },
    urgent: { label: 'Urgent', badgeClass: 'badge-danger' },
  },
  tache: {
    a_faire: { label: 'À faire', badgeClass: 'badge-info' },
    en_cours: { label: 'En cours', badgeClass: 'badge-info' },
    en_attente: { label: 'En attente', badgeClass: 'badge-warning' },
    termine: { label: 'Terminé', badgeClass: 'badge-success' },
  },
  appel: {
    nouveau: { label: 'Nouveau', badgeClass: 'badge-info' },
    a_rappeler: { label: 'À rappeler', badgeClass: 'badge-warning' },
    en_attente: { label: 'En attente', badgeClass: 'badge-warning' },
    traite: { label: 'Traité', badgeClass: 'badge-success' },
  },
  client: {
    actif: { label: 'Actif', badgeClass: 'badge-success' },
    inactif: { label: 'Inactif', badgeClass: 'badge-neutral' },
    prospect: { label: 'Prospect', badgeClass: 'badge-info' },
  },
};

const formatFallbackLabel = (statut: string): string => {
  if (!statut) return 'Inconnu';
  const cleaned = statut.replace(/_/g, ' ');
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
};

const StatusBadge: FC<StatusBadgeProps> = ({ statut, type, className = '' }) => {
  const typeMap = STATUS_MAPS[type];
  const config = typeMap?.[statut] ?? {
    label: formatFallbackLabel(statut),
    badgeClass: 'badge-neutral',
  };

  return (
    <span
      className={`badge ${config.badgeClass} gap-1.5 whitespace-nowrap ${className}`.trim()}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {config.label}
    </span>
  );
};

export default StatusBadge;
