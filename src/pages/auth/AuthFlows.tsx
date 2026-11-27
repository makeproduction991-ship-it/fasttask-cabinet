import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../store/auth';
import type { Invitation } from '../../types/platform';

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F7F9] px-6 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#E7EAF0] bg-white p-8 shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#101B2B] text-[#B99A62]">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div className="mt-5 text-center">
          <h1 className="text-xl font-semibold text-[#101B2B]">{title}</h1>
          <p className="mt-2 text-sm text-[#7B8493]">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

function PasswordField({ label, value, onChange, placeholder }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-[#202B3C]">{label}</span>
      <input className="input-field" type="password" required minLength={10} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder || '10 caractères minimum'} />
      <span className="mt-1.5 block text-[11px] text-[#7B8493]">Majuscule, minuscule et chiffre requis.</span>
    </label>
  );
}

export function SetupPasswordPage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { setupPassword, loading, error } = useAuth();
  const [password, setPassword] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const response = await setupPassword(token, password);
      navigate(response.redirect || '/', { replace: true });
    } catch {
      return;
    }
  };

  return (
    <AuthShell title="Configurer votre accès" subtitle="Choisissez un mot de passe sécurisé pour activer votre compte.">
      <form onSubmit={submit} className="mt-6 space-y-4">
        <PasswordField label="Nouveau mot de passe" value={password} onChange={setPassword} />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
          {loading ? 'Activation…' : 'Activer mon compte'}
        </button>
      </form>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { resetPassword, loading, error } = useAuth();
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch {
      return;
    }
  };

  return (
    <AuthShell title="Réinitialisation" subtitle="Créez un nouveau mot de passe pour récupérer votre accès.">
      {done ? (
        <div className="mt-6 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
          <p className="mt-3 text-sm text-[#202B3C]">Votre mot de passe a été mis à jour.</p>
          <button type="button" onClick={() => navigate('/login', { replace: true })} className="btn-primary mt-5 w-full justify-center">Retour à la connexion</button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <PasswordField label="Nouveau mot de passe" value={password} onChange={setPassword} />
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
            {loading ? 'Mise à jour…' : 'Réinitialiser'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}

export function InvitationPage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { acceptInvitation, loading, error } = useAuth();
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    api.get<{ invitation: Invitation }>(`/api/invitations/${encodeURIComponent(token)}`)
      .then((response) => {
        setInvitation(response.invitation);
        setName(response.invitation.name);
      })
      .catch(() => setInvalid(true));
  }, [token]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const response = await acceptInvitation(token, name, password);
      navigate(response.redirect || '/', { replace: true });
    } catch {
      return;
    }
  };

  if (invalid) {
    return <AuthShell title="Invitation invalide" subtitle="Ce lien n’est plus valable ou a déjà été utilisé."><button type="button" onClick={() => navigate('/login')} className="btn-primary mt-6 w-full justify-center">Retour à la connexion</button></AuthShell>;
  }
  if (!invitation) return <AuthShell title="Vérification…" subtitle="Nous vérifions votre invitation."><div className="mx-auto mt-6 h-8 w-8 animate-spin rounded-full border-2 border-[#E7EAF0] border-t-[#B99A62]" /></AuthShell>;

  return (
    <AuthShell title="Rejoindre votre espace" subtitle={`${invitation.tenantName} · ${invitation.role}`}>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[#202B3C]">Nom complet</span>
          <input className="input-field" required value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <div>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-[#202B3C]">Mot de passe</span>
            <input className="input-field" type="password" required minLength={10} value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          <span className="mt-1.5 block text-[11px] text-[#7B8493]">Majuscule, minuscule et chiffre requis.</span>
        </div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
          {loading ? 'Création du compte…' : 'Créer mon accès'}
        </button>
      </form>
    </AuthShell>
  );
}

export function ChangePasswordPage() {
  const navigate = useNavigate();
  const { changePassword, user, loading, error } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await changePassword(currentPassword, newPassword);
      navigate(user?.role === 'SUPER ADMIN' ? '/admin' : user?.tenantSlug === 'cabinet-fatma-arfaoui' ? '/' : user?.tenantSlug ? `/workspace/${user.tenantSlug}` : '/', { replace: true });
    } catch {
      return;
    }
  };

  return (
    <AuthShell title="Mot de passe à modifier" subtitle="Pour des raisons de sécurité, définissez un nouveau mot de passe avant de continuer.">
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block">
          <span className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-[#202B3C]"><LockKeyhole className="h-3.5 w-3.5 text-[#7B8493]" /> Mot de passe actuel</span>
          <input className="input-field" type="password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
        </label>
        <PasswordField label="Nouveau mot de passe" value={newPassword} onChange={setNewPassword} />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
          <KeyRound className="h-4 w-4" />
          {loading ? 'Mise à jour…' : 'Enregistrer'}
        </button>
      </form>
    </AuthShell>
  );
}
