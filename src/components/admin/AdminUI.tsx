import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#101B2B]">{title}</h1>
        <p className="mt-1 text-sm text-[#7B8493]">{subtitle}</p>
      </div>
      {actions}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, hint, tone = 'gold' }: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  tone?: 'gold' | 'navy' | 'green' | 'red';
}) {
  const tones = {
    gold: 'bg-[#B99A62]/12 text-[#B99A62]',
    navy: 'bg-[#101B2B]/8 text-[#101B2B]',
    green: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600'
  };
  return (
    <div className="stat-card flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-[#7B8493]">{label}</p>
        <p className="mt-2 text-2xl font-semibold text-[#101B2B]">{value}</p>
        {hint && <p className="mt-1 text-[11px] text-[#7B8493]">{hint}</p>}
      </div>
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const normalized = status.toLowerCase().replace(/\s+/g, '-');
  const classes: Record<string, string> = {
    active: 'badge-success',
    pending: 'badge-warning',
    suspended: 'badge-danger',
    archived: 'badge-neutral',
    accepted: 'badge-success',
    revoked: 'badge-danger',
    expired: 'badge-neutral',
    'pending-setup': 'badge-warning',
    'super-admin': 'badge-info',
    'workspace-owner': 'badge-info'
  };
  return <span className={`badge ${classes[normalized] || 'badge-neutral'}`}>{status}</span>;
}

export function SectionCard({ title, description, children, actions }: {
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[#E7EAF0] bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7EAF0] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#101B2B]">{title}</h2>
          {description && <p className="mt-1 text-xs text-[#7B8493]">{description}</p>}
        </div>
        {actions}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-dashed border-[#E7EAF0] bg-[#F9FAFB] px-4 py-8 text-center text-sm text-[#7B8493]">
      {message}
    </div>
  );
}

export function Toggle({ checked, onChange, label, description }: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex items-start justify-between gap-4 rounded-lg border border-[#E7EAF0] bg-white px-4 py-3">
      <span>
        <span className="block text-sm font-medium text-[#202B3C]">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-[#7B8493]">{description}</span>}
      </span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 h-4 w-4 accent-[#B99A62]" />
    </label>
  );
}
