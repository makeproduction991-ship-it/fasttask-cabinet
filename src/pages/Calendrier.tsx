import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useStore } from '../store';
import type { RendezVous } from '../types';
import Modal from '../components/shared/Modal';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import EmptyState from '../components/shared/EmptyState';

type RdvFormValues = Omit<RendezVous, 'id'>;

const RDV_TYPE_LABELS: Record<RendezVous['type'], string> = {
  consultation: 'Consultation',
  audience: 'Audience',
  reunion_interne: 'Réunion interne',
  echeance: 'Échéance',
  depot_documents: 'Dépôt de documents',
};

const RDV_STATUT_LABELS: Record<RendezVous['statut'], string> = {
  planifie: 'Planifié',
  confirme: 'Confirmé',
  annule: 'Annulé',
  termine: 'Terminé',
};

const STATUT_CLASSES: Record<RendezVous['statut'], string> = {
  planifie: 'badge-info',
  confirme: 'badge-success',
  annule: 'badge-danger',
  termine: 'badge-neutral',
};

const toDateKey = (date: Date): string => format(date, 'yyyy-MM-dd');

const getInitialForm = (dateKey: string): RdvFormValues => ({
  titre: '',
  date: dateKey,
  heureDebut: '09:00',
  heureFin: '10:00',
  clientId: '',
  clientNom: '',
  dossierId: '',
  dossierRef: '',
  lieu: 'Cabinet — Bureau B06',
  description: '',
  type: 'consultation',
  statut: 'planifie',
});

