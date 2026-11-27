import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Bell,
  Building2,
  Check,
  Clock,
  Globe2,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  User,
} from 'lucide-react';
import { useStore } from '../store';
import type { CabinetSettings } from '../types';

interface NotificationToggle {
  key: keyof CabinetSettings['notifications'];
  label: string;
  description: string;
}

const NOTIFICATION_TOGGLES: NotificationToggle[] = [
  {
    key: 'rappelRendezVous',
    label: 'Rappels de rendez-vous',
    description: 'Recevoir une alerte avant chaque rendez-vous ou audience.',
  },
  {
    key: 'alerteEcheance',
    label: 'Alertes d’échéance',
    description: 'Être informé des dates limites proches des dossiers actifs.',
  },
  {
    key: 'appelManque',
    label: 'Appels manqués',
    description: 'Notifier immédiatement lorsqu’un appel nécessite un rappel.',
  },
  {
    key: 'rappelTache',
    label: 'Rappels de tâches',
    description: 'Recevoir une notification pour les tâches prioritaires en retard.',
  },
];

export default function Parametres() {
  const { settings, updateSettings, addNotification } = useStore();
  const [form, setForm] = useState<CabinetSettings>(settings);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(false), 3000);
    return () => window.clearTimeout(timer);
  }, [saved]);

  const setField = <K extends keyof CabinetSettings>(field: K, value: CabinetSettings[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field in errors) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const setNotification = (
    key: keyof CabinetSettings['notifications'],
    value: boolean
  ) => {
    setForm((prev) => ({
      ...prev,
      notifications: { ...prev.notifications, [key]: value },
    }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.nom.trim()) nextErrors.nom = 'Le nom du cabinet est obligatoire.';
    if (!form.adresse.trim()) nextErrors.adresse = "L'adresse est obligatoire.";
    if (!form.telephone.trim()) nextErrors.telephone = 'Le téléphone est obligatoire.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = 'Adresse e-mail invalide.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    updateSettings({
      ...form,
      nom: form.nom.trim(),
      adresse: form.adresse.trim(),
      telephone: form.telephone.trim(),
      email: form.email.trim(),
      siteWeb: form.siteWeb.trim(),
    });
    addNotification({
      type: 'rappel',
      titre: 'Paramètres mis à jour',
      message: 'Les préférences du cabinet ont été enregistrées avec succès.',
      lien: '/parametres',
    });
    setSaved(true);
  };

  const handleReset = () => {
    setForm(settings);
    setErrors({});
    setSaved(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#101B2B]">Paramètres</h1>
          <p className="mt-1 text-sm text-[#7B8493]">
            Informations du cabinet et préférences de l’espace professionnel
          </p>
        </div>
        {saved && (
          <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
            <Check className="h-4 w-4" />
            Paramètres enregistrés
          </div>
        )}
      </div>

      <div className="card flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#101B2B] text-base font-semibold text-[#B99A62]">
            FA
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#101B2B]">Maître Fatma Arfaoui</h2>
            <p className="mt-0.5 text-sm text-[#7B8493]">Avocate — Administratrice du cabinet</p>
            <p className="mt-1 text-xs text-[#B99A62]">{form.email}</p>
          </div>
        </div>
        <span className="badge badge-success self-start sm:self-auto">Session active</span>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-sm font-semibold text-[#202B3C]">Identité du cabinet</h2>
            </div>
          </div>
          <div className="card-body grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="settings-nom" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Nom du cabinet <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
                <input id="settings-nom" value={form.nom} onChange={(e) => setField('nom', e.target.value)} className={`input-field pl-9 ${errors.nom ? 'border-red-500' : ''}`} />
              </div>
              {errors.nom && <p className="mt-1 text-xs text-red-600">{errors.nom}</p>}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="settings-adresse" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Adresse <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
                <input id="settings-adresse" value={form.adresse} onChange={(e) => setField('adresse', e.target.value)} className={`input-field pl-9 ${errors.adresse ? 'border-red-500' : ''}`} />
              </div>
              {errors.adresse && <p className="mt-1 text-xs text-red-600">{errors.adresse}</p>}
            </div>
            <div>
              <label htmlFor="settings-tel" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                Téléphone <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
                <input id="settings-tel" value={form.telephone} onChange={(e) => setField('telephone', e.target.value)} className={`input-field pl-9 ${errors.telephone ? 'border-red-500' : ''}`} />
              </div>
              {errors.telephone && <p className="mt-1 text-xs text-red-600">{errors.telephone}</p>}
            </div>
            <div>
              <label htmlFor="settings-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">
                E-mail <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
                <input id="settings-email" type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} className={`input-field pl-9 ${errors.email ? 'border-red-500' : ''}`} />
              </div>
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="settings-site" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Site web</label>
              <div className="relative">
                <Globe2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8493]" />
                <input id="settings-site" value={form.siteWeb} onChange={(e) => setField('siteWeb', e.target.value)} className="input-field pl-9" />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <SettingsIcon className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-sm font-semibold text-[#202B3C]">Préférences générales</h2>
            </div>
          </div>
          <div className="card-body grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="settings-langue" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Langue</label>
              <select id="settings-langue" value={form.langue} onChange={(e) => setField('langue', e.target.value)} className="input-field">
                <option>Français</option>
                <option>Arabe</option>
                <option>Anglais</option>
              </select>
            </div>
            <div>
              <label htmlFor="settings-fuseau" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Fuseau horaire</label>
              <select id="settings-fuseau" value={form.fuseau} onChange={(e) => setField('fuseau', e.target.value)} className="input-field">
                <option>Africa/Tunis (GMT+1)</option>
                <option>Europe/Paris (GMT+1)</option>
                <option>Etc/GMT (GMT+0)</option>
              </select>
            </div>
            <div>
              <label htmlFor="settings-date" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Format de date</label>
              <select id="settings-date" value={form.formatDate} onChange={(e) => setField('formatDate', e.target.value)} className="input-field">
                <option>JJ/MM/AAAA</option>
                <option>MM/JJ/AAAA</option>
                <option>AAAA-MM-JJ</option>
              </select>
            </div>
            <div>
              <label htmlFor="settings-devise" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7B8493]">Devise</label>
              <select id="settings-devise" value={form.devise} onChange={(e) => setField('devise', e.target.value)} className="input-field">
                <option>TND (Dinar tunisien)</option>
                <option>EUR (Euro)</option>
                <option>USD (Dollar américain)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#B99A62]" />
              <h2 className="text-sm font-semibold text-[#202B3C]">Notifications</h2>
            </div>
          </div>
          <div className="divide-y divide-[#E7EAF0]">
            {NOTIFICATION_TOGGLES.map((toggle) => (
              <label key={toggle.key} className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4">
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-[#202B3C]">{toggle.label}</span>
                  <span className="mt-0.5 block text-xs text-[#7B8493]">{toggle.description}</span>
                </span>
                <span className="relative inline-flex shrink-0">
                  <input
                    type="checkbox"
                    checked={form.notifications[toggle.key]}
                    onChange={(e) => setNotification(toggle.key, e.target.checked)}
                    className="peer sr-only"
                  />
                  <span className="h-6 w-11 rounded-full bg-[#CBD5E1] transition-colors peer-checked:bg-[#B99A62] peer-focus-visible:ring-2 peer-focus-visible:ring-[#B99A62]/40 peer-focus-visible:ring-offset-2" />
                  <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-xs text-[#7B8493]">
            <Clock className="h-3.5 w-3.5" />
            Les modifications sont appliquées immédiatement à l’espace du cabinet.
          </p>
          <div className="flex items-center gap-3">
            <button type="button" onClick={handleReset} className="btn-secondary">
              <RotateCcw className="h-4 w-4" />
              Annuler
            </button>
            <button type="submit" className="btn-primary">
              <Save className="h-4 w-4" />
              Enregistrer les paramètres
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
