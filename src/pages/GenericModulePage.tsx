import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, Search, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { EmptyState, PageHeader, StatCard } from '../components/admin/AdminUI';
import { useAuth } from '../store/auth';
import type { TenantRecord } from '../types/platform';

const labels: Record<string, string> = {
  dashboard: 'Tableau de bord', clients: 'Clients', dossiers: 'Dossiers', calendrier: 'Calendrier',
  appels: 'Appels', taches: 'Tâches', documents: 'Documents', statistiques: 'Statistiques',
  assistant: 'Assistant IA', parametres: 'Paramètres'
};

export default function GenericModulePage() {
  const { slug = '', module = 'dashboard' } = useParams();
  const { tenant } = useAuth();
  const [records, setRecords] = useState<TenantRecord[]>([]);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', status: 'En cours', dueDate: '' });
  const [error, setError] = useState('');

  const load = useCallback(() => {
    if (!tenant) return;
    api.get<{ records: TenantRecord[] }>(`/api/tenant/${tenant.id}/records/${module}`)
      .then((response) => setRecords(response.records))
      .catch((reason: Error) => setError(reason.message));
  }, [tenant, module]);

  useEffect(() => { load(); }, [load]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!tenant) return;
    try {
      await api.post(`/api/tenant/${tenant.id}/records/${module}`, {
        titre: form.title,
        description: form.description,
        statut: form.status,
        echeance: form.dueDate
      });
      setCreating(false);
      setForm({ title: '', description: '', status: 'En cours', dueDate: '' });
      load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erreur inconnue.');
    }
  };

  const remove = async (record: TenantRecord) => {
    if (!tenant || !window.confirm('Supprimer cet élément ?')) return;
    await api.delete(`/api/tenant/${tenant.id}/records/${module}`, { id: record.id });
    load();
  };

  const title = labels[module] || 'Module';
  const filtered = records.filter((record) => {
    const haystack = [record.titre, record.description, record.statut].join(' ').toLowerCase();
    return haystack.includes(search.toLowerCase());
  });

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={`Données isolées de l’espace /${slug}. Seules les données de ce workspace sont accessibles.`}
        actions={<button type="button" onClick={() => setCreating(true)} className="btn-primary"><Plus className="h-4 w-4" /> Nouvel élément</button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Éléments" value={records.length} icon={ShieldCheck} tone="navy" />
        <StatCard label="En cours" value={records.filter((record) => record.statut === 'En cours').length} icon={ShieldCheck} />
        <StatCard label="Terminés" value={records.filter((record) => record.statut === 'Terminé').length} icon={ShieldCheck} tone="green" />
      </div>

      {error && <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <section className="mt-6 rounded-xl border border-[#E7EAF0] bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-[#E7EAF0] p-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
            <input className="input-field pl-9" placeholder="Rechercher…" value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
        </div>
        <div className="overflow-x-auto">
          {filtered.length ? (
            <table className="data-table">
              <thead><tr><th>Titre</th><th>Description</th><th>Statut</th><th>Échéance</th><th>Créé le</th><th /></tr></thead>
              <tbody>
                {filtered.map((record) => (
                  <tr key={record.id}>
                    <td className="font-medium">{String(record.titre || 'Sans titre')}</td>
                    <td className="max-w-[320px] truncate text-[#64748B]">{String(record.description || '—')}</td>
                    <td><span className="badge badge-neutral">{String(record.statut || '—')}</span></td>
                    <td className="text-[#64748B]">{record.echeance ? formatDateTime(String(record.echeance)) : '—'}</td>
                    <td className="text-[#64748B]">{formatDateTime(record.createdAt)}</td>
                    <td><button type="button" onClick={() => remove(record)} className="text-xs font-semibold text-red-600 hover:underline">Supprimer</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="p-5"><EmptyState message="Aucun élément dans ce module. Créez votre premier élément." /></div>}
        </div>
      </section>

      {creating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setCreating(false)}>
          <form onSubmit={submit} className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl" onClick={(event) => event.stopPropagation()}>
            <h3 className="text-base font-semibold text-[#101B2B]">Nouvel élément — {title}</h3>
            <div className="mt-5 space-y-4">
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Titre</span><input className="input-field" required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Description</span><textarea className="input-field min-h-[90px]" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Statut</span><select className="input-field" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option>En cours</option><option>En attente</option><option>Terminé</option></select></label>
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Échéance</span><input className="input-field" type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></label>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setCreating(false)} className="btn-secondary">Annuler</button>
              <button type="submit" className="btn-primary">Créer</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
