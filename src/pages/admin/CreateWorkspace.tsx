import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, Check, CheckCircle2, Palette, Settings2, Users } from 'lucide-react';
import { api } from '../../lib/api';
import { readAsDataUrl } from '../../lib/format';
import { PageHeader, Toggle } from '../../components/admin/AdminUI';
import type { WorkspacePayload, WorkspaceStatus } from '../../types/platform';

const moduleOptions = [
  { id: 'dashboard', label: 'Tableau de bord', icon: '📊' },
  { id: 'clients', label: 'Clients', icon: '👥' },
  { id: 'dossiers', label: 'Dossiers', icon: '📁' },
  { id: 'calendrier', label: 'Calendrier', icon: '📅' },
  { id: 'appels', label: 'Appels', icon: '📞' },
  { id: 'taches', label: 'Tâches', icon: '✅' },
  { id: 'documents', label: 'Documents', icon: '📄' },
  { id: 'statistiques', label: 'Statistiques', icon: '📈' },
  { id: 'assistant', label: 'Assistant IA', icon: '🤖' },
  { id: 'parametres', label: 'Paramètres', icon: '⚙️' }
];

const initialPayload: WorkspacePayload = {
  name: '',
  slug: '',
  industry: '',
  description: '',
  email: '',
  adminEmail: '',
  adminName: '',
  phone: '',
  website: '',
  address: '',
  city: '',
  country: '',
  status: 'Pending',
  logo: null,
  favicon: null,
  primaryColor: '#101B2B',
  secondaryColor: '#B99A62',
  accentColor: '#64748B',
  displayName: '',
  welcomeMessage: '',
  language: 'fr',
  timezone: 'Africa/Tunis',
  currency: 'TND',
  dateFormat: 'DD/MM/YYYY',
  modules: moduleOptions.map((item) => item.id),
  settings: { notifications: true, auditTrail: true, twoFactor: false }
};

const steps = [
  { label: 'Informations', icon: Building2 },
  { label: 'Administrateur', icon: Users },
  { label: 'Identité', icon: Palette },
  { label: 'Modules', icon: Settings2 },
  { label: 'Récapitulatif', icon: Check }
];

function slugify(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}

