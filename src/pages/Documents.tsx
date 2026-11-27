import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Download,
  File,
  FileText,
  Filter,
  FolderOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useStore } from '../store';
import type { Document as DocumentItem } from '../types';
import Modal from '../components/shared/Modal';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import EmptyState from '../components/shared/EmptyState';

type DocumentFormValues = Omit<DocumentItem, 'id'>;

const CATEGORIE_LABELS: Record<DocumentItem['categorie'], string> = {
  contrats: 'Contrats',
  courriers: 'Courriers',
  pieces_justificatives: 'Pièces justificatives',
  documents_judiciaires: 'Documents judiciaires',
  correspondances: 'Correspondances',
  autres: 'Autres',
};

const formatDateFR = (value: string): string => {
  const parts = value.split('T')[0].split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value || '—';
};

const getToday = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const getInitialForm = (): DocumentFormValues => ({
  nom: '',
  categorie: 'contrats',
  clientId: '',
  clientNom: '',
  dossierId: '',
  dossierRef: '',
  dateUpload: getToday(),
  typeFichier: 'PDF',
  taille: '',
});

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
};

export default function Documents() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { documents, clients, dossiers, addDocument, updateDocument, deleteDocument } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [categorieFilter, setCategorieFilter] = useState<'tous' | DocumentItem['categorie']>('tous');
  const [typeFilter, setTypeFilter] = useState('tous');

  const clientFilterId = searchParams.get('client') || '';
  const docParamId = searchParams.get('doc') || '';

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<DocumentFormValues>(getInitialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [documentToDelete, setDocumentToDelete] = useState<DocumentItem | null>(null);
  const [viewedDocument, setViewedDocument] = useState<DocumentItem | null>(null);

  useEffect(() => {
    if (!docParamId) return;
    const match = documents.find((doc) => doc.id === docParamId);
    if (match) {
      setViewedDocument(match);
    }
  }, [docParamId, documents]);

  const fileTypes = useMemo(
    () => Array.from(new Set(documents.map((doc) => doc.typeFichier))).sort(),
    [documents]
  );

  const stats = useMemo(
    () => ({
      total: documents.length,
      contrats: documents.filter((doc) => doc.categorie === 'contrats').length,
      pieces: documents.filter((doc) => doc.categorie === 'pieces_justificatives').length,
      judiciaires: documents.filter((doc) => doc.categorie === 'documents_judiciaires').length,
    }),
    [documents]
  );

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return documents
      .filter((doc) => {
        if (clientFilterId && doc.clientId !== clientFilterId) return false;
        if (categorieFilter !== 'tous' && doc.categorie !== categorieFilter) return false;
        if (typeFilter !== 'tous' && doc.typeFichier !== typeFilter) return false;
        if (!query) return true;
        return (
          doc.nom.toLowerCase().includes(query) ||
          (doc.clientNom ?? '').toLowerCase().includes(query) ||
          (doc.dossierRef ?? '').toLowerCase().includes(query)
        );
      })
      .sort((a, b) => b.dateUpload.localeCompare(a.dateUpload));
  }, [documents, clientFilterId, searchQuery, categorieFilter, typeFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || categorieFilter !== 'tous' || typeFilter !== 'tous';

  const resetFilters = () => {
    setSearchQuery('');
    setCategorieFilter('tous');
    setTypeFilter('tous');
  };

  const setField = <K extends keyof DocumentFormValues>(field: K, value: DocumentFormValues[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field in errors) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    const extension = file.name.split('.').pop()?.toUpperCase() ?? 'AUTRE';
    setForm((prev) => ({
      ...prev,
      nom: prev.nom || file.name,
      typeFichier: extension,
      taille: formatFileSize(file.size),
    }));
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(getInitialForm());
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (doc: DocumentItem) => {
    setEditingId(doc.id);
    setForm({ ...doc });
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.nom.trim()) nextErrors.nom = 'Le nom du document est obligatoire.';
    if (!form.dateUpload) nextErrors.dateUpload = 'La date de téléversement est obligatoire.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const client = clients.find((item) => item.id === form.clientId);
    const dossier = dossiers.find((item) => item.id === form.dossierId);
    const payload: DocumentFormValues = {
      ...form,
      nom: form.nom.trim(),
      taille: form.taille.trim() || '—',
      typeFichier: form.typeFichier.trim() || 'PDF',
      clientNom: client ? `${client.prenom} ${client.nom}`.trim() : '',
      dossierRef: dossier?.reference ?? '',
    };

    if (editingId) {
      updateDocument(editingId, payload);
    } else {
      addDocument(payload);
    }
    setFormOpen(false);
  };

  const handleDelete = () => {
    if (!documentToDelete) return;
    deleteDocument(documentToDelete.id);
    setDocumentToDelete(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#101B2B]">Documents</h1>
          <p className="mt-1 text-sm text-[#7B8493]">
            Référentiel des pièces, contrats et documents judiciaires du cabinet
          </p>
        </div>
        <button type="button" onClick={openAdd} className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Ajouter un document
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#7B8493]">Total documents</p>
            <p className="mt-2 text-2xl font-bold text-[#101B2B]">{stats.total}</p>
          </div>
          <FileText className="h-5 w-5 text-[#B99A62]" />
        </div>
        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#7B8493]">Contrats</p>
            <p className="mt-2 text-2xl font-bold text-[#101B2B]">{stats.contrats}</p>
          </div>
          <FolderOpen className="h-5 w-5 text-blue-600" />
        </div>
        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#7B8493]">Pièces justificatives</p>
            <p className="mt-2 text-2xl font-bold text-[#101B2B]">{stats.pieces}</p>
          </div>
          <File className="h-5 w-5 text-emerald-600" />
        </div>
        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#7B8493]">Documents judiciaires</p>
            <p className="mt-2 text-2xl font-bold text-[#101B2B]">{stats.judiciaires}</p>
          </div>
          <Calendar className="h-5 w-5 text-red-600" />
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
                placeholder="Rechercher un document, un client ou une référence..."
                aria-label="Rechercher un document"
                className="input-field pl-9"
              />
            </div>
            <div className="md:col-span-3">
              <select
                value={categorieFilter}
                onChange={(e) => setCategorieFilter(e.target.value as 'tous' | DocumentItem['categorie'])}
                aria-label="Filtrer par catégorie"
                className="input-field"
              >
                <option value="tous">Catégorie : Toutes</option>
                {(Object.keys(CATEGORIE_LABELS) as DocumentItem['categorie'][]).map((categorie) => (
                  <option key={categorie} value={categorie}>{CATEGORIE_LABELS[categorie]}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 md:col-span-3">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                aria-label="Filtrer par type de fichier"
                className="input-field"
              >
                <option value="tous">Format : Tous</option>
                {fileTypes.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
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
            <FileText className="h-4 w-4 text-[#B99A62]" />
            <h2 className="text-sm font-semibold text-[#202B3C]">Bibliothèque documentaire</h2>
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
            icon={FileText}
            title={documents.length === 0 ? 'Aucun document enregistré' : 'Aucun document trouvé'}
            description={
              documents.length === 0
                ? 'Ajoutez votre premier document au référentiel du cabinet.'
                : 'Aucun document ne correspond aux critères sélectionnés.'
            }
            actionLabel={documents.length === 0 ? 'Ajouter un document' : 'Réinitialiser les filtres'}
            onAction={documents.length === 0 ? openAdd : resetFilters}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Catégorie</th>
                  <th>Client / Dossier</th>
                  <th>Format</th>
                  <th>Taille</th>
                  <th>Ajouté le</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-[260px] truncate font-medium text-[#202B3C]">{doc.nom}</p>
                          <p className="text-xs text-[#7B8493]">{doc.typeFichier}</p>
                        </div>
                      </div>
                    </td>
                    <td><span className="badge badge-neutral">{CATEGORIE_LABELS[doc.categorie]}</span></td>
                    <td>
                      <p className="text-sm">{doc.clientNom || '—'}</p>
                      {doc.dossierRef && <p className="text-xs text-[#B99A62]">{doc.dossierRef}</p>}
                    </td>
                    <td className="whitespace-nowrap text-xs">{doc.typeFichier}</td>
                    <td className="whitespace-nowrap text-xs text-[#7B8493]">{doc.taille}</td>
                    <td className="whitespace-nowrap text-xs text-[#7B8493]">{formatDateFR(doc.dateUpload)}</td>
                    <td className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setViewedDocument(doc)}
                          title="Voir les détails"
                          aria-label={`Détails de ${doc.nom}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7B8493] hover:bg-[#F6F7F9] hover:text-[#101B2B]"
                        >
                          <File className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(doc)}
                          title="Modifier les informations"
                          aria-label={`Modifier ${doc.nom}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7B8493] hover:bg-[#F6F7F9] hover:text-[#101B2B]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDocumentToDelete(doc)}
                          title="Supprimer le document"
                          aria-label={`Supprimer ${doc.nom}`}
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
        title={editingId ? 'Modifier le document' : 'Ajouter un document'}
        size="lg"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {!editingId && (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F9FAFB] px-4 py-6 text-center transition-colors hover:border-[#B99A62] hover:bg-[#B99A62]/5">
              <Upload className="h-6 w-6 text-[#B99A62]" />
              <span className="text-sm font-medium text-[#202B3C]">Sélectionner un fichier (facultatif)</span>
              <span className="text-xs text-[#7B8493]">Le nom, le format et la taille seront pré-remplis.</span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
            </label>
          )}
          <div>
            <label htmlFor="doc-nom" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
              Nom du document <span className="text-red-500">*</span>
            </label>
            <input id="doc-nom" value={form.nom} onChange={(e) => setField('nom', e.target.value)} className={`input-field ${errors.nom ? 'border-red-500' : ''}`} />
            {errors.nom && <p className="mt-1 text-xs text-red-600">{errors.nom}</p>}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="doc-categorie" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Catégorie</label>
              <select id="doc-categorie" value={form.categorie} onChange={(e) => setField('categorie', e.target.value as DocumentItem['categorie'])} className="input-field">
                {(Object.keys(CATEGORIE_LABELS) as DocumentItem['categorie'][]).map((categorie) => (
                  <option key={categorie} value={categorie}>{CATEGORIE_LABELS[categorie]}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="doc-date" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Date d’ajout <span className="text-red-500">*</span></label>
              <input id="doc-date" type="date" value={form.dateUpload} onChange={(e) => setField('dateUpload', e.target.value)} className="input-field" />
            </div>
            <div>
              <label htmlFor="doc-type" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Format</label>
              <input id="doc-type" value={form.typeFichier} onChange={(e) => setField('typeFichier', e.target.value)} className="input-field" />
            </div>
            <div>
              <label htmlFor="doc-taille" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Taille</label>
              <input id="doc-taille" value={form.taille} onChange={(e) => setField('taille', e.target.value)} placeholder="Ex. : 1.2 Mo" className="input-field" />
            </div>
            <div>
              <label htmlFor="doc-client" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Client associé</label>
              <select id="doc-client" value={form.clientId} onChange={(e) => setField('clientId', e.target.value)} className="input-field">
                <option value="">Aucun client</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>{`${client.prenom} ${client.nom}`.trim()}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="doc-dossier" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Dossier associé</label>
              <select id="doc-dossier" value={form.dossierId} onChange={(e) => setField('dossierId', e.target.value)} className="input-field">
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
              {editingId ? 'Enregistrer' : 'Ajouter au référentiel'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(viewedDocument)}
        onClose={() => {
          setViewedDocument(null);
          if (searchParams.has('doc')) {
            const next = new URLSearchParams(searchParams);
            next.delete('doc');
            setSearchParams(next, { replace: true });
          }
        }}
        title="Détails du document"
        size="md"
      >
        {viewedDocument && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-[#101B2B]">{viewedDocument.nom}</h3>
                <p className="mt-0.5 text-xs text-[#7B8493]">Référentiel du cabinet</p>
              </div>
            </div>
            <div className="space-y-2 rounded-lg border border-[#E7EAF0] bg-[#F9FAFB] p-4 text-sm">
              <p className="flex items-center justify-between gap-3">
                <span className="text-[#7B8493]">Catégorie</span>
                <span className="font-medium">{CATEGORIE_LABELS[viewedDocument.categorie]}</span>
              </p>
              <p className="flex items-center justify-between gap-3">
                <span className="text-[#7B8493]">Format</span>
                <span className="font-medium">{viewedDocument.typeFichier}</span>
              </p>
              <p className="flex items-center justify-between gap-3">
                <span className="text-[#7B8493]">Taille</span>
                <span className="font-medium">{viewedDocument.taille}</span>
              </p>
              <p className="flex items-center justify-between gap-3">
                <span className="text-[#7B8493]">Ajouté le</span>
                <span className="font-medium">{formatDateFR(viewedDocument.dateUpload)}</span>
              </p>
            </div>
            {viewedDocument.clientNom && (
              <p className="flex items-center gap-2 text-sm">
                <User className="h-4 w-4 text-[#B99A62]" />
                {viewedDocument.clientNom}
              </p>
            )}
            {viewedDocument.dossierRef && (
              <p className="flex items-center gap-2 text-sm">
                <FolderOpen className="h-4 w-4 text-[#B99A62]" />
                {viewedDocument.dossierRef}
              </p>
            )}
            <div className="flex justify-end gap-3 border-t border-[#E7EAF0] pt-4">
              <button
                type="button"
                onClick={() => setViewedDocument(null)}
                className="btn-secondary"
              >
                <Download className="h-4 w-4" />
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  openEdit(viewedDocument);
                  setViewedDocument(null);
                }}
                className="btn-primary"
              >
                <Pencil className="h-4 w-4" />
                Modifier
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(documentToDelete)}
        onClose={() => setDocumentToDelete(null)}
        onConfirm={handleDelete}
        title="Supprimer le document"
        message={documentToDelete ? `Êtes-vous sûr de vouloir supprimer « ${documentToDelete.nom} » du référentiel ?` : ''}
        confirmLabel="Supprimer"
        variant="danger"
      />
    </div>
  );
}
