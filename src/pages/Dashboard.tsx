import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Calendar,
  CheckSquare,
  ChevronRight,
  Clock,
  FileText,
  PhoneCall,
  Plus,
  Scale,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useStore } from '../store';
import StatusBadge from '../components/shared/StatusBadge';
import PriorityBadge from '../components/shared/PriorityBadge';
import EmptyState from '../components/shared/EmptyState';

interface QuickAction {
  label: string;
  description: string;
  icon: LucideIcon;
  route: string;
  classes: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    label: 'Nouveau client',
    description: 'Ajouter une fiche au répertoire',
    icon: UserPlus,
    route: '/clients',
    classes: 'bg-[#101B2B]/5 text-[#101B2B]',
  },
  {
    label: 'Nouveau dossier',
    description: 'Ouvrir un dossier juridique',
    icon: Briefcase,
    route: '/dossiers',
    classes: 'bg-[#B99A62]/15 text-[#B99A62]',
  },
  {
    label: 'Planifier un RDV',
    description: 'Remplir l’agenda du cabinet',
    icon: Calendar,
    route: '/calendrier',
    classes: 'bg-blue-50 text-blue-600',
  },
  {
    label: 'Assistant IA',
    description: 'Interroger les données du cabinet',
    icon: Sparkles,
    route: '/assistant',
    classes: 'bg-emerald-50 text-emerald-600',
  },
];

const formatDateFR = (value: string): string => {
  if (!value) return '—';
  const date = parseISO(value.split('T')[0]);
  if (Number.isNaN(date.getTime())) return value;
  return format(date, 'dd/MM/yyyy', { locale: fr });
};

const formatActivityDate = (value: string): string => {
  const date = parseISO(value);
  if (Number.isNaN(date.getTime())) return value;
  return format(date, 'dd/MM/yyyy à HH:mm', { locale: fr });
};

const RDV_STATUS: Record<string, { label: string; classes: string }> = {
  planifie: { label: 'Planifié', classes: 'badge-info' },
  confirme: { label: 'Confirmé', classes: 'badge-success' },
  annule: { label: 'Annulé', classes: 'badge-danger' },
  termine: { label: 'Terminé', classes: 'badge-neutral' },
};

