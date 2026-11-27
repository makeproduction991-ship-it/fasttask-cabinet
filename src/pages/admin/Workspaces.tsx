import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Palette, Plus, Search } from 'lucide-react';
import { api, toQuery } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { EmptyState, PageHeader, StatusPill } from '../../components/admin/AdminUI';
import type { Tenant, WorkspaceStatus } from '../../types/platform';

const statuses: Array<WorkspaceStatus | ''> = ['', 'Active', 'Pending', 'Suspended', 'Archived'];

export default function WorkspacesPage() {
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState<Tenant[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<WorkspaceStatus | ''>('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(() => {
    api.get<{ workspaces: Tenant[] }>(`/api/admin/workspaces${toQuery({ q: search, status })}`)
      .then((response) => setWorkspaces(response.workspaces))
      .catch((reason: Error) => setError(reason.message));
  }, [search, status]);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => workspaces, [workspaces]);

  const changeStatus = async (tenant: Tenant, next: WorkspaceStatus) => {
    setBusyId(tenant.id);
    setError('');
    try {
      await api.post(`/api/admin/workspaces/${tenant.id}/status`, { status: next });
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erreur inconnue.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div>
      <PageHeader
        title="Clients / Workspaces"
        subtitle="Créez, suivez et administrez les espaces de travail clients."
        actions={<Link to="/admin/create-workspace" className="btn-primary"><Plus className="h-4 w-4" /> Nouveau workspace</Link>}
      />

      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <section className="rounded-xl border border-[#E7EAF0] bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#E7EAF0] p-4">
          <div className="relative min-w-[240px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
            <input className="input-field pl-9" placeholder="Rechercher un espace…" value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <select className="input-field max-w-[180px]" value={status} onChange={(event) => setStatus(event.target.value as WorkspaceStatus | '')}>
            {statuses.map((item) => <option key={item || 'all'} value={item}>{item || 'Tous les statuts'}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto">
          {filtered.length ? (
            <table className="data-table">
              <thead>
                <tr><th>Espace client</th><th>Secteur</th><th>Contact</th><th>Statut</th><th>Création</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filtered.map((tenant) => (
                  <tr key={tenant.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        {tenant.logo ? (
                          <img src={tenant.logo} alt="" className="h-9 w-9 rounded-lg object-contain" />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#101B2B]/5 text-xs font-semibold text-[#101B2B]">
                            {(tenant.displayName || tenant.name).slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="font-medium text-[#202B3C]">{tenant.displayName || tenant.name}</div>
                          <div className="text-[11px] text-[#7B8493]">/{tenant.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="text-[#64748B]">{tenant.industry || '—'}</td>
                    <td className="text-[#64748B]">{tenant.email || '—'}</td>
                    <td><StatusPill status={tenant.status} /></td>
                    <td className="text-[#64748B]">{formatDate(tenant.createdAt)}</td>
                    <td>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button type="button" onClick={() => navigate(`/admin/customization?tenant=${tenant.id}`)} className="rounded-md p-1.5 text-[#64748B] hover:bg-gray-100" title="Personnaliser"><Palette className="h-4 w-4" /></button>
                        <select
                          className="rounded-md border border-[#E7EAF0] bg-white px-2 py-1 text-xs text-[#202B3C]"
                          value={tenant.status}
                          disabled={busyId === tenant.id}
                          onChange={(event) => changeStatus(tenant, event.target.value as WorkspaceStatus)}
                        >
                          {statuses.filter(Boolean).map((item) => <option key={item} value={item}>{item}</option>)}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="p-5"><EmptyState message="Aucun workspace ne correspond à votre recherche." /></div>}
        </div>
      </section>
    </div>
  );
}
