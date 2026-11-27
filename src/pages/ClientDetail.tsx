import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Calendar,
  ChevronRight,
  Download,
  FileText,
  FolderOpen,
  Mail,
  MapPin,
  Pencil,
  Phone,
  PhoneCall,
  Plus,
  User,
} from 'lucide-react';
import { useStore } from '../store';
import type { Client, Document as DocumentItem, Dossier } from '../types';
import Modal from '../components/shared/Modal';
import StatusBadge from '../components/shared/StatusBadge';
import PriorityBadge from '../components/shared/PriorityBadge';
import EmptyState from '../components/shared/EmptyState';

const formatDateFR = (value: string): string => {
  if (!value) return '—';
  const parts = value.split('T')[0].split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return value;
};

const getInitials = (client: Client): string => {
  const first = client.prenom ? client.prenom.charAt(0) : client.nom.charAt(0);
  const second = client.prenom
    ? client.nom.charAt(0)
    : client.nom.split(' ')[1]?.charAt(0) ?? client.nom.charAt(1) ?? '';
  return `${first}${second}`.toUpperCase();
};

const TYPE_LABELS: Record<Client['type'], string> = {
  particulier: 'Particulier',
  entreprise: 'Entreprise',
  association: 'Association',
  administration: 'Administration',
};

const DOSSIER_TYPE_LABELS: Record<Dossier['type'], string> = {
  civil: 'Civil',
  penal: 'Pénal',
  commercial: 'Commercial',
  familial: 'Familial',
  immobilier: 'Immobilier',
  administratif: 'Administratif',
  travail: 'Travail',
};

const CATEGORIE_LABELS: Record<DocumentItem['categorie'], string> = {
  contrats: 'Contrats',
  courriers: 'Courriers',
  pieces_justificatives: 'Pièces justificatives',
  documents_judiciaires: 'Documents judiciaires',
  correspondances: 'Correspondances',
  autres: 'Autres',
};

