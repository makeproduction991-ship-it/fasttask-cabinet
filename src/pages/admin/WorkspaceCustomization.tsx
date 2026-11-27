import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Save } from 'lucide-react';
import { api } from '../../lib/api';
import { readAsDataUrl } from '../../lib/format';
import { PageHeader, Toggle } from '../../components/admin/AdminUI';
import type { Tenant } from '../../types/platform';

const moduleLabels: Record<string, string> = {
  dashboard: 'Tableau de bord', clients: 'Clients', dossiers: 'Dossiers', calendrier: 'Calendrier',
  appels: 'Appels', taches: 'Tâches', documents: 'Documents', statistiques: 'Statistiques',
  assistant: 'Assistant IA', parametres: 'Paramètres'
};

export default function WorkspaceCustomizationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const requestedTenant = searchParams.get('tenant');

  useEffect(() => {
    api.get<{ workspaces: Tenant[] }>('/api/admin/workspaces').then((response) => {
      setTenants(response.workspaces);
      const selected = response.workspaces.find((item) => item.id === requestedTenant) || response.workspaces[0] || null;
      setTenant(selected);
    }).catch((reason: Error) => setError(reason.message));
  }, [requestedTenant]);

  const selectTenant = (id: string) => {
    setSearchParams({ tenant: id });
    setTenant(tenants.find((item) => item.id === id) || null);
    setMessage('');
  };

  const update = <K extends keyof Tenant>(key: K, value: Tenant[K]) => {
    setTenant((current) => current ? { ...current, [key]: value } : current);
  };

  const upload = async (key: 'logo' | 'favicon', file: File | undefined) => {
    if (!file) return;
    update(key, await readAsDataUrl(file));
  };

  const save = async () => {
    if (!tenant) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const response = await api.patch<{ tenant: Tenant }>(`/api/admin/workspaces/${tenant.id}`, {
        displayName: tenant.displayName,
        welcomeMessage: tenant.welcomeMessage,
        primaryColor: tenant.primaryColor,
        secondaryColor: tenant.secondaryColor,
        accentColor: tenant.accentColor,
        logo: tenant.logo,
        favicon: tenant.favicon,
        modules: tenant.modules,
        settings: tenant.settings,
        email: tenant.email,
        phone: tenant.phone,
        website: tenant.website,
        address: tenant.address,
        city: tenant.city,
        country: tenant.country
      });
      setTenant(response.tenant);
      setMessage('Personnalisation enregistrée.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erreur inconnue.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader title="Workspace Customization" subtitle="Adaptez l’identité, les couleurs et les modules de chaque espace client." />

      {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <label className="text-xs font-semibold text-[#7B8493]">Espace à personnaliser</label>
        <select className="input-field max-w-sm" value={tenant?.id || ''} onChange={(event) => selectTenant(event.target.value)}>
          {tenants.map((item) => <option key={item.id} value={item.id}>{item.name} · /{item.slug}</option>)}
        </select>
      </div>

      {!tenant ? (
        <div className="rounded-xl border border-[#E7EAF0] bg-white p-8 text-center text-sm text-[#7B8493]">Aucun workspace disponible.</div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
          <div className="space-y-5">
            <section className="rounded-xl border border-[#E7EAF0] bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-[#101B2B]">Identité</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Nom affiché</span><input className="input-field" value={tenant.displayName} onChange={(event) => update('displayName', event.target.value)} /></label>
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Message d’accueil</span><input className="input-field" value={tenant.welcomeMessage} onChange={(event) => update('welcomeMessage', event.target.value)} /></label>
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">E-mail</span><input className="input-field" value={tenant.email} onChange={(event) => update('email', event.target.value)} /></label>
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Téléphone</span><input className="input-field" value={tenant.phone} onChange={(event) => update('phone', event.target.value)} /></label>
                <label className="block md:col-span-2"><span className="mb-1.5 block text-xs font-semibold">Adresse</span><input className="input-field" value={tenant.address} onChange={(event) => update('address', event.target.value)} /></label>
              </div>
            </section>

            <section className="rounded-xl border border-[#E7EAF0] bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-[#101B2B]">Charte graphique</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Primaire</span><input className="input-field h-11" type="color" value={tenant.primaryColor} onChange={(event) => update('primaryColor', event.target.value)} /></label>
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Secondaire</span><input className="input-field h-11" type="color" value={tenant.secondaryColor} onChange={(event) => update('secondaryColor', event.target.value)} /></label>
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Accent</span><input className="input-field h-11" type="color" value={tenant.accentColor} onChange={(event) => update('accentColor', event.target.value)} /></label>
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Logo</span><input className="input-field text-xs" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => upload('logo', event.target.files?.[0])} /></label>
                <label className="block"><span className="mb-1.5 block text-xs font-semibold">Favicon</span><input className="input-field text-xs" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => upload('favicon', event.target.files?.[0])} /></label>
              </div>
            </section>

            <section className="rounded-xl border border-[#E7EAF0] bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-[#101B2B]">Modules disponibles</h2>
              <p className="mt-1 text-xs text-[#7B8493]">Les modules désactivés disparaissent de la navigation de l’espace client.</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {Object.entries(moduleLabels).map(([id, label]) => {
                  const enabled = tenant.modules.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => update('modules', enabled ? tenant.modules.filter((item) => item !== id) : [...tenant.modules, id])}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-medium ${enabled ? 'border-[#B99A62] bg-[#B99A62]/8 text-[#101B2B]' : 'border-[#E7EAF0] text-[#7B8493]'}`}
                    >
                      {label}
                      {enabled && <Check className="h-3.5 w-3.5 text-[#B99A62]" />}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-xl border border-[#E7EAF0] bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-[#101B2B]">Paramètres de l’espace</h2>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <Toggle label="Notifications" checked={Boolean(tenant.settings.notifications)} onChange={(value) => update('settings', { ...tenant.settings, notifications: value })} />
                <Toggle label="Journal d’audit" checked={Boolean(tenant.settings.auditTrail)} onChange={(value) => update('settings', { ...tenant.settings, auditTrail: value })} />
                <Toggle label="Double authentification" checked={Boolean(tenant.settings.twoFactor)} onChange={(value) => update('settings', { ...tenant.settings, twoFactor: value })} />
              </div>
            </section>

            {message && <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700"><Check className="h-4 w-4" /> {message}</div>}
            <button type="button" onClick={save} disabled={saving} className="btn-primary"><Save className="h-4 w-4" /> {saving ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>

          <aside className="sticky top-0 h-fit rounded-xl border border-[#E7EAF0] bg-[#F9FAFB] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B8493]">Aperçu en direct</p>
            <div className="mt-4 overflow-hidden rounded-lg border border-[#E7EAF0] bg-white">
              <div className="flex items-center gap-3 p-3" style={{ backgroundColor: tenant.primaryColor }}>
                {tenant.logo ? <img src={tenant.logo} alt="" className="h-9 w-9 object-contain" /> : <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 font-bold" style={{ color: tenant.secondaryColor }}>F.</div>}
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-white">{tenant.displayName || tenant.name}</div>
                  <div className="truncate text-[10px] text-white/60">/{tenant.slug}</div>
                </div>
              </div>
              <div className="p-3">
                <div className="h-2 w-2/3 rounded-full" style={{ backgroundColor: tenant.secondaryColor }} />
                <div className="mt-3 h-2 w-full rounded-full bg-[#E7EAF0]" />
                <div className="mt-2 h-2 w-5/6 rounded-full bg-[#E7EAF0]" />
                <div className="mt-4 h-12 rounded-lg" style={{ backgroundColor: `${tenant.accentColor}20` }} />
              </div>
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-[#7B8493]">{tenant.welcomeMessage || 'Bienvenue dans votre espace professionnel.'}</p>
          </aside>
        </div>
      )}
    </div>
  );
}
