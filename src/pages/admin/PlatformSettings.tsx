import { useEffect, useState } from 'react';
import { Check, KeyRound, Save, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { PageHeader, Toggle } from '../../components/admin/AdminUI';

interface Settings {
  platformName: string;
  supportEmail: string;
  defaultLanguage: string;
  defaultCurrency: string;
  sessionHours: number;
  passwordMinLength: number;
  requireUppercase: boolean;
  requireDigit: boolean;
  invitationExpiryDays: number;
  retention: string;
  auditEnabled: boolean;
  allowSelfRegistration: boolean;
}

const defaults: Settings = {
  platformName: 'FastTask',
  supportEmail: 'support@fasttask.tn',
  defaultLanguage: 'fr',
  defaultCurrency: 'TND',
  sessionHours: 8,
  passwordMinLength: 10,
  requireUppercase: true,
  requireDigit: true,
  invitationExpiryDays: 7,
  retention: 'Archived workspaces are retained until manual deletion.',
  auditEnabled: true,
  allowSelfRegistration: false
};

export default function PlatformSettingsPage() {
  const [settings, setSettings] = useState<Settings>(defaults);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<{ settings: Partial<Settings> }>('/api/admin/settings')
      .then((response) => setSettings({ ...defaults, ...response.settings }))
      .catch((reason: Error) => setError(reason.message));
  }, []);

  const save = async () => {
    setError('');
    setMessage('');
    try {
      await api.patch('/api/admin/settings', settings);
      setMessage('Paramètres enregistrés.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erreur inconnue.');
    }
  };

  return (
    <div>
      <PageHeader title="Platform Settings" subtitle="Configurez les règles globales, la sécurité et les paramètres par défaut." />
      {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {message && <div className="mb-4 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700"><Check className="h-4 w-4" /> {message}</div>}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <section className="rounded-xl border border-[#E7EAF0] bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-[#101B2B]">Général</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Nom de la plateforme</span><input className="input-field" value={settings.platformName} onChange={(event) => setSettings({ ...settings, platformName: event.target.value })} /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">E-mail de support</span><input className="input-field" type="email" value={settings.supportEmail} onChange={(event) => setSettings({ ...settings, supportEmail: event.target.value })} /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Langue par défaut</span><select className="input-field" value={settings.defaultLanguage} onChange={(event) => setSettings({ ...settings, defaultLanguage: event.target.value })}><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option></select></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Devise par défaut</span><input className="input-field" value={settings.defaultCurrency} onChange={(event) => setSettings({ ...settings, defaultCurrency: event.target.value })} /></label>
            </div>
          </section>

          <section className="rounded-xl border border-[#E7EAF0] bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-[#101B2B]">Sécurité</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Durée de session (heures)</span><input className="input-field" type="number" min={1} max={720} value={settings.sessionHours} onChange={(event) => setSettings({ ...settings, sessionHours: Number(event.target.value) })} /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Longueur minimale du mot de passe</span><input className="input-field" type="number" min={8} max={64} value={settings.passwordMinLength} onChange={(event) => setSettings({ ...settings, passwordMinLength: Number(event.target.value) })} /></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold">Expiration des invitations (jours)</span><input className="input-field" type="number" min={1} max={30} value={settings.invitationExpiryDays} onChange={(event) => setSettings({ ...settings, invitationExpiryDays: Number(event.target.value) })} /></label>
            </div>
            <div className="mt-4 grid gap-3">
              <Toggle label="Exiger une majuscule" checked={settings.requireUppercase} onChange={(value) => setSettings({ ...settings, requireUppercase: value })} />
              <Toggle label="Exiger un chiffre" checked={settings.requireDigit} onChange={(value) => setSettings({ ...settings, requireDigit: value })} />
              <Toggle label="Journal d’audit global" checked={settings.auditEnabled} onChange={(value) => setSettings({ ...settings, auditEnabled: value })} />
              <Toggle label="Auto-inscription" description="Désactivée recommandée : seuls les invitations et le Super Admin peuvent créer des accès." checked={settings.allowSelfRegistration} onChange={(value) => setSettings({ ...settings, allowSelfRegistration: value })} />
            </div>
          </section>

          <section className="rounded-xl border border-[#E7EAF0] bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-[#101B2B]">Conservation des données</h2>
            <label className="mt-4 block"><span className="mb-1.5 block text-xs font-semibold">Politique d’archivage</span><textarea className="input-field min-h-[90px]" value={settings.retention} onChange={(event) => setSettings({ ...settings, retention: event.target.value })} /></label>
          </section>

          <button type="button" onClick={save} className="btn-primary"><Save className="h-4 w-4" /> Enregistrer les paramètres</button>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-[#E7EAF0] bg-white p-5 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#101B2B]"><ShieldCheck className="h-4 w-4 text-[#B99A62]" /> Sécurité active</h3>
            <ul className="mt-4 space-y-3 text-xs text-[#64748B]">
              <li className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 text-emerald-600" /> Mots de passe hachés avec scrypt</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 text-emerald-600" /> Sessions HttpOnly et expiration automatique</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 text-emerald-600" /> Isolation des données par espace</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 text-emerald-600" /> Limitation des tentatives de connexion</li>
            </ul>
          </div>
          <div className="rounded-xl border border-[#E7EAF0] bg-[#101B2B] p-5 text-white">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><KeyRound className="h-4 w-4 text-[#B99A62]" /> Configuration initiale</h3>
            <p className="mt-3 text-xs leading-relaxed text-white/60">
              Les tokens de première connexion sont écrits dans <code className="rounded bg-white/10 px-1">server/.bootstrap-tokens.txt</code>.
              Ce fichier est exclu du dépôt et doit être transmis hors ligne aux administrateurs concernés.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
