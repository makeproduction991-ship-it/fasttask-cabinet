import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Building2, Clock3, ShieldAlert, Users } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { EmptyState, PageHeader, StatCard, StatusPill } from '../../components/admin/AdminUI';
import type { AdminOverview } from '../../types/platform';

export default function AdminDashboard() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<AdminOverview>('/api/admin/overview').then(setData).catch((reason: Error) => setError(reason.message));
  }, []);

  if (error) return <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</div>;
  if (!data) return <div className="py-12 text-center text-sm text-[#7B8493]">Chargement du tableau de bord…</div>;

  return (
    <div>
      <PageHeader
        title="Platform Dashboard"
        subtitle="Vue d’ensemble de la plateforme FastTask et de tous les espaces clients."
        actions={<Link to="/admin/create-workspace" className="btn-primary">Créer un workspace</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Workspaces" value={data.totalWorkspaces} icon={Building2} hint={`${data.activeWorkspaces} actifs`} tone="navy" />
        <StatCard label="Utilisateurs" value={data.totalUsers} icon={Users} hint={`${data.superAdmins} super admin`} />
        <StatCard label="En attente" value={data.pendingWorkspaces} icon={Clock3} hint="Espaces à activer" tone="gold" />
        <StatCard label="Activité du jour" value={data.activityToday} icon={Activity} hint="Événements enregistrés" tone="green" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-xl border border-[#E7EAF0] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-[#E7EAF0] px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-[#101B2B]">Espaces clients récents</h2>
              <p className="mt-1 text-xs text-[#7B8493]">Derniers workspaces créés sur la plateforme.</p>
            </div>
            <Link to="/admin/workspaces" className="inline-flex items-center gap-1 text-xs font-semibold text-[#B99A62] hover:underline">
              Voir tout <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            {data.recentWorkspaces.length ? (
              <table className="data-table">
                <thead><tr><th>Espace</th><th>Secteur</th><th>Statut</th><th>Créé le</th></tr></thead>
                <tbody>
                  {data.recentWorkspaces.map((tenant) => (
                    <tr key={tenant.id}>
                      <td>
                        <div className="font-medium text-[#202B3C]">{tenant.displayName || tenant.name}</div>
                        <div className="text-[11px] text-[#7B8493]">/{tenant.slug}</div>
                      </td>
                      <td className="text-[#64748B]">{tenant.industry || '—'}</td>
                      <td><StatusPill status={tenant.status} /></td>
                      <td className="text-[#64748B]">{formatDateTime(tenant.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <div className="p-5"><EmptyState message="Aucun workspace pour le moment." /></div>}
          </div>
        </section>

        <section className="rounded-xl border border-[#E7EAF0] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-[#E7EAF0] px-5 py-4">
            <h2 className="text-sm font-semibold text-[#101B2B]">Activité récente</h2>
            <Link to="/admin/logs" className="text-xs font-semibold text-[#B99A62] hover:underline">Journal</Link>
          </div>
          <div className="space-y-3 p-5">
            {data.recentActivity.length ? data.recentActivity.map((log) => (
              <div key={log.id} className="flex gap-3 rounded-lg border border-[#E7EAF0] bg-[#F9FAFB] p-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#101B2B]/5 text-[#101B2B]">
                  <ShieldAlert className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#202B3C]">{log.action.replaceAll('_', ' ')}</p>
                  <p className="mt-0.5 truncate text-[11px] text-[#7B8493]">{log.actorName || 'Système'} · {log.tenantName || 'Plateforme'}</p>
                  <p className="mt-0.5 text-[10px] text-[#7B8493]">{formatDateTime(log.createdAt)}</p>
                </div>
              </div>
            )) : <EmptyState message="Aucune activité enregistrée." />}
          </div>
        </section>
      </div>
    </div>
  );
}
