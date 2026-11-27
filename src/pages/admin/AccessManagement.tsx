import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Search, ShieldCheck, UserCheck, UserPlus, UserX } from 'lucide-react';
import { api, toQuery } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { EmptyState, PageHeader, StatusPill } from '../../components/admin/AdminUI';
import { useAuth } from '../../store/auth';
import type { PlatformRole, PlatformUser, Tenant } from '../../types/platform';

const workspaceRoles: PlatformRole[] = ['WORKSPACE OWNER', 'WORKSPACE ADMIN', 'STANDARD USER'];
const ADMIN_SPACE = '__admin__';

export default function AccessManagementPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [filterSpace, setFilterSpace] = useState('');
  const [search, setSearch] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    space: ADMIN_SPACE,
    name: '',
    email: '',
    password: '',
    role: 'WORKSPACE ADMIN' as PlatformRole,
  });

  const load = useCallback(() => {
    const query: Record<string, string> = { q: search };
    if (filterSpace && filterSpace !== ADMIN_SPACE) query.tenantId = filterSpace;
    if (filterSpace === ADMIN_SPACE) query.role = 'SUPER ADMIN';
    api.get<{ users: PlatformUser[] }>(`/api/admin/users${toQuery(query)}`)
      .then((response) => setUsers(response.users))
      .catch((reason: Error) => setError(reason.message));
  }, [filterSpace, search]);

  useEffect(() => {
    api.get<{ workspaces: Tenant[] }>('/api/admin/workspaces').then((response) => {
      setTenants(response.workspaces);
    });
  }, []);

  useEffect(() => { load(); }, [load]);

  const isAdminSpace = form.space === ADMIN_SPACE;

  const createAccount = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const role: PlatformRole = isAdminSpace ? 'SUPER ADMIN' : form.role;
      const tenantId = isAdminSpace ? null : form.space;
      const response = await api.post<{ user: PlatformUser }>('/api/admin/users', {
        tenantId,
        name: form.name,
        email: form.email,
        password: form.password,
        role,
      });
      const spaceLabel = isAdminSpace
        ? 'Espace Administration'
        : tenants.find((t) => t.id === tenantId)?.name || 'Workspace';
      setSuccess(`Compte créé et activé pour ${response.user.email} (${spaceLabel}).`);
      setForm((current) => ({ ...current, name: '', email: '', password: '' }));
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erreur inconnue.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (target: PlatformUser) => {
    setError('');
    setSuccess('');
    const nextStatus = target.status === 'Active' ? 'Suspended' : 'Active';
    try {
      await api.patch(`/api/admin/users/${target.id}`, { status: nextStatus });
      setSuccess(
        nextStatus === 'Active'
          ? `Le compte ${target.email} a été réactivé.`
          : `Le compte ${target.email} a été suspendu.`
      );
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erreur lors de la mise à jour.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Access Management"
        subtitle="Créez des comptes directement avec e-mail et mot de passe pour l’espace administration ou n’importe quel workspace."
      />

      {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {success && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
        <section className="h-fit rounded-xl border border-[#E7EAF0] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-[#101B2B]">Créer un nouveau compte</h2>
          <form onSubmit={createAccount} className="mt-4 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold">Espace cible</span>
              <select
                className="input-field"
                value={form.space}
                onChange={(event) => setForm({ ...form, space: event.target.value })}
                required
              >
                <option value={ADMIN_SPACE}>Espace Administration (Super Admin)</option>
                {tenants.map((tenant) => (
                  <option key={tenant.id} value={tenant.id}>
                    Workspace — {tenant.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold">Nom complet</span>
              <input
                className="input-field"
                placeholder="Ex. Sarah Mansour"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                required
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold">Adresse e-mail</span>
              <input
                className="input-field"
                type="email"
                placeholder="utilisateur@domaine.com"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                required
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold">Mot de passe choisi</span>
              <div className="relative">
                <input
                  className="input-field pr-10"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min. 10 car., majuscule, minuscule, chiffre"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7B8493] hover:text-[#101B2B]"
                  aria-label="Afficher ou masquer le mot de passe"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <span className="mt-1 block text-[11px] text-[#7B8493]">
                10 caractères minimum avec au moins 1 majuscule, 1 minuscule et 1 chiffre.
              </span>
            </label>

            {isAdminSpace ? (
              <div className="rounded-lg border border-[#B99A62]/30 bg-[#B99A62]/8 p-3 text-xs text-[#101B2B]">
                <div className="flex items-center gap-1.5 font-semibold">
                  <ShieldCheck className="h-4 w-4 text-[#B99A62]" />
                  Rôle attribué : SUPER ADMIN
                </div>
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Ce compte pourra se connecter directement à l’Espace Administration.
                </p>
              </div>
            ) : (
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold">Rôle dans le workspace</span>
                <select
                  className="input-field"
                  value={form.role}
                  onChange={(event) => setForm({ ...form, role: event.target.value as PlatformRole })}
                >
                  {workspaceRoles.map((role) => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </label>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full justify-center disabled:opacity-60">
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Création en cours…' : 'Créer le compte'}
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-[#E7EAF0] bg-white shadow-sm">
          <div className="flex flex-wrap gap-3 border-b border-[#E7EAF0] p-4">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
              <input
                className="input-field pl-9"
                placeholder="Rechercher par nom ou e-mail…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <select
              className="input-field max-w-[260px]"
              value={filterSpace}
              onChange={(event) => setFilterSpace(event.target.value)}
            >
              <option value="">Tous les espaces</option>
              <option value={ADMIN_SPACE}>Espace Administration</option>
              {tenants.map((tenant) => (
                <option key={tenant.id} value={tenant.id}>{tenant.name}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            {users.length ? (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Utilisateur</th>
                    <th>Espace</th>
                    <th>Rôle</th>
                    <th>Statut</th>
                    <th>Créé le</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="font-medium">{item.name}</div>
                        <div className="text-[11px] text-[#7B8493]">{item.email}</div>
                      </td>
                      <td className="text-[#64748B]">
                        {item.role === 'SUPER ADMIN' ? (
                          <span className="inline-flex items-center gap-1 font-medium text-[#101B2B]">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#B99A62]" />
                            Espace Administration
                          </span>
                        ) : (
                          item.tenantName || '—'
                        )}
                      </td>
                      <td><span className="badge badge-neutral">{item.role}</span></td>
                      <td><StatusPill status={item.status} /></td>
                      <td className="text-[#64748B]">{formatDateTime(item.createdAt)}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => toggleStatus(item)}
                          disabled={item.id === currentUser?.id}
                          title={item.status === 'Active' ? 'Suspendre le compte' : 'Réactiver le compte'}
                          className={`rounded-md p-1.5 disabled:opacity-30 ${
                            item.status === 'Active'
                              ? 'text-red-600 hover:bg-red-50'
                              : 'text-emerald-600 hover:bg-emerald-50'
                          }`}
                        >
                          {item.status === 'Active' ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-5">
                <EmptyState message="Aucun compte trouvé pour ce filtre." />
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