export default function CreateWorkspacePage() {
  const [step, setStep] = useState(0);
  const [payload, setPayload] = useState<WorkspacePayload>(initialPayload);
  const [slugCheck, setSlugCheck] = useState<{ slug: string; available: boolean } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ tenantId: string; slug: string; inviteLink: string } | null>(null);

  const update = <K extends keyof WorkspacePayload>(key: K, value: WorkspacePayload[K]) => {
    setPayload((current) => ({ ...current, [key]: value }));
  };

  const slugAvailable = payload.slug && slugCheck?.slug === payload.slug ? slugCheck.available : null;

  useEffect(() => {
    if (!payload.slug) return undefined;
    const timer = window.setTimeout(() => {
      api.get<{ available: boolean }>(`/api/admin/slug-check?q=${encodeURIComponent(payload.slug)}`)
        .then((response) => setSlugCheck({ slug: payload.slug, available: response.available }))
        .catch(() => setSlugCheck({ slug: payload.slug, available: false }));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [payload.slug]);

  const canContinue = () => {
    if (step === 0) return Boolean(payload.name && payload.slug && payload.industry && slugAvailable !== false);
    if (step === 1) return Boolean(payload.adminName && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.adminEmail));
    return true;
  };

  const upload = async (key: 'logo' | 'favicon', file: File | undefined) => {
    if (!file) return;
    const data = await readAsDataUrl(file);
    update(key, data);
  };

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const response = await api.post<{ tenant: { id: string; slug: string }; invitation?: { token?: string } }>('/api/admin/workspaces', payload);
      const token = response.invitation?.token || '';
      setCreated({ tenantId: response.tenant.id, slug: response.tenant.slug, inviteLink: token ? `${window.location.origin}/invitation/${token}` : '' });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erreur inconnue.');
    } finally {
      setBusy(false);
    }
  };

  if (created) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-2xl border border-[#E7EAF0] bg-white p-10 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-6 text-2xl font-semibold text-[#101B2B]">Votre nouvel espace client a été créé avec succès.</h1>
          <p className="mt-3 text-sm text-[#7B8493]">
            L’espace <strong>/{created.slug}</strong> est prêt. Transmettez le lien ci-dessous à l’administrateur désigné pour activer son accès.
          </p>
          {created.inviteLink && (
            <div className="mt-6 rounded-lg border border-[#E7EAF0] bg-[#F9FAFB] p-3 text-left">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B8493]">Lien d’invitation</p>
              <code className="mt-1 block break-all text-xs text-[#101B2B]">{created.inviteLink}</code>
            </div>
          )}
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/admin/workspaces" className="btn-secondary">Voir les workspaces</Link>
            <Link to={`/admin/customization?tenant=${created.tenantId}`} className="btn-primary">Personnaliser l’espace</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Create Workspace" subtitle="Configurez un nouvel espace client en cinq étapes." />

      <div className="mb-6 flex flex-wrap gap-2">
        {steps.map((item, index) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => index < step && setStep(index)}
              className={`flex flex-1 items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                index === step ? 'border-[#B99A62] bg-[#B99A62]/10 text-[#B99A62]' : index < step ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-[#E7EAF0] bg-white text-[#7B8493]'
              }`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/70">
                {index < step ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-[#E7EAF0] bg-white p-6 shadow-sm">
        {step === 0 && (
          <div className="space-y-5">
            <h2 className="text-base font-semibold text-[#101B2B]">1. Informations de l’espace</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Nom de l’espace *</span><input className="input-field" value={payload.name} onChange={(event) => { const name = event.target.value; setPayload((current) => ({ ...current, name, slug: slugify(name), displayName: current.displayName || name })); }} placeholder="Cabinet Dupont" /></label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold">Identifiant *</span>
                <input className="input-field" value={payload.slug} onChange={(event) => update('slug', slugify(event.target.value))} placeholder="cabinet-dupont" />
                {slugAvailable === false && <span className="mt-1 block text-[11px] text-red-600">Cet identifiant est déjà utilisé.</span>}
                {slugAvailable === true && <span className="mt-1 block text-[11px] text-emerald-600">Identifiant disponible.</span>}
              </label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Secteur d’activité *</span><input className="input-field" value={payload.industry} onChange={(event) => update('industry', event.target.value)} placeholder="Legal, Santé, Immobilier…" /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Statut initial</span><select className="input-field" value={payload.status} onChange={(event) => update('status', event.target.value as WorkspaceStatus)}><option>Pending</option><option>Active</option><option>Suspended</option><option>Archived</option></select></label>
            </div>
            <label className="block"><span className="mb-1.5 block text-xs font-semibold">Description</span><textarea className="input-field min-h-[90px]" value={payload.description} onChange={(event) => update('description', event.target.value)} placeholder="Présentez brièvement cet espace." /></label>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-base font-semibold text-[#101B2B]">2. Administrateur de l’espace</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Nom complet *</span><input className="input-field" value={payload.adminName} onChange={(event) => update('adminName', event.target.value)} /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">E-mail *</span><input className="input-field" type="email" value={payload.adminEmail} onChange={(event) => update('adminEmail', event.target.value)} /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">E-mail de contact</span><input className="input-field" type="email" value={payload.email} onChange={(event) => update('email', event.target.value)} /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Téléphone</span><input className="input-field" value={payload.phone} onChange={(event) => update('phone', event.target.value)} /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Site web</span><input className="input-field" value={payload.website} onChange={(event) => update('website', event.target.value)} /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Pays</span><input className="input-field" value={payload.country} onChange={(event) => update('country', event.target.value)} /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Ville</span><input className="input-field" value={payload.city} onChange={(event) => update('city', event.target.value)} /></label>
              <label className="block md:col-span-2"><span className="mb-1.5 block text-xs font-semibold">Adresse</span><input className="input-field" value={payload.address} onChange={(event) => update('address', event.target.value)} /></label>
            </div>
            <p className="rounded-lg bg-[#F9FAFB] p-3 text-xs text-[#7B8493]">
              Un lien d’invitation sera généré. Le mot de passe sera choisi directement par l’administrateur, sans être stocké en clair.
            </p>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-[#101B2B]">3. Identité visuelle</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Nom affiché</span><input className="input-field" value={payload.displayName} onChange={(event) => update('displayName', event.target.value)} /></label>
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Message d’accueil</span><input className="input-field" value={payload.welcomeMessage} onChange={(event) => update('welcomeMessage', event.target.value)} /></label>
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Couleur primaire</span><input className="input-field h-11" type="color" value={payload.primaryColor} onChange={(event) => update('primaryColor', event.target.value)} /></label>
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Couleur secondaire</span><input className="input-field h-11" type="color" value={payload.secondaryColor} onChange={(event) => update('secondaryColor', event.target.value)} /></label>
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Couleur d’accent</span><input className="input-field h-11" type="color" value={payload.accentColor} onChange={(event) => update('accentColor', event.target.value)} /></label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block"><span className="mb-1.5 block text-xs font-semibold">Logo</span><input className="input-field text-xs" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => upload('logo', event.target.files?.[0])} /></label>
                  <label className="block"><span className="mb-1.5 block text-xs font-semibold">Favicon</span><input className="input-field text-xs" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => upload('favicon', event.target.files?.[0])} /></label>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-[#E7EAF0] bg-[#F9FAFB] p-4" style={{ borderTop: `4px solid ${payload.secondaryColor}` }}>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B8493]">Aperçu</p>
              <div className="mt-4 rounded-lg p-4 text-white" style={{ backgroundColor: payload.primaryColor }}>
                {payload.logo ? <img src={payload.logo} alt="Logo" className="mb-3 h-10 w-10 object-contain" /> : <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 font-bold" style={{ color: payload.secondaryColor }}>F.</div>}
                <div className="text-sm font-semibold">{payload.displayName || payload.name || 'Votre espace'}</div>
                <div className="mt-1 text-[11px] text-white/60">{payload.welcomeMessage || 'Bienvenue dans votre espace professionnel.'}</div>
              </div>
              <div className="mt-4 h-2 rounded-full" style={{ backgroundColor: payload.accentColor }} />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-base font-semibold text-[#101B2B]">4. Modules et préférences</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {moduleOptions.map((module) => {
                const enabled = payload.modules.includes(module.id);
                return (
                  <button
                    key={module.id}
                    type="button"
                    onClick={() => update('modules', enabled ? payload.modules.filter((item) => item !== module.id) : [...payload.modules, module.id])}
                    className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left text-sm transition-colors ${enabled ? 'border-[#B99A62] bg-[#B99A62]/8 text-[#101B2B]' : 'border-[#E7EAF0] text-[#7B8493]'}`}
                  >
                    <span className="flex items-center gap-2"><span>{module.icon}</span>{module.label}</span>
                    {enabled && <Check className="h-4 w-4 text-[#B99A62]" />}
                  </button>
                );
              })}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Langue</span><select className="input-field" value={payload.language} onChange={(event) => update('language', event.target.value)}><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option></select></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Fuseau horaire</span><input className="input-field" value={payload.timezone} onChange={(event) => update('timezone', event.target.value)} /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Devise</span><input className="input-field" value={payload.currency} onChange={(event) => update('currency', event.target.value)} /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Format de date</span><input className="input-field" value={payload.dateFormat} onChange={(event) => update('dateFormat', event.target.value)} /></label>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <Toggle label="Notifications" checked={Boolean(payload.settings.notifications)} onChange={(value) => update('settings', { ...payload.settings, notifications: value })} />
              <Toggle label="Journal d’audit" checked={Boolean(payload.settings.auditTrail)} onChange={(value) => update('settings', { ...payload.settings, auditTrail: value })} />
              <Toggle label="Double authentification" checked={Boolean(payload.settings.twoFactor)} onChange={(value) => update('settings', { ...payload.settings, twoFactor: value })} />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <h2 className="text-base font-semibold text-[#101B2B]">5. Récapitulatif</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-[#E7EAF0] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B8493]">Espace</p>
                <p className="mt-2 text-sm font-semibold">{payload.displayName || payload.name}</p>
                <p className="mt-1 text-xs text-[#64748B]">/{payload.slug} · {payload.industry}</p>
                <p className="mt-1 text-xs text-[#64748B]">{payload.email || 'Aucun e-mail de contact'}</p>
              </div>
              <div className="rounded-lg border border-[#E7EAF0] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B8493]">Administrateur</p>
                <p className="mt-2 text-sm font-semibold">{payload.adminName}</p>
                <p className="mt-1 text-xs text-[#64748B]">{payload.adminEmail}</p>
                <p className="mt-1 text-xs text-[#64748B]">Rôle : WORKSPACE OWNER</p>
              </div>
            </div>
            <div className="rounded-lg border border-[#E7EAF0] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B8493]">Modules actifs ({payload.modules.length})</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {payload.modules.map((id) => <span key={id} className="badge badge-neutral">{moduleOptions.find((item) => item.id === id)?.label || id}</span>)}
              </div>
            </div>
            <p className="rounded-lg bg-[#F9FAFB] p-3 text-xs text-[#7B8493]">
              La création génère un lien d’invitation à usage unique pour l’administrateur. Aucun mot de passe n’est défini à votre place.
            </p>
          </div>
        )}

        {error && <div className="mt-5 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

        <div className="mt-7 flex items-center justify-between border-t border-[#E7EAF0] pt-5">
          <button type="button" onClick={() => setStep((value) => Math.max(0, value - 1))} disabled={step === 0} className="btn-secondary disabled:opacity-40"><ArrowLeft className="h-4 w-4" /> Précédent</button>
          {step < 4 ? (
            <button type="button" onClick={() => setStep((value) => value + 1)} disabled={!canContinue()} className="btn-primary disabled:opacity-40">Suivant <ArrowRight className="h-4 w-4" /></button>
          ) : (
            <button type="button" onClick={submit} disabled={busy} className="btn-primary disabled:opacity-60">{busy ? 'Création…' : 'Créer le workspace'}</button>
          )}
        </div>
      </div>
    </div>
  );
}
