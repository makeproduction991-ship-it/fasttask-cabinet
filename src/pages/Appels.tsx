import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  CheckCircle2,
  Clock3,
  Filter,
  Pencil,
  Phone,
  PhoneCall,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../store';
import type { Appel } from '../types';
import Modal from '../components/shared/Modal';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import StatusBadge from '../components/shared/StatusBadge';
import PriorityBadge from '../components/shared/PriorityBadge';
import EmptyState from '../components/shared/EmptyState';

type AppelFormValues = Omit<Appel, 'id'>;

const formatDateFR = (value: string): string => {
  const parts = value.split('T')[0].split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value || '—';
};

const getNow = () => {
  const now = new Date();
  return {
    date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    heure: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
  };
};

const getInitialForm = (): AppelFormValues => {
  const now = getNow();
  return {
    appelant: '',
    telephone: '',
    date: now.date,
    heure: now.heure,
    duree: '',
    raison: '',
    priorite: 'normale',
    statut: 'nouveau',
    clientId: '',
    notes: '',
    actionRequise: '',
  };
};

export default function Appels() {
  const { appels, clients, addAppel, updateAppel, deleteAppel } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statutFilter, setStatutFilter] = useState<'tous' | Appel['statut']>('tous');
  const [prioriteFilter, setPrioriteFilter] = useState<'tous' | Appel['priorite']>('tous');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AppelFormValues>(getInitialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [appelToDelete, setAppelToDelete] = useState<Appel | null>(null);

  const stats = useMemo(
    () => ({
      total: appels.length,
      nouveaux: appels.filter((a) => a.statut === 'nouveau').length,
      aRappeler: appels.filter((a) => a.statut === 'a_rappeler').length,
      traites: appels.filter((a) => a.statut === 'traite').length,
      urgents: appels.filter((a) => a.priorite === 'urgente' && a.statut !== 'traite').length,
    }),
    [appels]
  );

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return appels
      .filter((appel) => {
        if (statutFilter !== 'tous' && appel.statut !== statutFilter) return false;
        if (prioriteFilter !== 'tous' && appel.priorite !== prioriteFilter) return false;
        if (!query) return true;
        return (
          appel.appelant.toLowerCase().includes(query) ||
          appel.telephone.toLowerCase().includes(query) ||
          appel.raison.toLowerCase().includes(query) ||
          appel.notes.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => `${b.date} ${b.heure}`.localeCompare(`${a.date} ${a.heure}`));
  }, [appels, searchQuery, statutFilter, prioriteFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || statutFilter !== 'tous' || prioriteFilter !== 'tous';

  const resetFilters = () => {
    setSearchQuery('');
    setStatutFilter('tous');
    setPrioriteFilter('tous');
  };

  const setField = <K extends keyof AppelFormValues>(field: K, value: AppelFormValues[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field in errors) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(getInitialForm());
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (appel: Appel) => {
    setEditingId(appel.id);
    setForm({ ...appel });
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.appelant.trim()) nextErrors.appelant = "L'appelant est obligatoire.";
    if (!form.telephone.trim()) nextErrors.telephone = 'Le numéro est obligatoire.';
    else if (!/^\d{8,15}$/.test(form.telephone.replace(/[\s\-().+]/g, ''))) {
      nextErrors.telephone = 'Numéro de téléphone invalide.';
    }
    if (!form.date) nextErrors.date = 'La date est obligatoire.';
    if (!form.heure) nextErrors.heure = "L'heure est obligatoire.";
    if (!form.raison.trim()) nextErrors.raison = 'Le motif est obligatoire.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const client = clients.find((item) => item.id === form.clientId);
    const payload: AppelFormValues = {
      ...form,
      appelant: form.appelant.trim(),
      telephone: form.telephone.trim(),
      raison: form.raison.trim(),
      notes: form.notes.trim(),
      actionRequise: form.actionRequise.trim(),
      duree: (form.duree ?? '').trim(),
      clientId: client?.id ?? '',
    };

    if (editingId) {
      updateAppel(editingId, payload);
    } else {
      addAppel(payload);
    }
    setFormOpen(false);
  };

  const handleStatusChange = (appel: Appel, statut: Appel['statut']) => {
    updateAppel(appel.id, { statut });
  };

  const handleDelete = () => {
    if (!appelToDelete) return;
    deleteAppel(appelToDelete.id);
    setAppelToDelete(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#101B2B]">Appels &amp; Communications</h1>
          <p className="mt-1 text-sm text-[#7B8493]">
            Journal des appels reçus et suivi des rappels à effectuer
          </p>
        </div>
        <button type="button" onClick={openAdd} className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Enregistrer un appel
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-[#7B8493]">Total appels</p>
          <p className="mt-2 text-2xl font-bold text-[#101B2B]">{stats.total}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-[#7B8493]">Nouveaux</p>
          <p className="mt-2 text-2xl font-bold text-blue-600">{stats.nouveaux}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-[#7B8493]">À rappeler</p>
          <p className="mt-2 text-2xl font-bold text-amber-600">{stats.aRappeler}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-[#7B8493]">Traités</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">{stats.traites}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-[#7B8493]">Urgents</p>
          <p className="mt-2 text-2xl font-bold text-red-600">{stats.urgents}</p>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher par appelant, numéro ou motif..."
                aria-label="Rechercher un appel"
                className="input-field pl-9"
              />
            </div>
            <div className="md:col-span-3">
              <select
                value={statutFilter}
                onChange={(e) => setStatutFilter(e.target.value as 'tous' | Appel['statut'])}
                aria-label="Filtrer par statut"
                className="input-field"
              >
                <option value="tous">Statut : Tous</option>
                <option value="nouveau">Nouveau</option>
                <option value="a_rappeler">À rappeler</option>
                <option value="en_attente">En attente</option>
                <option value="traite">Traité</option>
              </select>
            </div>
            <div className="flex items-center gap-2 md:col-span-3">
              <select
                value={prioriteFilter}
                onChange={(e) => setPrioriteFilter(e.target.value as 'tous' | Appel['priorite'])}
                aria-label="Filtrer par priorité"
                className="input-field"
              >
                <option value="tous">Priorité : Toutes</option>
                <option value="normale">Normale</option>
                <option value="importante">Importante</option>
                <option value="urgente">Urgente</option>
              </select>
              {hasActiveFilters && (
                <button type="button" onClick={resetFilters} title="Réinitialiser les filtres" className="btn-secondary shrink-0 px-3">
                  <Filter className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="card-header">
          <div className="flex items-center gap-2">
            <PhoneCall className="h-4 w-4 text-[#B99A62]" />
            <h2 className="text-sm font-semibold text-[#202B3C]">Journal des appels</h2>
            <span className="badge badge-neutral">{filtered.length}</span>
          </div>
          {hasActiveFilters && (
            <button type="button" onClick={resetFilters} className="text-xs font-medium text-[#B99A62] hover:underline">
              Réinitialiser les filtres
            </button>
          )}
        </div>
        {filtered.length === 0 ? (
          <EmptyState
            icon={PhoneCall}
            title={appels.length === 0 ? 'Aucun appel enregistré' : 'Aucun appel trouvé'}
            description={
              appels.length === 0
                ? 'Commencez par enregistrer votre premier appel téléphonique.'
                : 'Aucun appel ne correspond aux critères sélectionnés.'
            }
            actionLabel={appels.length === 0 ? 'Enregistrer un appel' : 'Réinitialiser les filtres'}
            onAction={appels.length === 0 ? openAdd : resetFilters}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Appelant</th>
                  <th>Motif</th>
                  <th>Date &amp; heure</th>
                  <th>Priorité</th>
                  <th>Statut</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((appel) => (
                  <tr key={appel.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#101B2B]/5 text-[#101B2B]">
                          <Phone className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#202B3C]">{appel.appelant}</p>
                          <p className="text-xs text-[#7B8493]">{appel.telephone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="max-w-[260px]">
                      <p className="line-clamp-1 text-sm">{appel.raison}</p>
                      {appel.actionRequise && (
                        <p className="mt-0.5 text-xs text-[#B99A62]">{appel.actionRequise}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-xs">
                      {formatDateFR(appel.date)} · {appel.heure}
                      {appel.duree && appel.duree !== '—' ? ` (${appel.duree})` : ''}
                    </td>
                    <td><PriorityBadge priorite={appel.priorite} showIcon={false} /></td>
                    <td><StatusBadge statut={appel.statut} type="appel" /></td>
                    <td className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        {appel.statut !== 'traite' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(appel, 'traite')}
                            title="Marquer comme traité"
                            aria-label={`Traiter l'appel de ${appel.appelant}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-emerald-600 hover:bg-emerald-50"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                        )}
                        {appel.statut !== 'a_rappeler' && appel.statut !== 'traite' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(appel, 'a_rappeler')}
                            title="Marquer à rappeler"
                            aria-label={`Rappeler ${appel.appelant}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-amber-600 hover:bg-amber-50"
                          >
                            <Clock3 className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(appel)}
                          title="Modifier l'appel"
                          aria-label={`Modifier l'appel de ${appel.appelant}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7B8493] hover:bg-[#F6F7F9] hover:text-[#101B2B]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setAppelToDelete(appel)}
                          title="Supprimer l'appel"
                          aria-label={`Supprimer l'appel de ${appel.appelant}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7B8493] hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? "Modifier l'appel" : 'Enregistrer un appel'}
        size="lg"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="appel-appelant" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Appelant <span className="text-red-500">*</span>
              </label>
              <input id="appel-appelant" value={form.appelant} onChange={(e) => setField('appelant', e.target.value)} className={`input-field ${errors.appelant ? 'border-red-500' : ''}`} />
              {errors.appelant && <p className="mt-1 text-xs text-red-600">{errors.appelant}</p>}
            </div>
            <div>
              <label htmlFor="appel-tel" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Téléphone <span className="text-red-500">*</span>
              </label>
              <input id="appel-tel" type="tel" value={form.telephone} onChange={(e) => setField('telephone', e.target.value)} placeholder="+216 71 234 567" className={`input-field ${errors.telephone ? 'border-red-500' : ''}`} />
              {errors.telephone && <p className="mt-1 text-xs text-red-600">{errors.telephone}</p>}
            </div>
            <div>
              <label htmlFor="appel-date" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Date <span className="text-red-500">*</span></label>
              <input id="appel-date" type="date" value={form.date} onChange={(e) => setField('date', e.target.value)} className={`input-field ${errors.date ? 'border-red-500' : ''}`} />
            </div>
            <div>
              <label htmlFor="appel-heure" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Heure <span className="text-red-500">*</span></label>
              <input id="appel-heure" type="time" value={form.heure} onChange={(e) => setField('heure', e.target.value)} className="input-field" />
            </div>
            <div>
              <label htmlFor="appel-client" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Client associé</label>
              <select id="appel-client" value={form.clientId} onChange={(e) => setField('clientId', e.target.value)} className="input-field">
                <option value="">Aucun client</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>{`${client.prenom} ${client.nom}`.trim()}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="appel-duree" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Durée</label>
              <input id="appel-duree" value={form.duree} onChange={(e) => setField('duree', e.target.value)} placeholder="Ex. : 3 min" className="input-field" />
            </div>
            <div>
              <label htmlFor="appel-priorite" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Priorité</label>
              <select id="appel-priorite" value={form.priorite} onChange={(e) => setField('priorite', e.target.value as Appel['priorite'])} className="input-field">
                <option value="normale">Normale</option>
                <option value="importante">Importante</option>
                <option value="urgente">Urgente</option>
              </select>
            </div>
            <div>
              <label htmlFor="appel-statut" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Statut</label>
              <select id="appel-statut" value={form.statut} onChange={(e) => setField('statut', e.target.value as Appel['statut'])} className="input-field">
                <option value="nouveau">Nouveau</option>
                <option value="a_rappeler">À rappeler</option>
                <option value="en_attente">En attente</option>
                <option value="traite">Traité</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="appel-raison" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
              Motif de l’appel <span className="text-red-500">*</span>
            </label>
            <input id="appel-raison" value={form.raison} onChange={(e) => setField('raison', e.target.value)} className={`input-field ${errors.raison ? 'border-red-500' : ''}`} />
            {errors.raison && <p className="mt-1 text-xs text-red-600">{errors.raison}</p>}
          </div>
          <div>
            <label htmlFor="appel-action" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Action requise</label>
            <input id="appel-action" value={form.actionRequise} onChange={(e) => setField('actionRequise', e.target.value)} className="input-field" />
          </div>
          <div>
            <label htmlFor="appel-notes" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Notes</label>
            <textarea id="appel-notes" rows={3} value={form.notes} onChange={(e) => setField('notes', e.target.value)} className="input-field resize-none" />
          </div>
          <div className="flex justify-end gap-3 border-t border-[#E7EAF0] pt-4">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">
              <X className="h-4 w-4" />
              Annuler
            </button>
            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" />
              {editingId ? 'Enregistrer' : 'Enregistrer l’appel'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(appelToDelete)}
        onClose={() => setAppelToDelete(null)}
        onConfirm={handleDelete}
        title="Supprimer l'appel"
        message={appelToDelete ? `Êtes-vous sûr de vouloir supprimer l'appel de « ${appelToDelete.appelant} » ?` : ''}
        confirmLabel="Supprimer"
        variant="danger"
      />
    </div>
  );
}