export default function Calendrier() {
  const { rendezVous, clients, dossiers, addRendezVous, updateRendezVous, deleteRendezVous } = useStore();

  const [today] = useState(() => new Date());
  const todayKey = toDateKey(today);
  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(today));
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<RdvFormValues>(() => getInitialForm(todayKey));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [rdvToDelete, setRdvToDelete] = useState<RendezVous | null>(null);

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 }),
        end: endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 }),
      }),
    [currentMonth]
  );

  const rdvByDate = useMemo(() => {
    const map = new Map<string, RendezVous[]>();
    rendezVous.forEach((rdv) => {
      const list = map.get(rdv.date) ?? [];
      list.push(rdv);
      map.set(rdv.date, list);
    });
    map.forEach((list) => list.sort((a, b) => a.heureDebut.localeCompare(b.heureDebut)));
    return map;
  }, [rendezVous]);

  const selectedRdv = useMemo(
    () => rdvByDate.get(selectedDate) ?? [],
    [rdvByDate, selectedDate]
  );

  const stats = useMemo(
    () => ({
      total: rendezVous.length,
      aujourdHui: (rdvByDate.get(todayKey) ?? []).length,
      aVenir: rendezVous.filter(
        (rdv) => rdv.date >= todayKey && (rdv.statut === 'planifie' || rdv.statut === 'confirme')
      ).length,
      confirmes: rendezVous.filter((rdv) => rdv.statut === 'confirme').length,
    }),
    [rendezVous, rdvByDate, todayKey]
  );

  const setField = <K extends keyof RdvFormValues>(field: K, value: RdvFormValues[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field in errors) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const openAdd = (dateKey?: string) => {
    setEditingId(null);
    setForm(getInitialForm(dateKey ?? selectedDate));
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (rdv: RendezVous) => {
    setEditingId(rdv.id);
    setForm({ ...rdv });
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.titre.trim()) nextErrors.titre = 'Le titre est obligatoire.';
    if (!form.date) nextErrors.date = 'La date est obligatoire.';
    if (!form.heureDebut || !form.heureFin) {
      nextErrors.heureDebut = 'Les horaires sont obligatoires.';
    } else if (form.heureFin <= form.heureDebut) {
      nextErrors.heureFin = "L'heure de fin doit être postérieure à l'heure de début.";
    }
    if (!form.lieu.trim()) nextErrors.lieu = 'Le lieu est obligatoire.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const client = clients.find((item) => item.id === form.clientId);
    const dossier = dossiers.find((item) => item.id === form.dossierId);
    const payload: RdvFormValues = {
      ...form,
      titre: form.titre.trim(),
      description: form.description.trim(),
      lieu: form.lieu.trim(),
      clientNom: client ? `${client.prenom} ${client.nom}`.trim() : '',
      dossierRef: dossier?.reference ?? '',
    };

    if (editingId) {
      updateRendezVous(editingId, payload);
    } else {
      addRendezVous(payload);
    }
    setSelectedDate(payload.date);
    setCurrentMonth(startOfMonth(parseISO(payload.date)));
    setFormOpen(false);
  };

  const handleDelete = () => {
    if (!rdvToDelete) return;
    deleteRendezVous(rdvToDelete.id);
    setRdvToDelete(null);
  };

  const selectedDateLabel = format(parseISO(selectedDate), 'EEEE d MMMM yyyy', { locale: fr });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#101B2B]">Calendrier</h1>
          <p className="mt-1 text-sm text-[#7B8493]">
            Agenda des audiences, consultations et échéances du cabinet
          </p>
        </div>
        <button type="button" onClick={() => openAdd()} className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Nouveau rendez-vous
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-[#7B8493]">Total rendez-vous</p>
          <p className="mt-2 text-2xl font-bold text-[#101B2B]">{stats.total}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-[#7B8493]">Aujourd’hui</p>
          <p className="mt-2 text-2xl font-bold text-[#101B2B]">{stats.aujourdHui}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-[#7B8493]">À venir</p>
          <p className="mt-2 text-2xl font-bold text-[#101B2B]">{stats.aVenir}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs uppercase tracking-wider text-[#7B8493]">Confirmés</p>
          <p className="mt-2 text-2xl font-bold text-[#101B2B]">{stats.confirmes}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="card overflow-hidden xl:col-span-2">
          <div className="card-header flex-wrap gap-3">
            <h2 className="text-base font-semibold capitalize text-[#101B2B]">
              {format(currentMonth, 'MMMM yyyy', { locale: fr })}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentMonth((prev) => subMonths(prev, 1))}
                aria-label="Mois précédent"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7EAF0] text-[#202B3C] hover:bg-[#F6F7F9]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentMonth(startOfMonth(today));
                  setSelectedDate(todayKey);
                }}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Aujourd’hui
              </button>
              <button
                type="button"
                onClick={() => setCurrentMonth((prev) => addMonths(prev, 1))}
                aria-label="Mois suivant"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7EAF0] text-[#202B3C] hover:bg-[#F6F7F9]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-[#E7EAF0] bg-[#F9FAFB]">
            {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((label) => (
              <div key={label} className="py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-[#7B8493]">
                {label}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {days.map((day) => {
              const key = toDateKey(day);
              const dayRdv = rdvByDate.get(key) ?? [];
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isSelected = key === selectedDate;
              const isToday = isSameDay(day, today);

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDate(key)}
                  onDoubleClick={() => openAdd(key)}
                  className={`min-h-[86px] border-b border-r border-[#E7EAF0] p-1.5 text-left transition-colors last:border-r-0 ${
                    isSelected ? 'bg-[#B99A62]/10' : 'bg-white hover:bg-[#F9FAFB]'
                  } ${!isCurrentMonth ? 'opacity-45' : ''}`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                      isToday
                        ? 'bg-[#101B2B] text-white'
                        : isSelected
                          ? 'bg-[#B99A62] text-white'
                          : 'text-[#202B3C]'
                    }`}
                  >
                    {format(day, 'd')}
                  </span>
                  <div className="mt-1 space-y-1">
                    {dayRdv.slice(0, 2).map((rdv) => (
                      <div
                        key={rdv.id}
                        className={`truncate rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          rdv.statut === 'annule'
                            ? 'bg-red-50 text-red-600 line-through'
                            : rdv.type === 'audience'
                              ? 'bg-[#101B2B]/10 text-[#101B2B]'
                              : 'bg-[#B99A62]/15 text-[#8A7040]'
                        }`}
                        title={`${rdv.heureDebut} — ${rdv.titre}`}
                      >
                        {rdv.heureDebut} {rdv.titre}
                      </div>
                    ))}
                    {dayRdv.length > 2 && (
                      <p className="px-1 text-[10px] text-[#7B8493]">+{dayRdv.length - 2} autre(s)</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="card-header flex-col items-start gap-1">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-sm font-semibold text-[#202B3C] capitalize">{selectedDateLabel}</h2>
            </div>
            <p className="text-xs text-[#7B8493]">{selectedRdv.length} rendez-vous programmé(s)</p>
          </div>
          {selectedRdv.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="Journée libre"
              description="Aucun rendez-vous n'est programmé pour cette date."
              actionLabel="Planifier un RDV"
              onAction={() => openAdd(selectedDate)}
            />
          ) : (
            <div className="divide-y divide-[#E7EAF0]">
              {selectedRdv.map((rdv) => (
                <div key={rdv.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#202B3C]">{rdv.titre}</p>
                      <p className="mt-0.5 text-xs text-[#7B8493]">{RDV_TYPE_LABELS[rdv.type]}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(rdv)}
                        aria-label={`Modifier ${rdv.titre}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#7B8493] hover:bg-[#F6F7F9] hover:text-[#101B2B]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRdvToDelete(rdv)}
                        aria-label={`Supprimer ${rdv.titre}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#7B8493] hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1.5 text-xs text-[#7B8493]">
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      {rdv.heureDebut} — {rdv.heureFin}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {rdv.lieu}
                    </p>
                    {rdv.clientNom && (
                      <p className="flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 shrink-0" />
                        {rdv.clientNom} {rdv.dossierRef ? `· ${rdv.dossierRef}` : ''}
                      </p>
                    )}
                  </div>
                  {rdv.description && (
                    <p className="mt-2 rounded-lg bg-[#F9FAFB] p-2 text-xs text-[#7B8493]">{rdv.description}</p>
                  )}
                  <div className="mt-3">
                    <span className={`badge ${STATUT_CLASSES[rdv.statut]}`}>
                      {RDV_STATUT_LABELS[rdv.statut]}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Modifier le rendez-vous' : 'Nouveau rendez-vous'}
        size="lg"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="rdv-titre" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
              Titre <span className="text-red-500">*</span>
            </label>
            <input
              id="rdv-titre"
              value={form.titre}
              onChange={(e) => setField('titre', e.target.value)}
              placeholder="Ex. : Consultation initiale"
              className={`input-field ${errors.titre ? 'border-red-500' : ''}`}
            />
            {errors.titre && <p className="mt-1 text-xs text-red-600">{errors.titre}</p>}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label htmlFor="rdv-date" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Date <span className="text-red-500">*</span>
              </label>
              <input id="rdv-date" type="date" value={form.date} onChange={(e) => setField('date', e.target.value)} className={`input-field ${errors.date ? 'border-red-500' : ''}`} />
              {errors.date && <p className="mt-1 text-xs text-red-600">{errors.date}</p>}
            </div>
            <div>
              <label htmlFor="rdv-debut" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Début <span className="text-red-500">*</span>
              </label>
              <input id="rdv-debut" type="time" value={form.heureDebut} onChange={(e) => setField('heureDebut', e.target.value)} className="input-field" />
            </div>
            <div>
              <label htmlFor="rdv-fin" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Fin <span className="text-red-500">*</span>
              </label>
              <input id="rdv-fin" type="time" value={form.heureFin} onChange={(e) => setField('heureFin', e.target.value)} className={`input-field ${errors.heureFin ? 'border-red-500' : ''}`} />
              {errors.heureFin && <p className="mt-1 text-xs text-red-600">{errors.heureFin}</p>}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rdv-type" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Type</label>
              <select id="rdv-type" value={form.type} onChange={(e) => setField('type', e.target.value as RendezVous['type'])} className="input-field">
                {(Object.keys(RDV_TYPE_LABELS) as RendezVous['type'][]).map((type) => (
                  <option key={type} value={type}>{RDV_TYPE_LABELS[type]}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rdv-statut" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Statut</label>
              <select id="rdv-statut" value={form.statut} onChange={(e) => setField('statut', e.target.value as RendezVous['statut'])} className="input-field">
                {(Object.keys(RDV_STATUT_LABELS) as RendezVous['statut'][]).map((statut) => (
                  <option key={statut} value={statut}>{RDV_STATUT_LABELS[statut]}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rdv-client" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Client</label>
              <select
                id="rdv-client"
                value={form.clientId}
                onChange={(e) => setField('clientId', e.target.value)}
                className="input-field"
              >
                <option value="">Aucun client (interne)</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>{`${client.prenom} ${client.nom}`.trim()}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rdv-dossier" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Dossier associé</label>
              <select
                id="rdv-dossier"
                value={form.dossierId}
                onChange={(e) => setField('dossierId', e.target.value)}
                className="input-field"
              >
                <option value="">Aucun dossier</option>
                {dossiers.map((dossier) => (
                  <option key={dossier.id} value={dossier.id}>{dossier.reference} — {dossier.objet}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="rdv-lieu" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
              Lieu <span className="text-red-500">*</span>
            </label>
            <input id="rdv-lieu" value={form.lieu} onChange={(e) => setField('lieu', e.target.value)} className={`input-field ${errors.lieu ? 'border-red-500' : ''}`} />
            {errors.lieu && <p className="mt-1 text-xs text-red-600">{errors.lieu}</p>}
          </div>
          <div>
            <label htmlFor="rdv-description" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Description</label>
            <textarea id="rdv-description" rows={3} value={form.description} onChange={(e) => setField('description', e.target.value)} className="input-field resize-none" />
          </div>
          <div className="flex justify-end gap-3 border-t border-[#E7EAF0] pt-4">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">Annuler</button>
            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" />
              {editingId ? 'Enregistrer' : 'Planifier le rendez-vous'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(rdvToDelete)}
        onClose={() => setRdvToDelete(null)}
        onConfirm={handleDelete}
        title="Supprimer le rendez-vous"
        message={rdvToDelete ? `Êtes-vous sûr de vouloir supprimer « ${rdvToDelete.titre} » du ${format(parseISO(rdvToDelete.date), 'dd/MM/yyyy')} ?` : ''}
        confirmLabel="Supprimer"
        variant="danger"
      />
    </div>
  );
}