export default function ClientDetail() {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const { clients, dossiers, rendezVous, appels, documents, updateClient } = useStore();

  const client = clients.find((item) => item.id === clientId);
  const [editOpen, setEditOpen] = useState(false);
  const [selectedDossier, setSelectedDossier] = useState<Dossier | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<DocumentItem | null>(null);
  const [form, setForm] = useState({
    nom: client?.nom ?? '',
    prenom: client?.prenom ?? '',
    telephone: client?.telephone ?? '',
    email: client?.email ?? '',
    adresse: client?.adresse ?? '',
    statut: client?.statut ?? 'actif' as Client['statut'],
    notes: client?.notes ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clientDossiers = useMemo(
    () => dossiers.filter((item) => item.clientId === clientId),
    [dossiers, clientId]
  );
  const clientRdv = useMemo(
    () =>
      rendezVous
        .filter((item) => item.clientId === clientId)
        .sort((a, b) => `${b.date} ${b.heureDebut}`.localeCompare(`${a.date} ${a.heureDebut}`))
        .slice(0, 5),
    [rendezVous, clientId]
  );
  const clientAppels = useMemo(
    () =>
      appels
        .filter((item) => item.clientId === clientId)
        .sort((a, b) => `${b.date} ${b.heure}`.localeCompare(`${a.date} ${a.heure}`))
        .slice(0, 5),
    [appels, clientId]
  );
  const clientDocuments = useMemo(
    () => documents.filter((item) => item.clientId === clientId),
    [documents, clientId]
  );

  const selectedDossierDocuments = useMemo(
    () =>
      selectedDossier
        ? documents.filter((item) => item.dossierId === selectedDossier.id)
        : [],
    [documents, selectedDossier]
  );

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!client) {
    return (
      <div className="card">
        <EmptyState
          icon={User}
          title="Client introuvable"
          description="Ce client n'existe plus ou l'adresse est incorrecte."
          actionLabel="Retour aux clients"
          onAction={() => navigate('/clients')}
        />
      </div>
    );
  }

  const openEdit = () => {
    setForm({
      nom: client.nom,
      prenom: client.prenom,
      telephone: client.telephone,
      email: client.email,
      adresse: client.adresse,
      statut: client.statut,
      notes: client.notes,
    });
    setErrors({});
    setEditOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.nom.trim()) nextErrors.nom = 'Le nom est obligatoire.';
    if (!form.telephone.trim()) nextErrors.telephone = 'Le téléphone est obligatoire.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = 'Adresse e-mail invalide.';
    }
    if (!form.adresse.trim()) nextErrors.adresse = "L'adresse est obligatoire.";
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    updateClient(client.id, {
      nom: form.nom.trim(),
      prenom: form.prenom.trim(),
      telephone: form.telephone.trim(),
      email: form.email.trim(),
      adresse: form.adresse.trim(),
      statut: form.statut,
      notes: form.notes.trim(),
      dernierContact: new Date().toISOString().slice(0, 10),
    });
    setEditOpen(false);
  };

  const displayName = `${client.prenom} ${client.nom}`.trim();

  return (
    <div className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate('/clients')}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#7B8493] hover:text-[#101B2B]"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux clients
        </button>

        <div className="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#101B2B] text-lg font-semibold text-[#B99A62]">
              {getInitials(client)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-[#101B2B]">{displayName}</h1>
                <StatusBadge statut={client.statut} type="client" />
              </div>
              <p className="mt-1 text-sm text-[#7B8493]">
                {TYPE_LABELS[client.type]} · Inscrit le {formatDateFR(client.dateInscription)}
              </p>
            </div>
          </div>
          <button type="button" onClick={openEdit} className="btn-secondary self-start sm:self-auto">
            <Pencil className="h-4 w-4" />
            Modifier la fiche
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => scrollToSection('client-dossiers')}
          className="stat-card flex items-center justify-between text-left transition hover:border-[#B99A62]/60"
        >
          <div>
            <p className="text-xs uppercase tracking-wider text-[#7B8493]">Dossiers</p>
            <p className="mt-1.5 text-2xl font-bold text-[#101B2B]">{clientDossiers.length}</p>
          </div>
          <FolderOpen className="h-5 w-5 text-[#B99A62]" />
        </button>
        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#7B8493]">Rendez-vous</p>
            <p className="mt-1.5 text-2xl font-bold text-[#101B2B]">{clientRdv.length}</p>
          </div>
          <Calendar className="h-5 w-5 text-blue-600" />
        </div>
        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#7B8493]">Appels</p>
            <p className="mt-1.5 text-2xl font-bold text-[#101B2B]">{clientAppels.length}</p>
          </div>
          <PhoneCall className="h-5 w-5 text-red-600" />
        </div>
        <button
          type="button"
          onClick={() => scrollToSection('client-documents')}
          className="stat-card flex items-center justify-between text-left transition hover:border-[#B99A62]/60"
        >
          <div>
            <p className="text-xs uppercase tracking-wider text-[#7B8493]">Documents</p>
            <p className="mt-1.5 text-2xl font-bold text-[#101B2B]">{clientDocuments.length}</p>
          </div>
          <FileText className="h-5 w-5 text-emerald-600" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-sm font-semibold text-[#202B3C]">Coordonnées</h2>
            </div>
          </div>
          <div className="card-body grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-3">
              <Phone className="h-4 w-4 shrink-0 text-[#7B8493]" />
              <div>
                <p className="text-xs text-[#7B8493]">Téléphone</p>
                <p className="text-sm font-medium">{client.telephone}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 shrink-0 text-[#7B8493]" />
              <div className="min-w-0">
                <p className="text-xs text-[#7B8493]">E-mail</p>
                <p className="truncate text-sm font-medium">{client.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 sm:col-span-2">
              <MapPin className="h-4 w-4 shrink-0 text-[#7B8493]" />
              <div>
                <p className="text-xs text-[#7B8493]">Adresse</p>
                <p className="text-sm font-medium">{client.adresse}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Building2 className="h-4 w-4 shrink-0 text-[#7B8493]" />
              <div>
                <p className="text-xs text-[#7B8493]">Type</p>
                <p className="text-sm font-medium">{TYPE_LABELS[client.type]}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="h-4 w-4 shrink-0 text-[#7B8493]" />
              <div>
                <p className="text-xs text-[#7B8493]">Dernier contact</p>
                <p className="text-sm font-medium">{formatDateFR(client.dernierContact)}</p>
              </div>
            </div>
            {client.notes && (
              <div className="sm:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Notes internes</p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#202B3C]">{client.notes}</p>
              </div>
            )}
          </div>
        </div>

        <div id="client-dossiers" className="card overflow-hidden">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-sm font-semibold text-[#202B3C]">Dossiers du client</h2>
            </div>
            <Link to={`/dossiers?client=${client.id}`} className="text-xs font-medium text-[#B99A62] hover:underline">
              Voir tout
            </Link>
          </div>
          {clientDossiers.length === 0 ? (
            <EmptyState icon={FolderOpen} title="Aucun dossier" description="Aucun dossier n'est associé à ce client." />
          ) : (
            <div className="divide-y divide-[#E7EAF0]">
              {clientDossiers.map((dossier) => (
                <button
                  key={dossier.id}
                  type="button"
                  onClick={() => setSelectedDossier(dossier)}
                  className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#F6F7F9]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-[#101B2B] group-hover:text-[#B99A62]">{dossier.reference}</p>
                      <span className="text-[11px] text-[#7B8493]">{DOSSIER_TYPE_LABELS[dossier.type]}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#7B8493]">{dossier.objet}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <StatusBadge statut={dossier.statut} type="dossier" />
                      <PriorityBadge priorite={dossier.priorite} showIcon={false} />
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#7B8493] transition-transform group-hover:translate-x-0.5 group-hover:text-[#B99A62]" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div id="client-documents" className="card overflow-hidden">
        <div className="card-header">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#B99A62]" />
            <h2 className="text-sm font-semibold text-[#202B3C]">Documents du client</h2>
          </div>
          <Link to={`/documents?client=${client.id}`} className="text-xs font-medium text-[#B99A62] hover:underline">
            Voir tout
          </Link>
        </div>
        {clientDocuments.length === 0 ? (
          <EmptyState icon={FileText} title="Aucun document" description="Aucun document n'est associé à ce client." />
        ) : (
          <div className="divide-y divide-[#E7EAF0]">
            {clientDocuments.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedDocument(doc)}
                className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#F6F7F9]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#101B2B]/5 text-[#101B2B] group-hover:bg-[#B99A62]/15 group-hover:text-[#B99A62]">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#101B2B] group-hover:text-[#B99A62]">
                      {doc.nom}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#7B8493]">
                      {CATEGORIE_LABELS[doc.categorie]}
                      {doc.dossierRef ? ` · ${doc.dossierRef}` : ''} · {doc.typeFichier} ({doc.taille})
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-xs text-[#7B8493]">
                  <span className="hidden sm:inline">{formatDateFR(doc.dateUpload)}</span>
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:text-[#B99A62]" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card overflow-hidden">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-sm font-semibold text-[#202B3C]">Rendez-vous récents</h2>
            </div>
            <Link to="/calendrier" className="text-xs font-medium text-[#B99A62] hover:underline">
              Agenda
            </Link>
          </div>
          {clientRdv.length === 0 ? (
            <EmptyState icon={Calendar} title="Aucun rendez-vous" description="Aucun rendez-vous enregistré pour ce client." />
          ) : (
            <div className="divide-y divide-[#E7EAF0]">
              {clientRdv.map((rdv) => (
                <div key={rdv.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#202B3C]">{rdv.titre}</p>
                    <p className="text-xs text-[#7B8493]">{rdv.lieu}</p>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-[#B99A62]">
                    {formatDateFR(rdv.date)} · {rdv.heureDebut}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <PhoneCall className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-sm font-semibold text-[#202B3C]">Appels récents</h2>
            </div>
            <Link to="/appels" className="text-xs font-medium text-[#B99A62] hover:underline">
              Voir tout
            </Link>
          </div>
          {clientAppels.length === 0 ? (
            <EmptyState icon={PhoneCall} title="Aucun appel" description="Aucun appel enregistré pour ce client." />
          ) : (
            <div className="divide-y divide-[#E7EAF0]">
              {clientAppels.map((appel) => (
                <div key={appel.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium text-[#202B3C]">{appel.raison}</p>
                    <StatusBadge statut={appel.statut} type="appel" />
                  </div>
                  <p className="mt-1 text-xs text-[#7B8493]">
                    {formatDateFR(appel.date)} · {appel.heure}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Modifier la fiche client" size="lg">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-nom" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Nom <span className="text-red-500">*</span></label>
              <input id="edit-nom" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} className={`input-field ${errors.nom ? 'border-red-500' : ''}`} />
              {errors.nom && <p className="mt-1 text-xs text-red-600">{errors.nom}</p>}
            </div>
            <div>
              <label htmlFor="edit-prenom" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Prénom</label>
              <input id="edit-prenom" value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} className="input-field" />
            </div>
            <div>
              <label htmlFor="edit-tel" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Téléphone <span className="text-red-500">*</span></label>
              <input id="edit-tel" value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} className={`input-field ${errors.telephone ? 'border-red-500' : ''}`} />
              {errors.telephone && <p className="mt-1 text-xs text-red-600">{errors.telephone}</p>}
            </div>
            <div>
              <label htmlFor="edit-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">E-mail <span className="text-red-500">*</span></label>
              <input id="edit-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`input-field ${errors.email ? 'border-red-500' : ''}`} />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="edit-adresse" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Adresse <span className="text-red-500">*</span></label>
              <input id="edit-adresse" value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })} className={`input-field ${errors.adresse ? 'border-red-500' : ''}`} />
              {errors.adresse && <p className="mt-1 text-xs text-red-600">{errors.adresse}</p>}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="edit-statut" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Statut</label>
              <select id="edit-statut" value={form.statut} onChange={(e) => setForm({ ...form, statut: e.target.value as Client['statut'] })} className="input-field">
                <option value="actif">Actif</option>
                <option value="inactif">Inactif</option>
                <option value="prospect">Prospect</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="edit-notes" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Notes internes</label>
              <textarea id="edit-notes" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input-field resize-none" />
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-[#E7EAF0] pt-4">
            <button type="button" onClick={() => setEditOpen(false)} className="btn-secondary">Annuler</button>
            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" />
              Enregistrer
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(selectedDossier)}
        onClose={() => setSelectedDossier(null)}
        title={selectedDossier ? `Dossier ${selectedDossier.reference}` : ''}
        size="lg"
      >
        {selectedDossier && (
          <div className="space-y-5">
            <div>
              <h3 className="text-lg font-semibold text-[#101B2B]">{selectedDossier.objet}</h3>
              <p className="mt-1 text-sm text-[#7B8493]">{displayName}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge statut={selectedDossier.statut} type="dossier" />
              <PriorityBadge priorite={selectedDossier.priorite} />
              <span className="badge badge-neutral">{DOSSIER_TYPE_LABELS[selectedDossier.type]}</span>
            </div>
            <div className="grid grid-cols-1 gap-4 rounded-lg border border-[#E7EAF0] bg-[#F9FAFB] p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#7B8493]">Ouverture</p>
                <p className="mt-1 text-sm font-medium">{formatDateFR(selectedDossier.dateOuverture)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-[#7B8493]">Prochaine échéance</p>
                <p className="mt-1 text-sm font-medium">{formatDateFR(selectedDossier.prochaineEcheance)}</p>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Description</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#202B3C]">
                {selectedDossier.description || 'Aucune description renseignée.'}
              </p>
            </div>
            {selectedDossier.notes && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Notes internes</p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#202B3C]">{selectedDossier.notes}</p>
              </div>
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Documents liés ({selectedDossierDocuments.length})
              </p>
              {selectedDossierDocuments.length === 0 ? (
                <p className="mt-1.5 text-xs text-[#7B8493]">Aucun document rattaché à ce dossier.</p>
              ) : (
                <div className="mt-2 divide-y divide-[#E7EAF0] rounded-lg border border-[#E7EAF0]">
                  {selectedDossierDocuments.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setSelectedDossier(null);
                        setSelectedDocument(doc);
                      }}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-[#F6F7F9]"
                    >
                      <span className="flex min-w-0 items-center gap-2 font-medium text-[#101B2B]">
                        <FileText className="h-4 w-4 shrink-0 text-[#B99A62]" />
                        <span className="truncate">{doc.nom}</span>
                      </span>
                      <span className="shrink-0 text-xs text-[#7B8493]">{doc.typeFichier} · {doc.taille}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-3 border-t border-[#E7EAF0] pt-4">
              <button type="button" onClick={() => setSelectedDossier(null)} className="btn-secondary">
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = selectedDossier.id;
                  setSelectedDossier(null);
                  navigate(`/dossiers?dossier=${id}`);
                }}
                className="btn-primary"
              >
                Ouvrir dans Dossiers
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(selectedDocument)}
        onClose={() => setSelectedDocument(null)}
        title="Détails du document"
        size="md"
      >
        {selectedDocument && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-[#101B2B]">{selectedDocument.nom}</h3>
                <p className="mt-0.5 text-xs text-[#7B8493]">Référentiel du cabinet</p>
              </div>
            </div>
            <div className="space-y-2 rounded-lg border border-[#E7EAF0] bg-[#F9FAFB] p-4 text-sm">
              <p className="flex items-center justify-between gap-3">
                <span className="text-[#7B8493]">Catégorie</span>
                <span className="font-medium">{CATEGORIE_LABELS[selectedDocument.categorie]}</span>
              </p>
              <p className="flex items-center justify-between gap-3">
                <span className="text-[#7B8493]">Format</span>
                <span className="font-medium">{selectedDocument.typeFichier}</span>
              </p>
              <p className="flex items-center justify-between gap-3">
                <span className="text-[#7B8493]">Taille</span>
                <span className="font-medium">{selectedDocument.taille}</span>
              </p>
              <p className="flex items-center justify-between gap-3">
                <span className="text-[#7B8493]">Ajouté le</span>
                <span className="font-medium">{formatDateFR(selectedDocument.dateUpload)}</span>
              </p>
            </div>
            {selectedDocument.dossierRef && (
              <p className="flex items-center gap-2 text-sm text-[#202B3C]">
                <FolderOpen className="h-4 w-4 text-[#B99A62]" />
                Dossier : {selectedDocument.dossierRef}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-3 border-t border-[#E7EAF0] pt-4">
              <button type="button" onClick={() => setSelectedDocument(null)} className="btn-secondary">
                <Download className="h-4 w-4" />
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = selectedDocument.id;
                  setSelectedDocument(null);
                  navigate(`/documents?doc=${id}`);
                }}
                className="btn-primary"
              >
                Ouvrir dans Documents
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
