import { useMemo, useState } from 'react';
import {
  Users,
  FolderKanban,
  Calendar,
  PhoneCall,
  TrendingUp,
  BarChart3,
  PieChart as PieChartIcon,
  Filter,
  RotateCcw,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useStore } from '../store';
import type { Appel, Client, Dossier, RendezVous } from '../types';

type PeriodeFiltre = 'tout' | '6_mois' | '12_mois' | '2026';

interface ChartDatum {
  name: string;
  value: number;
  color?: string;
}

interface MonthlyClientsDatum {
  moisKey: string;
  mois: string;
  nouveauxClients: number;
  cumul: number;
}

interface MonthlyRdvDatum {
  moisKey: string;
  mois: string;
  confirmesOuTermines: number;
  planifies: number;
  annules: number;
  total: number;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: {
    name?: string;
    value?: number;
    total?: number;
    pourcentage?: string;
  };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
  unitLabel?: string;
}

const COLORS = {
  gold: '#B99A62',
  navy: '#101B2B',
  slate: '#64748B',
  goldLight: '#D4BC8B',
  navyLight: '#334155',
  slateLight: '#94A3B8',
};

const MOIS_FR_COURTS = [
  'Jan',
  'Fév',
  'Mar',
  'Avr',
  'Mai',
  'Juin',
  'Juil',
  'Août',
  'Sep',
  'Oct',
  'Nov',
  'Déc',
];

