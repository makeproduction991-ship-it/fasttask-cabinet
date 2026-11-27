import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api, toQuery } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { EmptyState, PageHeader } from '../../components/admin/AdminUI';
import type { ActivityLog, Tenant } from '../../types/platform';

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [q, setQ] = useState('');
  const [tenantId, setTenantId] = useState('');

  useEffect(() => {
    api.get<{ workspaces: Tenant[] }>('/api/admin/workspaces').then((response) => setTenants(response.workspaces));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      api.get<{ logs: ActivityLog[] }>(`/api/admin/logs${toQuery({ q, tenantId })}`)
        .then((response) => setLogs(response.logs))
        .catch(() => setLogs([]));
    }, 200);
    return () => window.clearTimeout(timer);
  }, [q, tenantId]);

  return (
    <div>
      <PageHeader title="Activity Logs" subtitle="Suivez toutes les actions sensibles réalisées sur la plateforme." />

      <section className="rounded-xl border border-[#E7EAF0] bg-white shadow-sm">
        <div className="flex flex-wrap gap-3 border-b border-[#E7EAF0] p-4">
          <div className="relative min-w-[240px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
            <input className="input-field pl-9" placeholder="Rechercher une action…" value={q} onChange={(event) => setQ(event.target.value)} />
          </div>
          <select className="input-field max-w-[230px]" value={tenantId} onChange={(event) => setTenantId(event.target.value)}>
            <option value="">Tous les espaces</option>
            {tenants.map((tenant) => <option key={tenant.id} value={tenant.id}>{tenant.name}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          {logs.length ? (
            <table className="data-table">
              <thead><tr><th>Date</th><th>Action</th><th>Acteur</th><th>Espace</th><th>Cible</th><th>Détails</th></tr></thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap text-[#64748B]">{formatDateTime(log.createdAt)}</td>
                    <td><span className="badge badge-info">{log.action.replaceAll('_', ' ')}</span></td>
                    <td><div className="font-medium">{log.actorName || 'Système'}</div><div className="text-[11px] text-[#7B8493]">{log.actorEmail || '—'}</div></td>
                    <td className="text-[#64748B]">{log.tenantName || 'Plateforme'}</td>
                    <td className="text-[#64748B]">{log.targetType || '—'}</td>
                    <td className="max-w-[260px] truncate text-[11px] text-[#7B8493]">{JSON.stringify(log.metadata)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="p-5"><EmptyState message="Aucun événement correspondant." /></div>}
        </div>
      </section>
    </div>
  );
}
