import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  FolderOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useStore } from '../store';
import type { Dossier } from '../types';
import Modal from '../components/shared/Modal';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import StatusBadge from '../components/shared/StatusBadge';
import PriorityBadge from '../components/shared/PriorityBadge';
import EmptyState from '../components/shared/EmptyState';

type DossierFormValues = Omit<Dossier, 'id'>;
type StatutFilter = 'tous' | Dossier['statut'];
type TypeFilter = 'tous' | Dossier['type'];
type PrioriteFilter = 'tous' | Dossier['priorite'];

const ITEMS_PER_PAGE = 8;

const TYPE_LABELS: Record<Dossier['type'], string> = {
  civil: 'Civil',
  penal: 'Pénal',
  commercial: 'Commercial',
  familial: 'Familial',
  immobilier: 'Immobilier',
  administratif: 'Administratif',
  travail: 'Travail',
};

const formatDateFR = (value: string): string => {
  if (!value) return '—';
  const parts = value.split('T')[0].split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return value;
};

const getToday = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const getInitialForm = (clientId: string, clientNom: string): DossierFormValues => ({
  reference: `DOS-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`,
  clientId,
  clientNom,
  type: 'civil',
  objet: '',
  description: '',
  dateOuverture: getToday(),
  prochaineEcheance: '',
  statut: 'en_cours',
  priorite: 'normale',
  notes: '',
});

