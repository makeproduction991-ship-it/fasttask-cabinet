import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Clock,
  Filter,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useStore } from '../store';
import type { Tache } from '../types';
import Modal from '../components/shared/Modal';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import StatusBadge from '../components/shared/StatusBadge';
import PriorityBadge from '../components/shared/PriorityBadge';
import EmptyState from '../components/shared/EmptyState';

type TacheFormValues = Omit<Tache, 'id'>;

const formatDateFR = (value: string): string => {
  if (!value) return '—';
  const parts = value.split('T')[0].split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value;
};

const getToday = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const getInitialForm = (): TacheFormValues => ({
  titre: '',
  description: '',
  dateEcheance: getToday(),
  priorite: 'normale',
  clientId: '',
  clientNom: '',
  dossierId: '',
  dossierRef: '',
  statut: 'a_faire',
});

export default function Taches() {
  const { taches, clients, dossiers, addTache, updateTache, deleteTache } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statutFilter, setStatutFilter] = useState<'tous' | Tache['statut']>('tous');
  const [prioriteFilter, setPrioriteFilter] = useState<'tous' | Tache['priorite']>('tous');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TacheFormValues>(getInitialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tacheToDelete, setTacheToDelete] = useState<Tache | null>(null);

  const todayKey = getToday();

  const stats = useMemo(
    () => ({
      total: taches.length,
      aFaire: taches.filter((t) => t.statut === 'a_faire').length,
      enCours: taches.filter((t) => t.statut === 'en_cours').length,
      terminees: taches.filter((t) => t.statut === 'termine').length,
      enRetard: taches.filter(
        (t) => t.statut !== 'termine' && t.dateEcheance && t.dateEcheance < todayKey
      ).length,
    }),
    [taches, todayKey]
  );

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return taches
      .filter((tache) => {
        if (statutFilter !== 'tous' && tache.statut !== statutFilter) return false;
        if (prioriteFilter !== 'tous' && tache.priorite !== prioriteFilter) return false;
        if (!query) return true;
        return (
          tache.titre.toLowerCase().includes(query) ||
          tache.description.toLowerCase().includes(query) ||
          (tache.clientNom ?? '').toLowerCase().includes(query) ||
          (tache.dossierRef ?? '').toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        if (a.statut === 'termine' && b.statut !== 'termine') return 1;
        if (b.statut === 'termine' && a.statut !== 'termine') return -1;
        return a.dateEcheance.localeCompare(b.dateEcheance);
      });
  }, [taches, searchQuery, statutFilter, prioriteFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || statutFilter !== 'tous' || prioriteFilter !== 'tous';

  const resetFilters = () => {
    setSearchQuery('');
    setStatutFilter('tous');
    setPrioriteFilter('tous');
  };

  const setField = <K extends keyof TacheFormValues>(field: K, value: TacheFormValues[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field in errors) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(getInitialForm());
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (tache: Tache) => {
    setEditingId(tache.id);
    setForm({ ...tache });
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.titre.trim()) nextErrors.titre = 'Le titre est obligatoire.';
    if (!form.dateEcheance) nextErrors.dateEcheance = "La date d'échéance est obligatoire.";
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const client = clients.find((item) => item.id === form.clientId);
    const dossier = dossiers.find((item) => item.id === form.dossierId);
    const payload: TacheFormValues = {
      ...form,
      titre: form.titre.trim(),
      description: form.description.trim(),
      clientNom: client ? `${client.prenom} ${client.nom}`.trim() : '',
      dossierRef: dossier?.reference ?? '',
    };

    if (editingId) {
      updateTache(editingId, payload);
    } else {
      addTache(payload);
    }
    setFormOpen(false);
  };

  const toggleDone = (tache: Tache) => {
    updateTache(tache.id, {
      statut: tache.statut === 'termine' ? 'a_faire' : 'termine',
    });
  };

  const handleDelete = () => {
    if (!tacheToDelete) return;
    deleteTache(tacheToDelete.id);
    setTacheToDelete(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#101B2B]">Tâches</h1>
          <p className="mt-1 text-sm text-[#7B8493]">
            Planification et suivi des actions à réaliser par le cabinet
          </p>
        </div>
        <button type="button" onClick={openAdd} className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Nouvelle tâche
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-[#7B8493]">Total</p>
          <p className="mt-2 text-2xl font-bold text-[#101B2B]">{stats.total}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-[#7B8493]">À faire</p>
          <p className="mt-2 text-2xl font-bold text-blue-600">{stats.aFaire}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-[#7B8493]">En cours</p>
          <p className="mt-2 text-2xl font-bold text-amber-600">{stats.enCours}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-[#7B8493]">Terminées</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">{stats.terminees}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-[#7B8493]">En retard</p>
          <p className="mt-2 text-2xl font-bold text-red-600">{stats.enRetard}</p>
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
                placeholder="Rechercher une tâche, un client ou une référence..."
                aria-label="Rechercher une tâche"
                className="input-field pl-9"
              />
            </div>
            <div className="md:col-span-3">
              <select
                value={statutFilter}
                onChange={(e) => setStatutFilter(e.target.value as 'tous' | Tache['statut'])}
                aria-label="Filtrer par statut"
                className="input-field"
              >
                <option value="tous">Statut : Tous</option>
                <option value="a_faire">À faire</option>
                <option value="en_cours">En cours</option>
                <option value="en_attente">En attente</option>
                <option value="termine">Terminée</option>
              </select>
            </div>
            <div className="flex items-center gap-2 md:col-span-3">
              <select
                value={prioriteFilter}
                onChange={(e) => setPrioriteFilter(e.target.value as 'tous' | Tache['priorite'])}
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
            <CheckSquare className="h-4 w-4 text-[#B99A62]" />
            <h2 className="text-sm font-semibold text-[#202B3C]">Liste des tâches</h2>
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
            icon={CheckSquare}
            title={taches.length === 0 ? 'Aucune tâche créée' : 'Aucune tâche trouvée'}
            description={
              taches.length === 0
                ? 'Commencez par créer votre première tâche.'
                : 'Aucune tâche ne correspond aux critères sélectionnés.'
            }
            actionLabel={taches.length === 0 ? 'Nouvelle tâche' : 'Réinitialiser les filtres'}
            onAction={taches.length === 0 ? openAdd : resetFilters}
          />
        ) : (
          <div className="divide-y divide-[#E7EAF0]">
            {filtered.map((tache) => {
              const isOverdue =
                tache.statut !== 'termine' &&
                Boolean(tache.dateEcheance) &&
                tache.dateEcheance < todayKey;
              return (
                <div key={tache.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => toggleDone(tache)}
                    title={tache.statut === 'termine' ? 'Rouvrir la tâche' : 'Marquer comme terminée'}
                    aria-label={tache.statut === 'termine' ? `Rouvrir ${tache.titre}` : `Terminer ${tache.titre}`}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      tache.statut === 'termine'
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-[#CBD5E1] bg-white hover:border-[#B99A62] hover:text-[#B99A62]'
                    }`}
                  >
                    {tache.statut === 'termine' ? <CheckCircle2 className="h-4 w-4" /> : null}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p className={`font-medium ${tache.statut === 'termine' ? 'text-[#7B8493] line-through' : 'text-[#202B3C]'}`}>
                      {tache.titre}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[#7B8493]">
                      {tache.description || 'Aucune description'}
                      {tache.clientNom ? ` · ${tache.clientNom}` : ''}
                      {tache.dossierRef ? ` · ${tache.dossierRef}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    <span className={`inline-flex items-center gap-1 text-xs ${isOverdue ? 'font-semibold text-red-600' : 'text-[#7B8493]'}`}>
                      <Clock className="h-3.5 w-3.5" />
                      {formatDateFR(tache.dateEcheance)}
                      {isOverdue ? ' · Retard' : ''}
                    </span>
                    <PriorityBadge priorite={tache.priorite} showIcon={false} />
                    <StatusBadge statut={tache.statut} type="tache" />
                    <select
                      value={tache.statut}
                      onChange={(e) => updateTache(tache.id, { statut: e.target.value as Tache['statut'] })}
                      aria-label={`Changer le statut de ${tache.titre}`}
                      className="rounded-md border border-[#E7EAF0] bg-white px-1.5 py-1 text-xs text-[#202B3C]"
                    >
                      <option value="a_faire">À faire</option>
                      <option value="en_cours">En cours</option>
                      <option value="en_attente">En attente</option>
                      <option value="termine">Terminée</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => openEdit(tache)}
                      aria-label={`Modifier ${tache.titre}`}
                      title="Modifier la tâche"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7B8493] hover:bg-[#F6F7F9] hover:text-[#101B2B]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTacheToDelete(tache)}
                      aria-label={`Supprimer ${tache.titre}`}
                      title="Supprimer la tâche"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7B8493] hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {stats.enRetard > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50/60 px-4 py-3 text-sm text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {stats.enRetard} tâche(s) ont dépassé leur échéance. Pensez à les reprogrammer ou à les clôturer.
        </div>
      )}

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Modifier la tâche' : 'Nouvelle tâche'}
        size="lg"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="tache-titre" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
              Titre <span className="text-red-500">*</span>
            </label>
            <input id="tache-titre" value={form.titre} onChange={(e) => setField('titre', e.target.value)} className={`input-field ${errors.titre ? 'border-red-500' : ''}`} />
            {errors.titre && <p className="mt-1 text-xs text-red-600">{errors.titre}</p>}
          </div>
          <div>
            <label htmlFor="tache-description" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Description</label>
            <textarea id="tache-description" rows={3} value={form.description} onChange={(e) => setField('description', e.target.value)} className="input-field resize-none" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tache-echeance" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Date d’échéance <span className="text-red-500">*</span>
              </label>
              <input id="tache-echeance" type="date" value={form.dateEcheance} onChange={(e) => setField('dateEcheance', e.target.value)} className={`input-field ${errors.dateEcheance ? 'border-red-500' : ''}`} />
              {errors.dateEcheance && <p className="mt-1 text-xs text-red-600">{errors.dateEcheance}</p>}
            </div>
            <div>
              <label htmlFor="tache-priorite" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Priorité</label>
              <select id="tache-priorite" value={form.priorite} onChange={(e) => setField('priorite', e.target.value as Tache['priorite'])} className="input-field">
                <option value="normale">Normale</option>
                <option value="importante">Importante</option>
                <option value="urgente">Urgente</option>
              </select>
            </div>
            <div>
              <label htmlFor="tache-statut" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Statut</label>
              <select id="tache-statut" value={form.statut} onChange={(e) => setField('statut', e.target.value as Tache['statut'])} className="input-field">
                <option value="a_faire">À faire</option>
                <option value="en_cours">En cours</option>
                <option value="en_attente">En attente</option>
                <option value="termine">Terminée</option>
              </select>
            </div>
            <div>
              <label htmlFor="tache-client" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Client associé</label>
              <select id="tache-client" value={form.clientId} onChange={(e) => setField('clientId', e.target.value)} className="input-field">
                <option value="">Aucun client</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>{`${client.prenom} ${client.nom}`.trim()}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="tache-dossier" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Dossier associé</label>
              <select id="tache-dossier" value={form.dossierId} onChange={(e) => setField('dossierId', e.target.value)} className="input-field">
                <option value="">Aucun dossier</option>
                {dossiers.map((dossier) => (
                  <option key={dossier.id} value={dossier.id}>{dossier.reference} — {dossier.objet}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-[#E7EAF0] pt-4">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">Annuler</button>
            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" />
              {editingId ? 'Enregistrer' : 'Créer la tâche'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(tacheToDelete)}
        onClose={() => setTacheToDelete(null)}
        onConfirm={handleDelete}
        title="Supprimer la tâche"
        message={tacheToDelete ? `Êtes-vous sûr de vouloir supprimer la tâche « ${tacheToDelete.titre} » ?` : ''}
        confirmLabel="Supprimer"
        variant="danger"
      />
    </div>
  );
}