const CLIENT_TYPE_LABELS: Record<Client['type'], string> = {
  particulier: 'Particuliers',
  entreprise: 'Entreprises',
  association: 'Associations',
  administration: 'Administrations',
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

const DOSSIER_STATUT_LABELS: Record<Dossier['statut'], string> = {
  en_cours: 'En cours',
  en_attente: 'En attente',
  cloture: 'Clôturé',
  urgent: 'Urgent',
};

const APPEL_STATUT_LABELS: Record<Appel['statut'], string> = {
  nouveau: 'Nouveau',
  a_rappeler: 'À rappeler',
  en_attente: 'En attente',
  traite: 'Traité',
};

const CLIENT_TYPE_COLORS: Record<Client['type'], string> = {
  particulier: COLORS.gold,
  entreprise: COLORS.navy,
  association: COLORS.slate,
  administration: COLORS.slateLight,
};

const DOSSIER_STATUT_COLORS: Record<Dossier['statut'], string> = {
  en_cours: COLORS.gold,
  en_attente: COLORS.slate,
  cloture: COLORS.navy,
  urgent: COLORS.navyLight,
};

const APPEL_STATUT_COLORS: Record<Appel['statut'], string> = {
  nouveau: COLORS.goldLight,
  a_rappeler: COLORS.gold,
  en_attente: COLORS.slate,
  traite: COLORS.navy,
};

function formatDateFR(date: Date): string {
  const jour = String(date.getDate()).padStart(2, '0');
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  const annee = date.getFullYear();
  return `${jour}/${mois}/${annee}`;
}

function formatTime24h(date: Date): string {
  const heures = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${heures}:${minutes}`;
}

function formatMoisLabel(moisKey: string): string {
  const parts = moisKey.split('-');
  if (parts.length !== 2) return moisKey;
  const annee = parts[0];
  const moisIndex = Number(parts[1]) - 1;
  const nomMois = MOIS_FR_COURTS[moisIndex] ?? parts[1];
  return `${nomMois} ${annee}`;
}

function parseDateSafe(dateStr: string): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const year = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const day = Number(parts[2]);
    if (!Number.isNaN(year) && !Number.isNaN(month) && !Number.isNaN(day)) {
      return new Date(year, month, day);
    }
  }
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function isInPeriode(dateStr: string, periode: PeriodeFiltre, referenceDate: Date): boolean {
  if (periode === 'tout') return true;
  const date = parseDateSafe(dateStr);
  if (!date) return false;

  if (periode === '2026') {
    return date.getFullYear() === 2026;
  }

  const monthsBack = periode === '6_mois' ? 6 : 12;
  const cutoff = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - (monthsBack - 1), 1);
  return date >= cutoff;
}

function CustomTooltip({ active, payload, label, unitLabel }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="rounded-lg border border-[#E7EAF0] bg-white px-3.5 py-2.5 shadow-lg">
      {label && (
        <p className="mb-1.5 border-b border-[#E7EAF0] pb-1 text-xs font-semibold text-[#101B2B]">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const entryName = entry.name || entry.payload?.name || 'Valeur';
          const entryValue = entry.value ?? entry.payload?.value ?? 0;
          const pourcentage = entry.payload?.pourcentage;
          return (
            <div key={`${entryName}-${idx}`} className="flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: entry.color || COLORS.gold }}
                />
                <span className="text-[#7B8493]">{entryName} :</span>
              </div>
              <span className="font-semibold text-[#202B3C]">
                {entryValue}
                {unitLabel ? ` ${unitLabel}` : ''}
                {pourcentage ? ` (${pourcentage}%)` : ''}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Statistiques() {
  const { clients, dossiers, rendezVous, appels } = useStore();

  const [maintenant] = useState(() => new Date());
  const [periode, setPeriode] = useState<PeriodeFiltre>('tout');
  const [filtreTypeClient, setFiltreTypeClient] = useState<'tous' | Client['type']>('tous');
  const [filtreTypeDossier, setFiltreTypeDossier] = useState<'tous' | Dossier['type']>('tous');

  const dateReference = useMemo(() => {
    const allDates: Date[] = [];
    clients.forEach((c) => {
      const d = parseDateSafe(c.dateInscription);
      if (d) allDates.push(d);
    });
    rendezVous.forEach((r) => {
      const d = parseDateSafe(r.date);
      if (d) allDates.push(d);
    });
    if (allDates.length === 0) return maintenant;
    return allDates.reduce((max, curr) => (curr > max ? curr : max), allDates[0]);
  }, [clients, rendezVous, maintenant]);

  const clientsFiltres = useMemo(() => {
    return clients.filter((c) => {
      const matchPeriode = isInPeriode(c.dateInscription, periode, dateReference);
      const matchType = filtreTypeClient === 'tous' || c.type === filtreTypeClient;
      return matchPeriode && matchType;
    });
  }, [clients, periode, filtreTypeClient, dateReference]);

  const dossiersFiltres = useMemo(() => {
    const clientIdsValides = new Set(clientsFiltres.map((c) => c.id));
    return dossiers.filter((d) => {
      const matchPeriode = isInPeriode(d.dateOuverture, periode, dateReference);
      const matchTypeDossier = filtreTypeDossier === 'tous' || d.type === filtreTypeDossier;
      const matchClientType =
        filtreTypeClient === 'tous' || clientIdsValides.has(d.clientId);
      return matchPeriode && matchTypeDossier && matchClientType;
    });
  }, [dossiers, clientsFiltres, periode, filtreTypeDossier, filtreTypeClient, dateReference]);

  const rendezVousFiltres = useMemo(() => {
    return rendezVous.filter((rv) => isInPeriode(rv.date, periode, dateReference));
  }, [rendezVous, periode, dateReference]);

  const appelsFiltres = useMemo(() => {
    return appels.filter((a) => isInPeriode(a.date, periode, dateReference));
  }, [appels, periode, dateReference]);

  // 1. Line chart: Nouveaux clients par mois
  const nouveauxClientsParMois = useMemo<MonthlyClientsDatum[]>(() => {
    const countsByMonth = new Map<string, number>();

    clientsFiltres.forEach((client) => {
      const d = parseDateSafe(client.dateInscription);
      if (!d) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      countsByMonth.set(key, (countsByMonth.get(key) ?? 0) + 1);
    });

    const sortedKeys = Array.from(countsByMonth.keys()).sort();
    return sortedKeys.reduce<MonthlyClientsDatum[]>((result, key) => {
      const count = countsByMonth.get(key) ?? 0;
      const previousCumul = result.length > 0 ? result[result.length - 1].cumul : 0;
      result.push({
        moisKey: key,
        mois: formatMoisLabel(key),
        nouveauxClients: count,
        cumul: previousCumul + count,
      });
      return result;
    }, []);
  }, [clientsFiltres]);

  // 2. Pie chart: Répartition des types de clients
  const repartitionTypesClients = useMemo<Array<ChartDatum & { pourcentage: string }>>(() => {
    const types: Client['type'][] = ['particulier', 'entreprise', 'association', 'administration'];
    const total = clientsFiltres.length || 1;
    return types
      .map((type) => {
        const value = clientsFiltres.filter((c) => c.type === type).length;
        return {
          name: CLIENT_TYPE_LABELS[type],
          value,
          color: CLIENT_TYPE_COLORS[type],
          pourcentage: ((value / total) * 100).toFixed(1),
        };
      })
      .filter((item) => item.value > 0);
  }, [clientsFiltres]);

  // 3. Bar chart: Dossiers par type
  const dossiersParType = useMemo<ChartDatum[]>(() => {
    const types: Dossier['type'][] = [
      'immobilier',
      'commercial',
      'administratif',
      'familial',
      'civil',
      'travail',
      'penal',
    ];
    return types.map((type, idx) => ({
      name: DOSSIER_TYPE_LABELS[type],
      value: dossiersFiltres.filter((d) => d.type === type).length,
      color: idx % 2 === 0 ? COLORS.navy : COLORS.gold,
    }));
  }, [dossiersFiltres]);

  // 4. Pie chart: Distribution des statuts de dossiers
  const repartitionStatutsDossiers = useMemo<Array<ChartDatum & { pourcentage: string }>>(() => {
    const statuts: Dossier['statut'][] = ['en_cours', 'en_attente', 'urgent', 'cloture'];
    const total = dossiersFiltres.length || 1;
    return statuts
      .map((statut) => {
        const value = dossiersFiltres.filter((d) => d.statut === statut).length;
        return {
          name: DOSSIER_STATUT_LABELS[statut],
          value,
          color: DOSSIER_STATUT_COLORS[statut],
          pourcentage: ((value / total) * 100).toFixed(1),
        };
      })
      .filter((item) => item.value > 0);
  }, [dossiersFiltres]);

  // 5. Bar chart: Appels par statut
  const appelsParStatut = useMemo<ChartDatum[]>(() => {
    const statuts: Appel['statut'][] = ['nouveau', 'a_rappeler', 'en_attente', 'traite'];
    return statuts.map((statut) => ({
      name: APPEL_STATUT_LABELS[statut],
      value: appelsFiltres.filter((a) => a.statut === statut).length,
      color: APPEL_STATUT_COLORS[statut],
    }));
  }, [appelsFiltres]);

  // 6. Bar chart: Rendez-vous par mois
  const rendezVousParMois = useMemo<MonthlyRdvDatum[]>(() => {
    const grouped = new Map<
      string,
      { confirmesOuTermines: number; planifies: number; annules: number; total: number }
    >();

    rendezVousFiltres.forEach((rv: RendezVous) => {
      const d = parseDateSafe(rv.date);
      if (!d) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const current = grouped.get(key) ?? {
        confirmesOuTermines: 0,
        planifies: 0,
        annules: 0,
        total: 0,
      };
      if (rv.statut === 'confirme' || rv.statut === 'termine') {
        current.confirmesOuTermines += 1;
      } else if (rv.statut === 'planifie') {
        current.planifies += 1;
      } else if (rv.statut === 'annule') {
        current.annules += 1;
      }
      current.total += 1;
      grouped.set(key, current);
    });

    return Array.from(grouped.keys())
      .sort()
      .map((key) => {
        const stats = grouped.get(key)!;
        return {
          moisKey: key,
          mois: formatMoisLabel(key),
          ...stats,
        };
      });
  }, [rendezVousFiltres]);

  // KPI computations
  const kpis = useMemo(() => {
    const clientsActifs = clientsFiltres.filter((c) => c.statut === 'actif').length;
    const dossiersActifs = dossiersFiltres.filter(
      (d) => d.statut === 'en_cours' || d.statut === 'urgent'
    ).length;
    const dossiersUrgents = dossiersFiltres.filter((d) => d.statut === 'urgent').length;
    const rdvConfirmes = rendezVousFiltres.filter(
      (r) => r.statut === 'confirme' || r.statut === 'termine'
    ).length;
    const tauxConfirmationRdv =
      rendezVousFiltres.length > 0
        ? Math.round((rdvConfirmes / rendezVousFiltres.length) * 100)
        : 0;
    const appelsTraites = appelsFiltres.filter((a) => a.statut === 'traite').length;
    const appelsARappeler = appelsFiltres.filter(
      (a) => a.statut === 'a_rappeler' || a.statut === 'nouveau'
    ).length;
    const tauxTraitementAppels =
      appelsFiltres.length > 0
        ? Math.round((appelsTraites / appelsFiltres.length) * 100)
        : 0;

    return {
      totalClients: clientsFiltres.length,
      clientsActifs,
      totalDossiers: dossiersFiltres.length,
      dossiersActifs,
      dossiersUrgents,
      totalRdv: rendezVousFiltres.length,
      rdvConfirmes,
      tauxConfirmationRdv,
      totalAppels: appelsFiltres.length,
      appelsTraites,
      appelsARappeler,
      tauxTraitementAppels,
    };
  }, [clientsFiltres, dossiersFiltres, rendezVousFiltres, appelsFiltres]);

  const hasActiveFilters =
    periode !== 'tout' || filtreTypeClient !== 'tous' || filtreTypeDossier !== 'tous';

  const resetFilters = () => {
    setPeriode('tout');
    setFiltreTypeClient('tous');
    setFiltreTypeDossier('tous');
  };

  return (
    <div className="space-y-6 bg-[#F6F7F9] text-[#202B3C]">
      {/* En-tête de la page */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#101B2B] text-[#B99A62] shadow-sm">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#101B2B]">
                Statistiques &amp; Analyses
              </h1>
              <p className="text-sm text-[#7B8493]">
                Indicateurs d&apos;activité du Cabinet Maître Fatma Arfaoui — Tunis
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#7B8493]">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7EAF0] bg-white px-3 py-1.5 font-medium text-[#202B3C]">
            <Clock className="h-3.5 w-3.5 text-[#B99A62]" />
            Mise à jour : {formatDateFR(maintenant)} à {formatTime24h(maintenant)}
          </span>
          <span className="badge badge-neutral">Devise : TND</span>
        </div>
      </div>

      {/* Barre de filtres */}
      <div className="card">
        <div className="card-body flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
              <Filter className="h-3.5 w-3.5 text-[#B99A62]" />
              Période :
            </span>
            {(
              [
                { id: 'tout', label: 'Toutes les périodes' },
                { id: '6_mois', label: '6 derniers mois' },
                { id: '12_mois', label: '12 derniers mois' },
                { id: '2026', label: 'Année 2026' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriode(opt.id)}
                className={
                  periode === opt.id
                    ? 'btn-primary !py-1.5 !px-3 !text-xs'
                    : 'btn-secondary !py-1.5 !px-3 !text-xs'
                }
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filtrer par type de client"
              value={filtreTypeClient}
              onChange={(e) => setFiltreTypeClient(e.target.value as 'tous' | Client['type'])}
              className="input-field !w-auto !py-1.5 !text-xs"
            >
              <option value="tous">Tous les types de clients</option>
              <option value="particulier">Particuliers</option>
              <option value="entreprise">Entreprises</option>
              <option value="association">Associations</option>
              <option value="administration">Administrations</option>
            </select>

            <select
              aria-label="Filtrer par type de dossier"
              value={filtreTypeDossier}
              onChange={(e) => setFiltreTypeDossier(e.target.value as 'tous' | Dossier['type'])}
              className="input-field !w-auto !py-1.5 !text-xs"
            >
              <option value="tous">Tous les domaines juridiques</option>
              <option value="civil">Civil</option>
              <option value="penal">Pénal</option>
              <option value="commercial">Commercial</option>
              <option value="familial">Familial</option>
              <option value="immobilier">Immobilier</option>
              <option value="administratif">Administratif</option>
              <option value="travail">Travail</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="btn-secondary !py-1.5 !px-3 !text-xs text-[#7B8493]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Réinitialiser
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Cartes KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="stat-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">
                Portefeuille Clients
              </p>
              <p className="mt-2 text-2xl font-bold text-[#101B2B]">{kpis.totalClients}</p>
              <p className="mt-1 text-xs text-[#7B8493]">
                <span className="font-semibold text-[#B99A62]">{kpis.clientsActifs}</span> actifs sur la période
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#101B2B]/5 text-[#101B2B]">
              <Users className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">
                Dossiers Juridiques
              </p>
              <p className="mt-2 text-2xl font-bold text-[#101B2B]">{kpis.totalDossiers}</p>
              <div className="mt-1 flex items-center gap-2 text-xs">
                <span className="text-[#7B8493]">
                  <span className="font-semibold text-[#101B2B]">{kpis.dossiersActifs}</span> ouverts
                </span>
                {kpis.dossiersUrgents > 0 && (
                  <span className="badge badge-danger">{kpis.dossiersUrgents} urgent(s)</span>
                )}
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#B99A62]/15 text-[#B99A62]">
              <FolderKanban className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">
                Rendez-vous
              </p>
              <p className="mt-2 text-2xl font-bold text-[#101B2B]">{kpis.totalRdv}</p>
              <p className="mt-1 text-xs text-[#7B8493]">
                Taux de confirmation :{' '}
                <span className="font-semibold text-[#101B2B]">{kpis.tauxConfirmationRdv}%</span>
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#64748B]/10 text-[#64748B]">
              <Calendar className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#7B8493]">
                Suivi des Appels
              </p>
              <p className="mt-2 text-2xl font-bold text-[#101B2B]">{kpis.totalAppels}</p>
              <p className="mt-1 text-xs text-[#7B8493]">
                <span className="font-semibold text-[#B99A62]">{kpis.tauxTraitementAppels}%</span> traités
                {kpis.appelsARappeler > 0 ? ` · ${kpis.appelsARappeler} à suivre` : ''}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#101B2B]/5 text-[#B99A62]">
              <PhoneCall className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Grille 2 colonnes des graphiques */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Graphique linéaire : Nouveaux clients par mois */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-base font-semibold text-[#101B2B]">
                Nouveaux clients par mois
              </h2>
            </div>
            <span className="badge badge-info">{clientsFiltres.length} clients</span>
          </div>
          <div className="card-body">
            {nouveauxClientsParMois.length === 0 ? (
              <div className="flex h-72 items-center justify-center text-sm text-[#7B8493]">
                Aucune donnée client disponible pour la période sélectionnée.
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={nouveauxClientsParMois}
                    margin={{ top: 10, right: 20, left: -10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7EAF0" vertical={false} />
                    <XAxis
                      dataKey="mois"
                      tick={{ fill: '#7B8493', fontSize: 12 }}
                      axisLine={{ stroke: '#E7EAF0' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#7B8493', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip unitLabel="client(s)" />} />
                    <Legend
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                      iconType="circle"
                    />
                    <Line
                      type="monotone"
                      dataKey="nouveauxClients"
                      name="Nouveaux clients"
                      stroke={COLORS.gold}
                      strokeWidth={3}
                      dot={{ r: 4, fill: COLORS.gold, stroke: '#FFFFFF', strokeWidth: 2 }}
                      activeDot={{ r: 6, fill: COLORS.navy, stroke: COLORS.gold, strokeWidth: 2 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="cumul"
                      name="Cumul clients"
                      stroke={COLORS.navy}
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={{ r: 3, fill: COLORS.navy }}
                      activeDot={{ r: 5, fill: COLORS.navy }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* 2. Graphique circulaire : Types de clients */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <PieChartIcon className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-base font-semibold text-[#101B2B]">
                Répartition des types de clients
              </h2>
            </div>
            <span className="badge badge-neutral">
              {repartitionTypesClients.length} catégorie(s)
            </span>
          </div>
          <div className="card-body">
            {repartitionTypesClients.length === 0 ? (
              <div className="flex h-72 items-center justify-center text-sm text-[#7B8493]">
                Aucun client ne correspond aux filtres actifs.
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={repartitionTypesClients}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="46%"
                      innerRadius={56}
                      outerRadius={92}
                      paddingAngle={3}
                    >
                      {repartitionTypesClients.map((entry, index) => (
                        <Cell
                          key={`client-type-${entry.name}-${index}`}
                          fill={entry.color || COLORS.gold}
                          stroke="#FFFFFF"
                          strokeWidth={2}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip unitLabel="client(s)" />} />
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      iconType="circle"
                      wrapperStyle={{ fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* 3. Graphique en barres : Dossiers par type */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <FolderKanban className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-base font-semibold text-[#101B2B]">
                Dossiers par domaine juridique
              </h2>
            </div>
            <span className="badge badge-info">{dossiersFiltres.length} dossiers</span>
          </div>
          <div className="card-body">
            {dossiersFiltres.length === 0 ? (
              <div className="flex h-72 items-center justify-center text-sm text-[#7B8493]">
                Aucun dossier trouvé pour les filtres sélectionnés.
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dossiersParType}
                    margin={{ top: 10, right: 16, left: -10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7EAF0" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#7B8493', fontSize: 11 }}
                      axisLine={{ stroke: '#E7EAF0' }}
                      tickLine={false}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={48}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#7B8493', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip unitLabel="dossier(s)" />} />
                    <Legend
                      wrapperStyle={{ fontSize: '12px', paddingTop: '4px' }}
                      iconType="circle"
                    />
                    <Bar
                      dataKey="value"
                      name="Nombre de dossiers"
                      fill={COLORS.navy}
                      radius={[6, 6, 0, 0]}
                      maxBarSize={44}
                    >
                      {dossiersParType.map((entry, index) => (
                        <Cell
                          key={`dossier-type-${entry.name}-${index}`}
                          fill={entry.color || COLORS.navy}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* 4. Graphique circulaire : Distribution des statuts de dossiers */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-base font-semibold text-[#101B2B]">
                Distribution des statuts de dossiers
              </h2>
            </div>
            <span className="badge badge-warning">{kpis.dossiersActifs} en activité</span>
          </div>
          <div className="card-body">
            {repartitionStatutsDossiers.length === 0 ? (
              <div className="flex h-72 items-center justify-center text-sm text-[#7B8493]">
                Aucun dossier disponible pour cette sélection.
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={repartitionStatutsDossiers}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="46%"
                      innerRadius={56}
                      outerRadius={92}
                      paddingAngle={3}
                    >
                      {repartitionStatutsDossiers.map((entry, index) => (
                        <Cell
                          key={`dossier-statut-${entry.name}-${index}`}
                          fill={entry.color || COLORS.slate}
                          stroke="#FFFFFF"
                          strokeWidth={2}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip unitLabel="dossier(s)" />} />
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      iconType="circle"
                      wrapperStyle={{ fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* 5. Graphique en barres : Appels par statut */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <PhoneCall className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-base font-semibold text-[#101B2B]">
                Appels téléphoniques par statut
              </h2>
            </div>
            <span className="badge badge-neutral">{appelsFiltres.length} appels</span>
          </div>
          <div className="card-body">
            {appelsFiltres.length === 0 ? (
              <div className="flex h-72 items-center justify-center text-sm text-[#7B8493]">
                Aucun appel enregistré sur la période sélectionnée.
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={appelsParStatut}
                    margin={{ top: 10, right: 20, left: -10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7EAF0" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#7B8493', fontSize: 12 }}
                      axisLine={{ stroke: '#E7EAF0' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#7B8493', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip unitLabel="appel(s)" />} />
                    <Legend
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                      iconType="circle"
                    />
                    <Bar
                      dataKey="value"
                      name="Volume d'appels"
                      fill={COLORS.gold}
                      radius={[6, 6, 0, 0]}
                      maxBarSize={52}
                    >
                      {appelsParStatut.map((entry, index) => (
                        <Cell
                          key={`appel-statut-${entry.name}-${index}`}
                          fill={entry.color || COLORS.gold}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* 6. Graphique en barres : Rendez-vous par mois */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-base font-semibold text-[#101B2B]">
                Rendez-vous par mois
              </h2>
            </div>
            <span className="badge badge-success">{rendezVousFiltres.length} planifiés / tenus</span>
          </div>
          <div className="card-body">
            {rendezVousParMois.length === 0 ? (
              <div className="flex h-72 items-center justify-center text-sm text-[#7B8493]">
                Aucun rendez-vous programmé sur cette période.
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={rendezVousParMois}
                    margin={{ top: 10, right: 20, left: -10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7EAF0" vertical={false} />
                    <XAxis
                      dataKey="mois"
                      tick={{ fill: '#7B8493', fontSize: 12 }}
                      axisLine={{ stroke: '#E7EAF0' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#7B8493', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip unitLabel="RDV" />} />
                    <Legend
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                      iconType="circle"
                    />
                    <Bar
                      dataKey="confirmesOuTermines"
                      name="Confirmés / Terminés"
                      stackId="rdv"
                      fill={COLORS.navy}
                      radius={[0, 0, 0, 0]}
                      maxBarSize={48}
                    />
                    <Bar
                      dataKey="planifies"
                      name="Planifiés"
                      stackId="rdv"
                      fill={COLORS.gold}
                      radius={[6, 6, 0, 0]}
                      maxBarSize={48}
                    />
                    <Bar
                      dataKey="annules"
                      name="Annulés"
                      stackId="rdv"
                      fill={COLORS.slate}
                      radius={[6, 6, 0, 0]}
                      maxBarSize={48}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tableau récapitulatif des indicateurs */}
      <div className="card overflow-hidden">
        <div className="card-header">
          <h2 className="text-base font-semibold text-[#101B2B]">
            Synthèse détaillée des domaines juridiques
          </h2>
          <span className="text-xs text-[#7B8493]">
            Répartition actuelle des dossiers ouverts et clôturés
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Domaine juridique</th>
                <th>Total dossiers</th>
                <th>En cours</th>
                <th>Urgents</th>
                <th>En attente</th>
                <th>Clôturés</th>
                <th>Part du portefeuille</th>
              </tr>
            </thead>
            <tbody>
              {(Object.keys(DOSSIER_TYPE_LABELS) as Dossier['type'][]).map((type) => {
                const subset = dossiersFiltres.filter((d) => d.type === type);
                const total = subset.length;
                const enCours = subset.filter((d) => d.statut === 'en_cours').length;
                const urgents = subset.filter((d) => d.statut === 'urgent').length;
                const enAttente = subset.filter((d) => d.statut === 'en_attente').length;
                const clotures = subset.filter((d) => d.statut === 'cloture').length;
                const part =
                  dossiersFiltres.length > 0
                    ? ((total / dossiersFiltres.length) * 100).toFixed(1)
                    : '0.0';

                return (
                  <tr key={type}>
                    <td className="font-medium text-[#101B2B]">{DOSSIER_TYPE_LABELS[type]}</td>
                    <td className="font-semibold">{total}</td>
                    <td>
                      <span className="badge badge-info">{enCours}</span>
                    </td>
                    <td>
                      {urgents > 0 ? (
                        <span className="badge badge-danger">{urgents}</span>
                      ) : (
                        <span className="text-[#7B8493]">0</span>
                      )}
                    </td>
                    <td>
                      <span className="badge badge-warning">{enAttente}</span>
                    </td>
                    <td>
                      <span className="badge badge-success">{clotures}</span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-[#E7EAF0]">
                          <div
                            className="h-full rounded-full bg-[#B99A62]"
                            style={{ width: `${Math.min(100, Number(part))}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-[#7B8493]">{part}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
