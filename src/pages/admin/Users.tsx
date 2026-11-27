import { useCallback, useEffect, useState } from 'react';
import { Eye, KeyRound, LogOut, Search, UserPlus, Users as UsersIcon } from 'lucide-react';
import { api, toQuery } from '../../lib/api';
import { formatDate, initials } from '../../lib/format';
import { EmptyState, PageHeader, StatusPill } from '../../components/admin/AdminUI';
import type { PlatformRole, PlatformUser, Tenant } from '../../types/platform';

const roles: PlatformRole[] = ['SUPER ADMIN', 'WORKSPACE OWNER', 'WORKSPACE ADMIN', 'STANDARD USER'];

export function UsersPage({ administratorMode = false }: { administratorMode?: boolean }) {
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [search, setSearch] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [role, setRole] = useState<PlatformRole | ''>(administratorMode ? 'WORKSPACE ADMIN' : '');
  const [selected, setSelected] = useState<PlatformUser | null>(null);
  const [resetLink, setResetLink] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: 'STANDARD USER' as PlatformRole, tenantId: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    const query: Record<string, string> = { q: search, tenantId };
    if (role) query.role = role;
    api.get<{ users: PlatformUser[] }>(`/api/admin/users${toQuery(query)}`)
      .then((response) => setUsers(response.users.filter((user) => (
        administratorMode ? user.role !== 'STANDARD USER' : true
      ))))
      .catch((reason: Error) => setError(reason.message));
  }, [search, tenantId, role, administratorMode]);

  useEffect(() => {
    api.get<{ workspaces: Tenant[] }>('/api/admin/workspaces').then((response) => setTenants(response.workspaces));
  }, []);
  useEffect(() => { load(); }, [load]);

  const changeStatus = async (user: PlatformUser) => {
    const next = user.status === 'Active' ? 'Suspended' : 'Active';
    await api.patch(`/api/admin/users/${user.id}`, { status: next });
    setSelected(null);
    load();
  };

  const revoke = async (user: PlatformUser) => {
    await api.post(`/api/admin/users/${user.id}/revoke-sessions`);
    setMessage(`Sessions de ${user.email} révoquées.`);
  };

  const requestReset = async (user: PlatformUser) => {
    const response = await api.post<{ link: string; message: string }>(`/api/admin/users/${user.id}/reset-password`);
    setResetLink(response.link);
    setSelected(null);
  };

  const createUser = async () => {
    try {
      await api.post('/api/admin/users', {
        ...form,
        tenantId: form.role === 'SUPER ADMIN' ? null : form.tenantId || tenants[0]?.id
      });
      setCreating(false);
      setMessage('Utilisateur créé. Un lien de configuration a été généré sur le serveur.');
      setForm({ name: '', email: '', phone: '', role: 'STANDARD USER', tenantId: '' });
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erreur inconnue.');
    }
  };

  return (
    <div>
      <PageHeader
        title={administratorMode ? 'Administrators' : 'Users'}
        subtitle={administratorMode ? 'Gérez les Super Admins, propriétaires et administrateurs d’espaces.' : 'Consultez et gérez tous les utilisateurs de la plateforme.'}
        actions={<button type="button" onClick={() => setCreating(true)} className="btn-primary"><UserPlus className="h-4 w-4" /> Nouvel utilisateur</button>}
      />

      {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {message && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}
      {resetLink && (
        <div className="mb-4 rounded-lg border border-[#E7EAF0] bg-white p-4">
          <p className="text-xs font-semibold text-[#101B2B]">Lien de réinitialisation valable 15 minutes</p>
          <code className="mt-2 block break-all rounded bg-[#F6F7F9] p-2 text-xs text-[#101B2B]">{resetLink}</code>
          <button type="button" onClick={() => setResetLink('')} className="mt-2 text-xs font-semibold text-[#B99A62] hover:underline">Fermer</button>
        </div>
      )}

      <section className="rounded-xl border border-[#E7EAF0] bg-white shadow-sm">
        <div className="flex flex-wrap gap-3 border-b border-[#E7EAF0] p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
            <input className="input-field pl-9" placeholder="Rechercher un utilisateur…" value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <select className="input-field max-w-[210px]" value={tenantId} onChange={(event) => setTenantId(event.target.value)}>
            <option value="">Tous les espaces</option>
            {tenants.map((tenant) => <option key={tenant.id} value={tenant.id}>{tenant.name}</option>)}
          </select>
          {!administratorMode && (
            <select className="input-field max-w-[210px]" value={role} onChange={(event) => setRole(event.target.value as PlatformRole | '')}>
              <option value="">Tous les rôles</option>
              {roles.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          )}
        </div>

        <div className="overflow-x-auto">
          {users.length ? (
            <table className="data-table">
              <thead><tr><th>Utilisateur</th><th>Rôle</th><th>Espace</th><th>Statut</th><th>Dernière connexion</th><th>Actions</th></tr></thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#101B2B]/5 text-xs font-semibold text-[#101B2B]">{initials(user.name)}</div>
                        <div><div className="font-medium">{user.name}</div><div className="text-[11px] text-[#7B8493]">{user.email}</div></div>
                      </div>
                    </td>
                    <td><span className="badge badge-neutral">{user.role}</span></td>
                    <td className="text-[#64748B]">{user.tenantName || 'Plateforme'}</td>
                    <td><StatusPill status={user.status} /></td>
                    <td className="text-[#64748B]">{formatDate(user.lastLoginAt)}</td>
                    <td>
                      <button type="button" onClick={() => { setSelected(user); setResetLink(''); }} className="rounded-md p-1.5 text-[#64748B] hover:bg-gray-100" title="Détails"><Eye className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="p-5"><EmptyState message="Aucun utilisateur trouvé." /></div>}
        </div>
      </section>

      {creating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setCreating(false)}>
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl" onClick={(event) => event.stopPropagation()}>
            <h3 className="text-base font-semibold">Nouvel utilisateur</h3>
            <p className="mt-1 text-xs text-[#7B8493]">Le mot de passe sera choisi par l’utilisateur via un lien sécurisé.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2"><span className="mb-1.5 block text-xs font-semibold">Nom complet</span><input className="input-field" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
              <label className="block sm:col-span-2"><span className="mb-1.5 block text-xs font-semibold">E-mail</span><input className="input-field" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Rôle</span><select className="input-field" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as PlatformRole })}>{roles.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Espace</span><select className="input-field" value={form.tenantId} onChange={(event) => setForm({ ...form, tenantId: event.target.value })}><option value="">Choisir…</option>{tenants.map((tenant) => <option key={tenant.id} value={tenant.id}>{tenant.name}</option>)}</select></label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setCreating(false)} className="btn-secondary">Annuler</button>
              <button type="button" onClick={createUser} className="btn-primary"><UsersIcon className="h-4 w-4" /> Créer</button>
            </div>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold">{selected.name}</h3>
                <p className="mt-1 text-xs text-[#7B8493]">{selected.email}</p>
              </div>
              <StatusPill status={selected.status} />
            </div>
            <dl className="mt-5 space-y-2 text-xs">
              <div className="flex justify-between border-b border-[#E7EAF0] pb-2"><dt className="text-[#7B8493]">Rôle</dt><dd className="font-medium">{selected.role}</dd></div>
              <div className="flex justify-between border-b border-[#E7EAF0] pb-2"><dt className="text-[#7B8493]">Espace</dt><dd className="font-medium">{selected.tenantName || 'Plateforme'}</dd></div>
              <div className="flex justify-between border-b border-[#E7EAF0] pb-2"><dt className="text-[#7B8493]">Créé le</dt><dd className="font-medium">{formatDate(selected.createdAt)}</dd></div>
              <div className="flex justify-between"><dt className="text-[#7B8493]">Téléphone</dt><dd className="font-medium">{selected.phone || '—'}</dd></div>
            </dl>
            <div className="mt-6 grid gap-2 sm:grid-cols-3">
              <button type="button" onClick={() => requestReset(selected)} className="btn-secondary justify-center text-xs"><KeyRound className="h-4 w-4" /> Réinitialiser</button>
              <button type="button" onClick={() => { revoke(selected); setSelected(null); }} className="btn-secondary justify-center text-xs"><LogOut className="h-4 w-4" /> Déconnecter</button>
              <button type="button" onClick={() => changeStatus(selected)} className={selected.status === 'Active' ? 'btn-danger justify-center text-xs' : 'btn-primary justify-center text-xs'}>{selected.status === 'Active' ? 'Suspendre' : 'Activer'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdministratorsPage() {
  return <UsersPage administratorMode />;
}

export default UsersPage;
