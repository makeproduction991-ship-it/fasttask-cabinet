import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeader, StatCard } from '../../components/admin/AdminUI';
import { Activity, Building2, TrendingUp, Users } from 'lucide-react';
import { api } from '../../lib/api';

interface Stats {
  byStatus: Array<{ status: string; value: number }>;
  byRole: Array<{ role: string; value: number }>;
  byDay: Array<{ day: string; value: number }>;
}

export default function GlobalStatisticsPage() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api.get<Stats>('/api/admin/stats').then(setStats);
  }, []);

  if (!stats) return <div className="py-12 text-center text-sm text-[#7B8493]">Chargement des statistiques…</div>;

  return (
    <div>
      <PageHeader title="Global Statistics" subtitle="Indicateurs agrégés de l’activité et de l’adoption de la plateforme." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Workspaces" value={stats.byStatus.reduce((total, item) => total + item.value, 0)} icon={Building2} tone="navy" />
        <StatCard label="Utilisateurs" value={stats.byRole.reduce((total, item) => total + item.value, 0)} icon={Users} />
        <StatCard label="Jours actifs" value={stats.byDay.length} icon={Activity} tone="green" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[#E7EAF0] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-[#101B2B]">Workspaces par statut</h2>
          <div className="mt-5 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.byStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7EAF0" />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#7B8493' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#7B8493' }} />
                <Tooltip contentStyle={{ border: '1px solid #E7EAF0', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" fill="#B99A62" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-[#E7EAF0] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-[#101B2B]">Utilisateurs par rôle</h2>
          <div className="mt-5 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.byRole}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7EAF0" />
                <XAxis dataKey="role" tick={{ fontSize: 9, fill: '#7B8493' }} interval={0} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#7B8493' }} />
                <Tooltip contentStyle={{ border: '1px solid #E7EAF0', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" fill="#101B2B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-xl border border-[#E7EAF0] bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-[#101B2B]"><TrendingUp className="h-4 w-4 text-[#B99A62]" /> Activité des 14 derniers jours</h2>
        <div className="mt-5 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={[...stats.byDay].reverse()}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E7EAF0" />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#7B8493' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#7B8493' }} />
              <Tooltip contentStyle={{ border: '1px solid #E7EAF0', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="value" fill="#64748B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
