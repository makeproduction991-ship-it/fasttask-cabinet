import { useMemo, useState } from 'react';
import type { FormEvent, MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  Landmark,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../store';
import type { Client } from '../types';
import Modal from '../components/shared/Modal';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import StatusBadge from '../components/shared/StatusBadge';
import EmptyState from '../components/shared/EmptyState';

type ClientType = Client['type'];
type ClientStatut = Client['statut'];
type SortField = 'nom' | 'dateInscription';
type SortDirection = 'asc' | 'desc';

interface ClientFormValues {
  nom: string;
  prenom: string;
  telephone: string;
  email: string;
  adresse: string;
  type: ClientType;
  statut: ClientStatut;
  notes: string;
}

interface ClientFormErrors {
  nom?: string;
  prenom?: string;
  telephone?: string;
  email?: string;
  adresse?: string;
}

const ITEMS_PER_PAGE = 10;

const INITIAL_FORM: ClientFormValues = {
  nom: '',
  prenom: '',
  telephone: '',
  email: '',
  adresse: '',
  type: 'particulier',
  statut: 'actif',
  notes: '',
};

const TYPE_LABELS: Record<ClientType, string> = {
  particulier: 'Particulier',
  entreprise: 'Entreprise',
  association: 'Association',
  administration: 'Administration',
};

const TYPE_BADGE_CLASSES: Record<ClientType, string> = {
  particulier: 'badge-info',
  entreprise: 'bg-[#101B2B]/10 text-[#101B2B]',
  association: 'badge-warning',
  administration: 'badge-neutral',
};

const formatDateDDMMYYYY = (dateStr: string): string => {
  if (!dateStr) return '—';
  const datePart = dateStr.split('T')[0];
  const parts = datePart.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`;
  }
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = parsed.getFullYear();
  return `${day}/${month}/${year}`;
};

const getClientDisplayName = (client: Client): string => {
  return client.prenom ? `${client.prenom} ${client.nom}` : client.nom;
};

const getClientInitials = (client: Client): string => {
  const first = client.prenom ? client.prenom.charAt(0) : client.nom.charAt(0);
  const second = client.prenom
    ? client.nom.charAt(0)
    : client.nom.split(' ')[1]?.charAt(0) ?? client.nom.charAt(1) ?? '';
  return `${first}${second}`.toUpperCase();
};

const getTodayIsoDate = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

function Clients() {
  const navigate = useNavigate();
  const clients = useStore((state) => state.clients);
  const addClient = useStore((state) => state.addClient);
  const deleteClient = useStore((state) => state.deleteClient);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'tous' | ClientType>('tous');
  const [statusFilter, setStatusFilter] = useState<'tous' | ClientStatut>('tous');
  const [sortField, setSortField] = useState<SortField>('nom');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [currentPage, setCurrentPage] = useState(1);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formValues, setFormValues] = useState<ClientFormValues>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<ClientFormErrors>({});

  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);

  const stats = useMemo(() => {
    const total = clients.length;
    const actifs = clients.filter((c) => c.statut === 'actif').length;
    const entreprises = clients.filter((c) => c.type === 'entreprise').length;
    const prospects = clients.filter((c) => c.statut === 'prospect').length;
    return { total, actifs, entreprises, prospects };
  }, [clients]);

  const filteredAndSortedClients = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = clients.filter((client) => {
      if (typeFilter !== 'tous' && client.type !== typeFilter) {
        return false;
      }
      if (statusFilter !== 'tous' && client.statut !== statusFilter) {
        return false;
      }
      if (!query) return true;

      const fullName = getClientDisplayName(client).toLowerCase();
      const reverseName = `${client.nom} ${client.prenom}`.toLowerCase();
      return (
        fullName.includes(query) ||
        reverseName.includes(query) ||
        client.email.toLowerCase().includes(query) ||
        client.telephone.toLowerCase().includes(query) ||
        client.adresse.toLowerCase().includes(query)
      );
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sortField === 'nom') {
        const nameA = a.nom.trim().toLowerCase();
        const nameB = b.nom.trim().toLowerCase();
        const cmp = nameA.localeCompare(nameB, 'fr', { sensitivity: 'base' });
        if (cmp !== 0) return sortDirection === 'asc' ? cmp : -cmp;
        const prenomCmp = a.prenom.localeCompare(b.prenom, 'fr', {
          sensitivity: 'base',
        });
        return sortDirection === 'asc' ? prenomCmp : -prenomCmp;
      }

      const dateA = a.dateInscription || '';
      const dateB = b.dateInscription || '';
      const cmp = dateA.localeCompare(dateB);
      return sortDirection === 'asc' ? cmp : -cmp;
    });

    return sorted;
  }, [clients, searchQuery, typeFilter, statusFilter, sortField, sortDirection]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedClients.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);

  const paginatedClients = useMemo(() => {
    const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredAndSortedClients.slice(
      startIndex,
      startIndex + ITEMS_PER_PAGE
    );
  }, [filteredAndSortedClients, safePage]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    typeFilter !== 'tous' ||
    statusFilter !== 'tous';

  const handleResetFilters = () => {
    setSearchQuery('');
    setTypeFilter('tous');
    setStatusFilter('tous');
    setCurrentPage(1);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'dateInscription' ? 'desc' : 'asc');
    }
    setCurrentPage(1);
  };

  const openAddModal = () => {
    setFormValues(INITIAL_FORM);
    setFormErrors({});
    setIsAddModalOpen(true);
  };

  const closeAddModal = () => {
    setIsAddModalOpen(false);
    setFormErrors({});
  };

  const validateForm = (values: ClientFormValues): ClientFormErrors => {
    const errors: ClientFormErrors = {};
    const trimmedNom = values.nom.trim();
    const trimmedPrenom = values.prenom.trim();
    const trimmedPhone = values.telephone.trim();
    const trimmedEmail = values.email.trim();
    const trimmedAdresse = values.adresse.trim();

    if (!trimmedNom) {
      errors.nom =
        values.type === 'particulier'
          ? 'Le nom de famille est obligatoire.'
          : 'La raison sociale ou dénomination est obligatoire.';
    } else if (trimmedNom.length < 2) {
      errors.nom = 'Veuillez saisir au moins 2 caractères.';
    }

    if (values.type === 'particulier' && !trimmedPrenom) {
      errors.prenom = 'Le prénom est obligatoire pour un particulier.';
    }

    if (!trimmedPhone) {
      errors.telephone = 'Le numéro de téléphone est obligatoire.';
    } else {
      const digitsOnly = trimmedPhone.replace(/[\s\-().+]/g, '');
      if (!/^\d{8,15}$/.test(digitsOnly)) {
        errors.telephone =
          'Numéro de téléphone invalide (ex. : +216 71 234 567).';
      }
    }

    if (!trimmedEmail) {
      errors.email = "L'adresse e-mail est obligatoire.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Adresse e-mail invalide.';
    }

    if (!trimmedAdresse) {
      errors.adresse = "L'adresse est obligatoire.";
    }

    return errors;
  };

  const handleFieldChange = <K extends keyof ClientFormValues>(
    field: K,
    value: ClientFormValues[K]
  ) => {
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (field in formErrors) {
      setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleCreateClient = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors = validateForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const today = getTodayIsoDate();
    addClient({
      nom: formValues.nom.trim(),
      prenom: formValues.prenom.trim(),
      telephone: formValues.telephone.trim(),
      email: formValues.email.trim(),
      adresse: formValues.adresse.trim(),
      type: formValues.type,
      nombreDossiers: 0,
      dernierContact: today,
      statut: formValues.statut,
      dateInscription: today,
      notes: formValues.notes.trim(),
    });

    setCurrentPage(1);
    closeAddModal();
  };

  const handleRowClick = (clientId: string) => {
    navigate(`/clients/${clientId}`);
  };

  const handleDeleteClick = (
    event: MouseEvent<HTMLButtonElement>,
    client: Client
  ) => {
    event.stopPropagation();
    setClientToDelete(client);
  };

  const handleViewClick = (
    event: MouseEvent<HTMLButtonElement>,
    clientId: string
  ) => {
    event.stopPropagation();
    navigate(`/clients/${clientId}`);
  };

  const handleConfirmDelete = () => {
    if (!clientToDelete) return;
    deleteClient(clientToDelete.id);
    setClientToDelete(null);
  };

  const startItem =
    filteredAndSortedClients.length === 0
      ? 0
      : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(
    safePage * ITEMS_PER_PAGE,
    filteredAndSortedClients.length
  );

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-[#7B8493]" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-[#B99A62]" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[#B99A62]" />
    );
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#101B2B]">
            Clients
          </h1>
          <p className="mt-1 text-sm text-[#7B8493]">
            Répertoire et suivi des clients du Cabinet Maître Fatma Arfaoui
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="btn-primary self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Nouveau client
        </button>
      </div>

      {/* Indicateurs rapides */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">
              Total clients
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#101B2B]">
              {stats.total}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101B2B]/5 text-[#101B2B]">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">
              Clients actifs
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#202B3C]">
              {stats.actifs}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <UserCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">
              Entreprises
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#202B3C]">
              {stats.entreprises}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#B99A62]/15 text-[#B99A62]">
            <Building2 className="h-5 w-5" />
          </div>
        </div>

        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">
              Prospects
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#202B3C]">
              {stats.prospects}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Landmark className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Barre de filtres et tri */}
      <div className="card">
        <div className="card-body">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            {/* Recherche */}
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Rechercher par nom, téléphone, e-mail ou adresse..."
                aria-label="Rechercher un client"
                className="input-field pl-9 pr-8"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCurrentPage(1);
                  }}
                  aria-label="Effacer la recherche"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#7B8493] hover:bg-[#F6F7F9] hover:text-[#202B3C]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Filtre Type */}
            <div className="md:col-span-2">
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as 'tous' | ClientType);
                  setCurrentPage(1);
                }}
                aria-label="Filtrer par type de client"
                className="input-field"
              >
                <option value="tous">Type : Tous</option>
                <option value="particulier">Particulier</option>
                <option value="entreprise">Entreprise</option>
                <option value="association">Association</option>
                <option value="administration">Administration</option>
              </select>
            </div>

            {/* Filtre Statut */}
            <div className="md:col-span-2">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'tous' | ClientStatut);
                  setCurrentPage(1);
                }}
                aria-label="Filtrer par statut"
                className="input-field"
              >
                <option value="tous">Statut : Tous</option>
                <option value="actif">Actif</option>
                <option value="inactif">Inactif</option>
                <option value="prospect">Prospect</option>
              </select>
            </div>

            {/* Tri */}
            <div className="flex items-center gap-2 md:col-span-3">
              <select
                value={`${sortField}:${sortDirection}`}
                onChange={(e) => {
                  const [field, dir] = e.target.value.split(':') as [
                    SortField,
                    SortDirection,
                  ];
                  setSortField(field);
                  setSortDirection(dir);
                  setCurrentPage(1);
                }}
                aria-label="Trier les clients"
                className="input-field"
              >
                <option value="nom:asc">Trier : Nom (A → Z)</option>
                <option value="nom:desc">Trier : Nom (Z → A)</option>
                <option value="dateInscription:desc">
                  Trier : Plus récents
                </option>
                <option value="dateInscription:asc">
                  Trier : Plus anciens
                </option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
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

      {/* Tableau des clients */}
      <div className="card overflow-hidden">
        <div className="card-header">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[#202B3C]">
              Liste des clients
            </h2>
            <span className="badge badge-neutral">
              {filteredAndSortedClients.length}
            </span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-medium text-[#B99A62] hover:underline"
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>

        {filteredAndSortedClients.length === 0 ? (
          <EmptyState
            icon={Users}
            title={
              clients.length === 0
                ? 'Aucun client enregistré'
                : 'Aucun client trouvé'
            }
            description={
              clients.length === 0
                ? 'Commencez par ajouter votre premier client au répertoire du cabinet.'
                : 'Aucun client ne correspond aux critères de recherche ou aux filtres sélectionnés.'
            }
            actionLabel={
              clients.length === 0
                ? 'Nouveau client'
                : 'Réinitialiser les filtres'
            }
            onAction={
              clients.length === 0 ? openAddModal : handleResetFilters
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>
                      <button
                        type="button"
                        onClick={() => handleSort('nom')}
                        className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[#7B8493] hover:text-[#202B3C]"
                      >
                        Nom complet
                        {renderSortIcon('nom')}
                      </button>
                    </th>
                    <th>Téléphone</th>
                    <th>E-mail</th>
                    <th>Type</th>
                    <th className="text-center">Dossiers</th>
                    <th>
                      <button
                        type="button"
                        onClick={() => handleSort('dateInscription')}
                        className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[#7B8493] hover:text-[#202B3C]"
                      >
                        Dernier contact
                        {renderSortIcon('dateInscription')}
                      </button>
                    </th>
                    <th>Statut</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedClients.map((client) => {
                    const displayName = getClientDisplayName(client);
                    const initials = getClientInitials(client);

                    return (
                      <tr
                        key={client.id}
                        onClick={() => handleRowClick(client.id)}
                        className="cursor-pointer transition-colors hover:bg-[#F6F7F9]/70"
                      >
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#101B2B] text-xs font-semibold text-[#B99A62]">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-[#202B3C]">
                                {displayName}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1 truncate text-xs text-[#7B8493]">
                                <Calendar className="h-3 w-3 shrink-0" />
                                <span>
                                  Inscrit le{' '}
                                  {formatDateDDMMYYYY(client.dateInscription)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 text-[#202B3C]">
                            <Phone className="h-3.5 w-3.5 text-[#7B8493]" />
                            <span>{client.telephone}</span>
                          </div>
                        </td>

                        <td>
                          <div className="inline-flex items-center gap-1.5 text-[#202B3C]">
                            <Mail className="h-3.5 w-3.5 shrink-0 text-[#7B8493]" />
                            <span className="max-w-[210px] truncate">
                              {client.email}
                            </span>
                          </div>
                        </td>

                        <td className="whitespace-nowrap">
                          <span
                            className={`badge ${TYPE_BADGE_CLASSES[client.type]}`}
                          >
                            {TYPE_LABELS[client.type]}
                          </span>
                        </td>

                        <td className="text-center">
                          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-[#F6F7F9] px-2 text-xs font-semibold text-[#202B3C] border border-[#E7EAF0]">
                            {client.nombreDossiers}
                          </span>
                        </td>

                        <td className="whitespace-nowrap text-[#7B8493]">
                          {formatDateDDMMYYYY(client.dernierContact)}
                        </td>

                        <td className="whitespace-nowrap">
                          <StatusBadge statut={client.statut} type="client" />
                        </td>

                        <td className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={(e) => handleViewClick(e, client.id)}
                              title="Voir la fiche client"
                              aria-label={`Voir la fiche de ${displayName}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7B8493] transition-colors hover:bg-[#F6F7F9] hover:text-[#101B2B]"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteClick(e, client)}
                              title="Supprimer le client"
                              aria-label={`Supprimer ${displayName}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7B8493] transition-colors hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-[#E7EAF0] bg-[#F9FAFB]/60 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[#7B8493]">
                Affichage de{' '}
                <span className="font-semibold text-[#202B3C]">
                  {startItem}
                </span>{' '}
                à{' '}
                <span className="font-semibold text-[#202B3C]">{endItem}</span>{' '}
                sur{' '}
                <span className="font-semibold text-[#202B3C]">
                  {filteredAndSortedClients.length}
                </span>{' '}
                client{filteredAndSortedClients.length > 1 ? 's' : ''}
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

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                    (page) => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        aria-current={page === safePage ? 'page' : undefined}
                        className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-medium transition-colors ${
                          page === safePage
                            ? 'bg-[#101B2B] text-white'
                            : 'border border-[#E7EAF0] bg-white text-[#202B3C] hover:bg-[#F6F7F9]'
                        }`}
                      >
                        {page}
                      </button>
                    )
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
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

      {/* Modal Nouveau client */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={closeAddModal}
        title="Nouveau client"
        size="lg"
      >
        <form onSubmit={handleCreateClient} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Type */}
            <div>
              <label
                htmlFor="client-type"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]"
              >
                Type de client <span className="text-red-500">*</span>
              </label>
              <select
                id="client-type"
                value={formValues.type}
                onChange={(e) => {
                  const newType = e.target.value as ClientType;
                  handleFieldChange('type', newType);
                  if (newType !== 'particulier' && formErrors.prenom) {
                    setFormErrors((prev) => ({ ...prev, prenom: undefined }));
                  }
                }}
                className="input-field"
              >
                <option value="particulier">Particulier</option>
                <option value="entreprise">Entreprise</option>
                <option value="association">Association</option>
                <option value="administration">Administration</option>
              </select>
            </div>

            {/* Statut */}
            <div>
              <label
                htmlFor="client-statut"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]"
              >
                Statut
              </label>
              <select
                id="client-statut"
                value={formValues.statut}
                onChange={(e) =>
                  handleFieldChange('statut', e.target.value as ClientStatut)
                }
                className="input-field"
              >
                <option value="actif">Actif</option>
                <option value="prospect">Prospect</option>
                <option value="inactif">Inactif</option>
              </select>
            </div>

            {/* Nom */}
            <div>
              <label
                htmlFor="client-nom"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]"
              >
                {formValues.type === 'particulier'
                  ? 'Nom'
                  : 'Dénomination / Raison sociale'}{' '}
                <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
                <input
                  id="client-nom"
                  type="text"
                  value={formValues.nom}
                  onChange={(e) => handleFieldChange('nom', e.target.value)}
                  placeholder={
                    formValues.type === 'particulier'
                      ? 'Ex. : Ben Salah'
                      : 'Ex. : Société Carthage Services'
                  }
                  className={`input-field pl-9 ${
                    formErrors.nom ? 'border-red-500 focus:border-red-500' : ''
                  }`}
                />
              </div>
              {formErrors.nom && (
                <p className="mt-1 text-xs text-red-600">{formErrors.nom}</p>
              )}
            </div>

            {/* Prénom */}
            <div>
              <label
                htmlFor="client-prenom"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]"
              >
                Prénom{' '}
                {formValues.type === 'particulier' ? (
                  <span className="text-red-500">*</span>
                ) : (
                  <span className="font-normal normal-case">(optionnel)</span>
                )}
              </label>
              <input
                id="client-prenom"
                type="text"
                value={formValues.prenom}
                onChange={(e) => handleFieldChange('prenom', e.target.value)}
                placeholder={
                  formValues.type === 'particulier'
                    ? 'Ex. : Sami'
                    : 'Représentant légal (optionnel)'
                }
                className={`input-field ${
                  formErrors.prenom
                    ? 'border-red-500 focus:border-red-500'
                    : ''
                }`}
              />
              {formErrors.prenom && (
                <p className="mt-1 text-xs text-red-600">{formErrors.prenom}</p>
              )}
            </div>

            {/* Téléphone */}
            <div>
              <label
                htmlFor="client-telephone"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]"
              >
                Téléphone <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
                <input
                  id="client-telephone"
                  type="tel"
                  value={formValues.telephone}
                  onChange={(e) =>
                    handleFieldChange('telephone', e.target.value)
                  }
                  placeholder="+216 71 234 567"
                  className={`input-field pl-9 ${
                    formErrors.telephone
                      ? 'border-red-500 focus:border-red-500'
                      : ''
                  }`}
                />
              </div>
              {formErrors.telephone && (
                <p className="mt-1 text-xs text-red-600">
                  {formErrors.telephone}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="client-email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]"
              >
                Adresse e-mail <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
                <input
                  id="client-email"
                  type="email"
                  value={formValues.email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  placeholder="client@exemple.tn"
                  className={`input-field pl-9 ${
                    formErrors.email
                      ? 'border-red-500 focus:border-red-500'
                      : ''
                  }`}
                />
              </div>
              {formErrors.email && (
                <p className="mt-1 text-xs text-red-600">{formErrors.email}</p>
              )}
            </div>
          </div>

          {/* Adresse */}
          <div>
            <label
              htmlFor="client-adresse"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]"
            >
              Adresse <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
              <input
                id="client-adresse"
                type="text"
                value={formValues.adresse}
                onChange={(e) => handleFieldChange('adresse', e.target.value)}
                placeholder="Avenue Habib Bourguiba, Tunis"
                className={`input-field pl-9 ${
                  formErrors.adresse
                    ? 'border-red-500 focus:border-red-500'
                    : ''
                }`}
              />
            </div>
            {formErrors.adresse && (
              <p className="mt-1 text-xs text-red-600">{formErrors.adresse}</p>
            )}
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="client-notes"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]"
            >
              Notes internes
            </label>
            <textarea
              id="client-notes"
              rows={3}
              value={formValues.notes}
              onChange={(e) => handleFieldChange('notes', e.target.value)}
              placeholder="Informations complémentaires, contexte juridique, préférences de contact..."
              className="input-field resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E7EAF0] pt-4">
            <button
              type="button"
              onClick={closeAddModal}
              className="btn-secondary"
            >
              Annuler
            </button>
            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" />
              Enregistrer le client
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirmation de suppression */}
      <ConfirmDialog
        isOpen={Boolean(clientToDelete)}
        onClose={() => setClientToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Supprimer le client"
        message={
          clientToDelete
            ? `Êtes-vous sûr de vouloir supprimer « ${getClientDisplayName(
                clientToDelete
              )} » ? Cette action est irréversible.`
            : ''
        }
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        variant="danger"
      />
    </div>
  );
}

export default Clients;