export default function Dossiers() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { clients, dossiers, addDossier, updateDossier, deleteDossier, updateClient } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statutFilter, setStatutFilter] = useState<StatutFilter>('tous');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('tous');
  const [prioriteFilter, setPrioriteFilter] = useState<PrioriteFilter>('tous');
  const [currentPage, setCurrentPage] = useState(1);

  const clientFilterId = searchParams.get('client') || '';
  const dossierParamId = searchParams.get('dossier') || '';

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<DossierFormValues>(() => getInitialForm('', ''));
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [viewedDossier, setViewedDossier] = useState<Dossier | null>(null);
  const [dossierToDelete, setDossierToDelete] = useState<Dossier | null>(null);

  useEffect(() => {
    if (!dossierParamId) return;
    const match = dossiers.find((d) => d.id === dossierParamId);
    if (match) {
      setViewedDossier(match);
    }
  }, [dossierParamId, dossiers]);

  const stats = useMemo(
    () => ({
      total: dossiers.length,
      actifs: dossiers.filter((d) => d.statut === 'en_cours' || d.statut === 'urgent').length,
      urgents: dossiers.filter((d) => d.statut === 'urgent').length,
      clotures: dossiers.filter((d) => d.statut === 'cloture').length,
    }),
    [dossiers]
  );

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return dossiers.filter((dossier) => {
      if (clientFilterId && dossier.clientId !== clientFilterId) return false;
      if (statutFilter !== 'tous' && dossier.statut !== statutFilter) return false;
      if (typeFilter !== 'tous' && dossier.type !== typeFilter) return false;
      if (prioriteFilter !== 'tous' && dossier.priorite !== prioriteFilter) return false;
      if (!query) return true;
      return (
        dossier.reference.toLowerCase().includes(query) ||
        dossier.objet.toLowerCase().includes(query) ||
        dossier.clientNom.toLowerCase().includes(query) ||
        dossier.description.toLowerCase().includes(query)
      );
    });
  }, [dossiers, clientFilterId, searchQuery, statutFilter, typeFilter, prioriteFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE),
    [filtered, safePage]
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statutFilter !== 'tous' ||
    typeFilter !== 'tous' ||
    prioriteFilter !== 'tous';

  const resetFilters = () => {
    setSearchQuery('');
    setStatutFilter('tous');
    setTypeFilter('tous');
    setPrioriteFilter('tous');
    setCurrentPage(1);
  };

  const setField = <K extends keyof DossierFormValues>(
    field: K,
    value: DossierFormValues[K]
  ) => {
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (field in formErrors) {
      setFormErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const openAddForm = () => {
    setEditingId(null);
    setFormValues(getInitialForm('', ''));
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditForm = (dossier: Dossier) => {
    setEditingId(dossier.id);
    setFormValues({ ...dossier });
    setFormErrors({});
    setFormOpen(true);
  };

  const validate = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (!formValues.reference.trim()) errors.reference = 'La référence est obligatoire.';
    if (!formValues.clientId) errors.clientId = 'Sélectionnez un client.';
    if (!formValues.objet.trim()) errors.objet = "L'objet du dossier est obligatoire.";
    if (!formValues.dateOuverture) errors.dateOuverture = 'La date d’ouverture est obligatoire.';
    if (
      formValues.prochaineEcheance &&
      formValues.prochaineEcheance < formValues.dateOuverture
    ) {
      errors.prochaineEcheance = "L'échéance ne peut pas précéder l'ouverture du dossier.";
    }
    return errors;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const client = clients.find((item) => item.id === formValues.clientId);
    const payload: DossierFormValues = {
      ...formValues,
      reference: formValues.reference.trim(),
      objet: formValues.objet.trim(),
      description: formValues.description.trim(),
      notes: formValues.notes.trim(),
      clientNom: client ? `${client.prenom} ${client.nom}`.trim() : formValues.clientNom,
    };

    if (editingId) {
      const previous = dossiers.find((item) => item.id === editingId);
      if (previous && previous.clientId !== payload.clientId) {
        const oldClient = clients.find((item) => item.id === previous.clientId);
        const newClient = clients.find((item) => item.id === payload.clientId);
        if (oldClient) {
          updateClient(oldClient.id, {
            nombreDossiers: Math.max(0, oldClient.nombreDossiers - 1),
          });
        }
        if (newClient) {
          updateClient(newClient.id, { nombreDossiers: newClient.nombreDossiers + 1 });
        }
      }
      updateDossier(editingId, payload);
    } else {
      addDossier(payload);
    }

    setFormOpen(false);
  };

  const handleDelete = () => {
    if (!dossierToDelete) return;
    const client = clients.find((item) => item.id === dossierToDelete.clientId);
    if (client) {
      updateClient(client.id, {
        nombreDossiers: Math.max(0, client.nombreDossiers - 1),
      });
    }
    deleteDossier(dossierToDelete.id);
    setDossierToDelete(null);
  };

  const startItem = filtered.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(safePage * ITEMS_PER_PAGE, filtered.length);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#101B2B]">Dossiers</h1>
          <p className="mt-1 text-sm text-[#7B8493]">
            Suivi des affaires et échéances du Cabinet Maître Fatma Arfaoui
          </p>
        </div>
        <button type="button" onClick={openAddForm} className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Nouveau dossier
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">Total dossiers</p>
            <p className="mt-1.5 text-2xl font-bold text-[#101B2B]">{stats.total}</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101B2B]/5 text-[#101B2B]">
            <FolderOpen className="h-5 w-5" />
          </div>
        </div>
        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">En activité</p>
            <p className="mt-1.5 text-2xl font-bold text-[#202B3C]">{stats.actifs}</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Briefcase className="h-5 w-5" />
          </div>
        </div>
        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">Urgents</p>
            <p className="mt-1.5 text-2xl font-bold text-[#202B3C]">{stats.urgents}</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>
        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">Clôturés</p>
            <p className="mt-1.5 text-2xl font-bold text-[#202B3C]">{stats.clotures}</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#B99A62]/15 text-[#B99A62]">
            <Calendar className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Rechercher par référence, objet ou client..."
                aria-label="Rechercher un dossier"
                className="input-field pl-9"
              />
            </div>
            <div className="md:col-span-2">
              <select
                value={statutFilter}
                onChange={(e) => {
                  setStatutFilter(e.target.value as StatutFilter);
                  setCurrentPage(1);
                }}
                aria-label="Filtrer par statut"
                className="input-field"
              >
                <option value="tous">Statut : Tous</option>
                <option value="en_cours">En cours</option>
                <option value="en_attente">En attente</option>
                <option value="urgent">Urgent</option>
                <option value="cloture">Clôturé</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as TypeFilter);
                  setCurrentPage(1);
                }}
                aria-label="Filtrer par domaine"
                className="input-field"
              >
                <option value="tous">Domaine : Tous</option>
                {(Object.keys(TYPE_LABELS) as Dossier['type'][]).map((type) => (
                  <option key={type} value={type}>
                    {TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 md:col-span-3">
              <select
                value={prioriteFilter}
                onChange={(e) => {
                  setPrioriteFilter(e.target.value as PrioriteFilter);
                  setCurrentPage(1);
                }}
                aria-label="Filtrer par priorité"
                className="input-field"
              >
                <option value="tous">Priorité : Toutes</option>
                <option value="normale">Normale</option>
                <option value="importante">Importante</option>
                <option value="urgente">Urgente</option>
              </select>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  title="Réinitialiser les filtres"
                  className="btn-secondary shrink-0 px-3"
                >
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
            <h2 className="text-sm font-semibold text-[#202B3C]">Liste des dossiers</h2>
            <span className="badge badge-neutral">{filtered.length}</span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-[#B99A62] hover:underline"
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>
        {paginated.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title={dossiers.length === 0 ? 'Aucun dossier enregistré' : 'Aucun dossier trouvé'}
            description={
              dossiers.length === 0
                ? 'Commencez par ouvrir votre premier dossier juridique.'
                : 'Aucun dossier ne correspond aux critères sélectionnés.'
            }
            actionLabel={dossiers.length === 0 ? 'Nouveau dossier' : 'Réinitialiser les filtres'}
            onAction={dossiers.length === 0 ? openAddForm : resetFilters}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Référence / Objet</th>
                    <th>Client</th>
                    <th>Domaine</th>
                    <th>Statut</th>
                    <th>Priorité</th>
                    <th>Échéance</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((dossier) => (
                    <tr key={dossier.id}>
                      <td className="min-w-[240px]">
                        <p className="font-semibold text-[#101B2B]">{dossier.reference}</p>
                        <p className="mt-0.5 max-w-[320px] truncate text-xs text-[#7B8493]">
                          {dossier.objet}
                        </p>
                      </td>
                      <td className="whitespace-nowrap">{dossier.clientNom || '—'}</td>
                      <td className="whitespace-nowrap">
                        <span className="badge badge-neutral">{TYPE_LABELS[dossier.type]}</span>
                      </td>
                      <td>
                        <StatusBadge statut={dossier.statut} type="dossier" />
                      </td>
                      <td>
                        <PriorityBadge priorite={dossier.priorite} />
                      </td>
                      <td className="whitespace-nowrap text-xs">
                        {dossier.prochaineEcheance ? formatDateFR(dossier.prochaineEcheance) : '—'}
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewedDossier(dossier)}
                            title="Voir le dossier"
                            aria-label={`Voir ${dossier.reference}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7B8493] hover:bg-[#F6F7F9] hover:text-[#101B2B]"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(dossier)}
                            title="Modifier le dossier"
                            aria-label={`Modifier ${dossier.reference}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7B8493] hover:bg-[#F6F7F9] hover:text-[#101B2B]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDossierToDelete(dossier)}
                            title="Supprimer le dossier"
                            aria-label={`Supprimer ${dossier.reference}`}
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
            <div className="flex flex-col gap-3 border-t border-[#E7EAF0] bg-[#F9FAFB]/60 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[#7B8493]">
                Affichage de <span className="font-semibold text-[#202B3C]">{startItem}</span> à{' '}
                <span className="font-semibold text-[#202B3C]">{endItem}</span> sur{' '}
                <span className="font-semibold text-[#202B3C]">{filtered.length}</span> dossier(s)
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  className="btn-secondary px-2.5 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Précédent
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  className="btn-secondary px-2.5 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Suivant
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Modifier le dossier' : 'Nouveau dossier'}
        size="lg"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="dossier-reference" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Référence <span className="text-red-500">*</span>
              </label>
              <input
                id="dossier-reference"
                value={formValues.reference}
                onChange={(e) => setField('reference', e.target.value)}
                className={`input-field ${formErrors.reference ? 'border-red-500' : ''}`}
              />
              {formErrors.reference && <p className="mt-1 text-xs text-red-600">{formErrors.reference}</p>}
            </div>
            <div>
              <label htmlFor="dossier-client" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Client <span className="text-red-500">*</span>
              </label>
              <select
                id="dossier-client"
                value={formValues.clientId}
                onChange={(e) => setField('clientId', e.target.value)}
                className={`input-field ${formErrors.clientId ? 'border-red-500' : ''}`}
              >
                <option value="">Sélectionner un client</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {`${client.prenom} ${client.nom}`.trim()}
                  </option>
                ))}
              </select>
              {formErrors.clientId && <p className="mt-1 text-xs text-red-600">{formErrors.clientId}</p>}
            </div>
            <div>
              <label htmlFor="dossier-type" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Domaine juridique
              </label>
              <select
                id="dossier-type"
                value={formValues.type}
                onChange={(e) => setField('type', e.target.value as Dossier['type'])}
                className="input-field"
              >
                {(Object.keys(TYPE_LABELS) as Dossier['type'][]).map((type) => (
                  <option key={type} value={type}>
                    {TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="dossier-statut" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Statut
              </label>
              <select
                id="dossier-statut"
                value={formValues.statut}
                onChange={(e) => setField('statut', e.target.value as Dossier['statut'])}
                className="input-field"
              >
                <option value="en_cours">En cours</option>
                <option value="en_attente">En attente</option>
                <option value="urgent">Urgent</option>
                <option value="cloture">Clôturé</option>
              </select>
            </div>
            <div>
              <label htmlFor="dossier-ouverture" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Date d’ouverture <span className="text-red-500">*</span>
              </label>
              <input
                id="dossier-ouverture"
                type="date"
                value={formValues.dateOuverture}
                onChange={(e) => setField('dateOuverture', e.target.value)}
                className={`input-field ${formErrors.dateOuverture ? 'border-red-500' : ''}`}
              />
              {formErrors.dateOuverture && <p className="mt-1 text-xs text-red-600">{formErrors.dateOuverture}</p>}
            </div>
            <div>
              <label htmlFor="dossier-echeance" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Prochaine échéance
              </label>
              <input
                id="dossier-echeance"
                type="date"
                value={formValues.prochaineEcheance}
                onChange={(e) => setField('prochaineEcheance', e.target.value)}
                className={`input-field ${formErrors.prochaineEcheance ? 'border-red-500' : ''}`}
              />
              {formErrors.prochaineEcheance && <p className="mt-1 text-xs text-red-600">{formErrors.prochaineEcheance}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="dossier-priorite" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
              Priorité
            </label>
            <select
              id="dossier-priorite"
              value={formValues.priorite}
              onChange={(e) => setField('priorite', e.target.value as Dossier['priorite'])}
              className="input-field"
            >
              <option value="normale">Normale</option>
              <option value="importante">Importante</option>
              <option value="urgente">Urgente</option>
            </select>
          </div>

          <div>
            <label htmlFor="dossier-objet" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
              Objet du dossier <span className="text-red-500">*</span>
            </label>
            <input
              id="dossier-objet"
              value={formValues.objet}
              onChange={(e) => setField('objet', e.target.value)}
              placeholder="Ex. : Litige contractuel — Fournisseur ABC"
              className={`input-field ${formErrors.objet ? 'border-red-500' : ''}`}
            />
            {formErrors.objet && <p className="mt-1 text-xs text-red-600">{formErrors.objet}</p>}
          </div>

          <div>
            <label htmlFor="dossier-description" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
              Description
            </label>
            <textarea
              id="dossier-description"
              rows={3}
              value={formValues.description}
              onChange={(e) => setField('description', e.target.value)}
              className="input-field resize-none"
            />
          </div>

          <div>
            <label htmlFor="dossier-notes" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
              Notes internes
            </label>
            <textarea
              id="dossier-notes"
              rows={2}
              value={formValues.notes}
              onChange={(e) => setField('notes', e.target.value)}
              className="input-field resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E7EAF0] pt-4">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">
              Annuler
            </button>
            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" />
              {editingId ? 'Enregistrer les modifications' : 'Créer le dossier'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(viewedDossier)}
        onClose={() => {
          setViewedDossier(null);
          if (searchParams.has('dossier')) {
            const next = new URLSearchParams(searchParams);
            next.delete('dossier');
            setSearchParams(next, { replace: true });
          }
        }}
        title={viewedDossier ? viewedDossier.reference : ''}
        size="lg"
      >
        {viewedDossier && (
          <div className="space-y-5">
            <div>
              <h3 className="text-lg font-semibold text-[#101B2B]">{viewedDossier.objet}</h3>
              <p className="mt-1 text-sm text-[#7B8493]">{viewedDossier.clientNom}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge statut={viewedDossier.statut} type="dossier" />
              <PriorityBadge priorite={viewedDossier.priorite} />
              <span className="badge badge-neutral">{TYPE_LABELS[viewedDossier.type]}</span>
            </div>
            <div className="grid grid-cols-1 gap-4 rounded-lg border border-[#E7EAF0] bg-[#F9FAFB] p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#7B8493]">Ouverture</p>
                <p className="mt-1 text-sm font-medium">{formatDateFR(viewedDossier.dateOuverture)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-[#7B8493]">Prochaine échéance</p>
                <p className="mt-1 text-sm font-medium">{formatDateFR(viewedDossier.prochaineEcheance)}</p>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Description</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#202B3C]">
                {viewedDossier.description || 'Aucune description renseignée.'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Notes internes</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#202B3C]">
                {viewedDossier.notes || 'Aucune note interne.'}
              </p>
            </div>
            <div className="flex justify-end border-t border-[#E7EAF0] pt-4">
              <button
                type="button"
                onClick={() => {
                  openEditForm(viewedDossier);
                  setViewedDossier(null);
                }}
                className="btn-primary"
              >
                <Pencil className="h-4 w-4" />
                Modifier le dossier
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(dossierToDelete)}
        onClose={() => setDossierToDelete(null)}
        onConfirm={handleDelete}
        title="Supprimer le dossier"
        message={
          dossierToDelete
            ? `Êtes-vous sûr de vouloir supprimer le dossier « ${dossierToDelete.reference} » ? Cette action est irréversible.`
            : ''
        }
        confirmLabel="Supprimer"
        variant="danger"
      />
    </div>
  );
}