const getActivityIcon = (type: string): LucideIcon => {
  switch (type) {
    case 'client':
      return Users;
    case 'dossier':
      return Briefcase;
    case 'rendez_vous':
      return Calendar;
    case 'document':
      return FileText;
    case 'appel':
      return PhoneCall;
    default:
      return CheckSquare;
  }
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { clients, dossiers, rendezVous, appels, taches, activites, documents } = useStore();

  const [today] = useState(() => new Date());
  const todayKey = format(today, 'yyyy-MM-dd');

  const stats = useMemo(() => {
    const rdvDuJour = rendezVous.filter((rdv) => rdv.date === todayKey);
    const appelsEnAttente = appels.filter(
      (appel) => appel.statut === 'nouveau' || appel.statut === 'a_rappeler'
    );
    const tachesEnCours = taches.filter((tache) => tache.statut !== 'termine');
    return {
      totalClients: clients.length,
      totalDossiers: dossiers.filter((dossier) => dossier.statut !== 'cloture').length,
      rdvAujourdhui: rdvDuJour.length,
      appelsEnAttente: appelsEnAttente.length,
      tachesEnCours: tachesEnCours.length,
      totalDocuments: documents.length,
      dossiersUrgents: dossiers.filter((dossier) => dossier.statut === 'urgent').length,
    };
  }, [clients, dossiers, rendezVous, appels, taches, documents, todayKey]);

  const rdvDuJour = useMemo(
    () =>
      rendezVous
        .filter((rdv) => rdv.date === todayKey)
        .sort((a, b) => a.heureDebut.localeCompare(b.heureDebut)),
    [rendezVous, todayKey]
  );

  const prochainsRdv = useMemo(
    () =>
      rendezVous
        .filter(
          (rdv) =>
            rdv.date > todayKey &&
            (rdv.statut === 'planifie' || rdv.statut === 'confirme')
        )
        .sort((a, b) =>
          `${a.date} ${a.heureDebut}`.localeCompare(`${b.date} ${b.heureDebut}`)
        )
        .slice(0, 4),
    [rendezVous, todayKey]
  );

  const tachesPrioritaires = useMemo(
    () =>
      taches
        .filter((tache) => tache.statut !== 'termine')
        .sort((a, b) => {
          const priorityWeight = (value: string) =>
            value === 'urgente' ? 0 : value === 'importante' ? 1 : 2;
          const diff = priorityWeight(a.priorite) - priorityWeight(b.priorite);
          return diff !== 0 ? diff : a.dateEcheance.localeCompare(b.dateEcheance);
        })
        .slice(0, 5),
    [taches]
  );

  const appelsEnAttente = useMemo(
    () =>
      appels
        .filter((appel) => appel.statut === 'nouveau' || appel.statut === 'a_rappeler')
        .sort((a, b) => `${b.date} ${b.heure}`.localeCompare(`${a.date} ${a.heure}`))
        .slice(0, 5),
    [appels]
  );

  const echeances = useMemo(
    () =>
      dossiers
        .filter((dossier) => dossier.statut !== 'cloture' && dossier.prochaineEcheance)
        .sort((a, b) => a.prochaineEcheance.localeCompare(b.prochaineEcheance))
        .slice(0, 5),
    [dossiers]
  );

  const activitesRecentes = useMemo(
    () => [...activites].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6),
    [activites]
  );

  const dateDuJour = format(today, 'EEEE d MMMM yyyy', { locale: fr });
  const heureDuJour = format(today, 'HH:mm', { locale: fr });

  return (
    <div className="space-y-6">
      <div className="card overflow-hidden border-[#101B2B]/10">
        <div className="relative bg-[#101B2B] px-6 py-7 text-white sm:px-8">
          <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full border border-[#B99A62]/20" />
          <div className="pointer-events-none absolute -right-2 -top-8 h-40 w-40 rounded-full border border-[#B99A62]/10" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#B99A62]/40 bg-[#B99A62]/15">
                <Scale className="h-6 w-6 text-[#B99A62]" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#B99A62]">
                  Espace professionnel
                </p>
                <h1 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">
                  Bonjour Maître Fatma Arfaoui
                </h1>
                <p className="mt-2 text-sm capitalize text-white/65">
                  {dateDuJour} · {heureDuJour} — Voici l’essentiel de votre cabinet aujourd’hui.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate('/clients')}
                className="btn-primary"
              >
                <Plus className="h-4 w-4" />
                Nouveau client
              </button>
              <button
                type="button"
                onClick={() => navigate('/calendrier')}
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10"
              >
                <Calendar className="h-4 w-4" />
                Mon agenda
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link to="/clients" className="stat-card group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">
                Clients
              </p>
              <p className="mt-2 text-2xl font-bold text-[#101B2B]">{stats.totalClients}</p>
              <p className="mt-1 text-xs text-[#7B8493]">Portefeuille total</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#101B2B]/5 text-[#101B2B]">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1 text-xs font-medium text-[#B99A62] opacity-0 transition-opacity group-hover:opacity-100">
            Voir les clients <ArrowRight className="h-3 w-3" />
          </div>
        </Link>

        <Link to="/dossiers" className="stat-card group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">
                Dossiers actifs
              </p>
              <p className="mt-2 text-2xl font-bold text-[#101B2B]">{stats.totalDossiers}</p>
              <p className="mt-1 text-xs text-[#7B8493]">
                {stats.dossiersUrgents > 0 ? `${stats.dossiersUrgents} dossier(s) urgent(s)` : 'Aucun dossier urgent'}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#B99A62]/15 text-[#B99A62]">
              <Briefcase className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1 text-xs font-medium text-[#B99A62] opacity-0 transition-opacity group-hover:opacity-100">
            Voir les dossiers <ArrowRight className="h-3 w-3" />
          </div>
        </Link>

        <Link to="/calendrier" className="stat-card group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">
                Rendez-vous aujourd’hui
              </p>
              <p className="mt-2 text-2xl font-bold text-[#101B2B]">{stats.rdvAujourdhui}</p>
              <p className="mt-1 text-xs text-[#7B8493]">
                {prochainsRdv.length} à venir ensuite
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Calendar className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1 text-xs font-medium text-[#B99A62] opacity-0 transition-opacity group-hover:opacity-100">
            Ouvrir l’agenda <ArrowRight className="h-3 w-3" />
          </div>
        </Link>

        <Link to="/appels" className="stat-card group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">
                Appels à traiter
              </p>
              <p className="mt-2 text-2xl font-bold text-[#101B2B]">{stats.appelsEnAttente}</p>
              <p className="mt-1 text-xs text-[#7B8493]">
                {stats.tachesEnCours} tâche(s) en cours · {stats.totalDocuments} documents
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-600">
              <PhoneCall className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1 text-xs font-medium text-[#B99A62] opacity-0 transition-opacity group-hover:opacity-100">
            Voir les appels <ArrowRight className="h-3 w-3" />
          </div>
        </Link>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[#7B8493]">
          Accès rapides
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={() => navigate(action.route)}
                className="card flex items-center gap-3 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#B99A62]/40 hover:shadow-md"
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${action.classes}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[#202B3C]">{action.label}</span>
                  <span className="mt-0.5 block truncate text-xs text-[#7B8493]">{action.description}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#B99A62]" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="card overflow-hidden xl:col-span-2">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-sm font-semibold text-[#202B3C]">Agenda du jour</h2>
              <span className="badge badge-neutral">{rdvDuJour.length}</span>
            </div>
            <Link to="/calendrier" className="text-xs font-medium text-[#B99A62] hover:underline">
              Voir le calendrier
            </Link>
          </div>
          {rdvDuJour.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="Aucun rendez-vous aujourd’hui"
              description="Votre journée est libre. Consultez le calendrier pour les prochains rendez-vous."
              actionLabel="Ouvrir le calendrier"
              onAction={() => navigate('/calendrier')}
            />
          ) : (
            <div className="divide-y divide-[#E7EAF0]">
              {rdvDuJour.map((rdv) => (
                <div key={rdv.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="flex w-full shrink-0 items-center gap-3 sm:w-28 sm:flex-col sm:items-start sm:gap-0.5">
                    <span className="text-sm font-bold text-[#101B2B]">{rdv.heureDebut}</span>
                    <span className="text-xs text-[#7B8493]">→ {rdv.heureFin}</span>
                  </div>
                  <div className="min-w-0 flex-1 border-l-2 border-[#B99A62] pl-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-[#202B3C]">{rdv.titre}</p>
                      <span className={`badge ${RDV_STATUS[rdv.statut]?.classes ?? 'badge-neutral'}`}>
                        {RDV_STATUS[rdv.statut]?.label ?? rdv.statut}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#7B8493]">
                      <Clock className="h-3 w-3" />
                      {rdv.lieu}
                      {rdv.clientNom ? ` · ${rdv.clientNom}` : ''}
                      {rdv.dossierRef ? ` · ${rdv.dossierRef}` : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
          {prochainsRdv.length > 0 && (
            <div className="border-t border-[#E7EAF0] bg-[#F9FAFB]/70 px-4 py-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Ensuite
              </p>
              <div className="space-y-1.5">
                {prochainsRdv.map((rdv) => (
                  <div key={rdv.id} className="flex items-center justify-between gap-3 text-xs">
                    <span className="truncate text-[#202B3C]">
                      {formatDateFR(rdv.date)} · {rdv.heureDebut} — {rdv.titre}
                    </span>
                    <span className="shrink-0 text-[#7B8493]">{rdv.clientNom || 'Interne'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-sm font-semibold text-[#202B3C]">Tâches prioritaires</h2>
            </div>
            <Link to="/taches" className="text-xs font-medium text-[#B99A62] hover:underline">
              Toutes les tâches
            </Link>
          </div>
          {tachesPrioritaires.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="Aucune tâche en attente"
              description="Votre liste de tâches est à jour."
            />
          ) : (
            <div className="divide-y divide-[#E7EAF0]">
              {tachesPrioritaires.map((tache) => (
                <div key={tache.id} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-[#202B3C]">{tache.titre}</p>
                    <PriorityBadge priorite={tache.priorite} showIcon={false} />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#7B8493]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDateFR(tache.dateEcheance)}
                    </span>
                    <StatusBadge statut={tache.statut} type="tache" />
                    {tache.dossierRef && (
                      <span className="font-medium text-[#B99A62]">{tache.dossierRef}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="card overflow-hidden">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <PhoneCall className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-sm font-semibold text-[#202B3C]">Appels en attente</h2>
            </div>
            <Link to="/appels" className="text-xs font-medium text-[#B99A62] hover:underline">
              Voir tout
            </Link>
          </div>
          {appelsEnAttente.length === 0 ? (
            <EmptyState
              icon={PhoneCall}
              title="Aucun appel en attente"
              description="Tous les appels ont été traités."
            />
          ) : (
            <div className="divide-y divide-[#E7EAF0]">
              {appelsEnAttente.map((appel) => (
                <div key={appel.id} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#202B3C]">{appel.appelant}</p>
                      <p className="mt-0.5 truncate text-xs text-[#7B8493]">{appel.raison}</p>
                    </div>
                    <PriorityBadge priorite={appel.priorite} showIcon={false} />
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-[#7B8493]">
                    <StatusBadge statut={appel.statut} type="appel" />
                    <span>{formatDateFR(appel.date)} · {appel.heure}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-sm font-semibold text-[#202B3C]">Prochaines échéances</h2>
            </div>
            <Link to="/dossiers" className="text-xs font-medium text-[#B99A62] hover:underline">
              Voir tout
            </Link>
          </div>
          {echeances.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="Aucune échéance à venir"
              description="Aucune date limite n’est enregistrée sur les dossiers actifs."
            />
          ) : (
            <div className="divide-y divide-[#E7EAF0]">
              {echeances.map((dossier) => (
                <div key={dossier.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#B99A62]">{dossier.reference}</span>
                    <span className="text-xs font-semibold text-[#101B2B]">
                      {formatDateFR(dossier.prochaineEcheance)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-[#202B3C]">{dossier.objet}</p>
                  <p className="mt-1 truncate text-xs text-[#7B8493]">{dossier.clientNom}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-sm font-semibold text-[#202B3C]">Activité récente</h2>
            </div>
          </div>
          {activitesRecentes.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="Aucune activité récente"
              description="Les actions du cabinet apparaîtront ici."
            />
          ) : (
            <div className="divide-y divide-[#E7EAF0]">
              {activitesRecentes.map((activite) => {
                const Icon = getActivityIcon(activite.type);
                return (
                  <div key={activite.id} className="flex gap-3 px-4 py-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F6F7F9] text-[#7B8493]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#202B3C]">{activite.description}</p>
                      <p className="mt-0.5 text-[11px] text-[#7B8493]">
                        {formatActivityDate(activite.date)}
                        {activite.dossierRef ? ` · ${activite.dossierRef}` : ''}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
