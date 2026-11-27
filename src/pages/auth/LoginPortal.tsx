import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../store/auth';

type Area = 'admin' | 'client';

export default function LoginPortal() {
  const navigate = useNavigate();
  const { login, setupPassword, requestReset, loading, error, clearError } = useAuth();
  const [area, setArea] = useState<Area | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMessage, setForgotMessage] = useState('');
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupToken, setSetupToken] = useState('');
  const [setupPasswordValue, setSetupPasswordValue] = useState('');
  const [notice, setNotice] = useState('');

  const chooseArea = (next: Area) => {
    clearError();
    setNotice('');
    setArea(next);
    setEmail('');
    setPassword('');
    setForgotOpen(false);
    setSetupOpen(false);
  };

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setNotice('');
    try {
      const response = await login(email, password, area || 'client', remember);
      navigate(response.redirect || '/', { replace: true });
    } catch {
      setNotice('');
    }
  };

  const handleSetup = async (event: React.FormEvent) => {
    event.preventDefault();
    setNotice('');
    try {
      const response = await setupPassword(setupToken.trim().split('/').pop() || '', setupPasswordValue);
      navigate(response.redirect || '/', { replace: true });
    } catch {
      setNotice('');
    }
  };

  const handleForgot = async (event: React.FormEvent) => {
    event.preventDefault();
    setForgotMessage(await requestReset(forgotEmail));
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#202B3C]">
      <header className="flex items-center justify-between border-b border-[#E7EAF0] bg-white px-6 py-5 lg:px-12">
        <div className="flex items-center gap-3">
          <img
            src="/fasttask-logo.png"
            alt="FastTask"
            className="h-11 w-11 rounded-lg object-cover shadow-sm"
          />
          <div>
            <div className="font-sans text-2xl font-bold tracking-tight leading-none">
              <span className="text-[#101B2B]">Fast</span>
              <span className="text-[#006EFF]">Task</span>
            </div>
            <div className="mt-1 text-[11px] font-medium uppercase tracking-[0.14em] text-[#7B8493]">
              Votre espace professionnel
            </div>
          </div>
        </div>
        <div className="hidden items-center gap-2 text-xs font-medium text-[#64748B] sm:flex">
          <LockKeyhole className="h-4 w-4 text-[#B99A62]" />
          Connexion sécurisée
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col items-center px-6 py-14 lg:py-20">
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#101B2B]/5 text-[#101B2B]">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#101B2B] lg:text-4xl">
            Bienvenue sur votre espace
          </h1>
          <p className="mt-3 text-sm text-[#7B8493] lg:text-base">
            Accédez à votre environnement de travail sécurisé.
          </p>
        </div>

        <div className="mt-10 grid w-full gap-5 md:grid-cols-2">
          <button
            type="button"
            onClick={() => chooseArea('admin')}
            className={`group rounded-2xl border bg-white p-7 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg ${
              area === 'admin' ? 'border-[#B99A62] ring-2 ring-[#B99A62]/15' : 'border-[#E7EAF0]'
            }`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#101B2B] text-[#B99A62]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-lg font-semibold text-[#101B2B]">Espace Administration</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#7B8493]">
              Pilotez la plateforme, les espaces clients, les accès et les paramètres globaux.
            </p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#B99A62]">
              Accéder à l'administration
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => chooseArea('client')}
            className={`group rounded-2xl border bg-white p-7 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg ${
              area === 'client' ? 'border-[#B99A62] ring-2 ring-[#B99A62]/15' : 'border-[#E7EAF0]'
            }`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#B99A62]/12 text-[#B99A62]">
              <Building2 className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-lg font-semibold text-[#101B2B]">Espace Client</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#7B8493]">
              Retrouvez vos dossiers, rendez-vous, documents et outils collaboratifs.
            </p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#B99A62]">
              Accéder à mon espace
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </button>
        </div>

        {area && !setupOpen && (
          <form onSubmit={handleLogin} className="mt-6 w-full max-w-xl rounded-2xl border border-[#E7EAF0] bg-white p-7 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-[#101B2B]">
                  {area === 'admin' ? 'Connexion administration' : 'Connexion espace client'}
                </h3>
                <p className="mt-1 text-xs text-[#7B8493]">
                  Votre rôle est vérifié côté serveur après authentification.
                </p>
              </div>
              <button type="button" onClick={() => setArea(null)} className="rounded-lg p-1.5 text-[#7B8493] hover:bg-gray-100" aria-label="Fermer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <label className="block">
                <span className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-[#202B3C]">
                  <Mail className="h-3.5 w-3.5 text-[#7B8493]" /> Adresse e-mail
                </span>
                <input className="input-field" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="vous@exemple.com" autoComplete="email" />
              </label>

              <label className="block">
                <span className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-[#202B3C]">
                  <LockKeyhole className="h-3.5 w-3.5 text-[#7B8493]" /> Mot de passe
                </span>
                <div className="relative">
                  <input className="input-field pr-11" type={showPassword ? 'text' : 'password'} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••••" autoComplete="current-password" />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-[#7B8493] hover:bg-gray-100" aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-[#64748B]">
                <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="h-4 w-4 accent-[#B99A62]" />
                Rester connecté
              </label>
              <button type="button" onClick={() => { setForgotOpen(true); setForgotEmail(email); }} className="text-xs font-semibold text-[#B99A62] hover:underline">
                Mot de passe oublié ?
              </button>
            </div>

            {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
            {notice && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{notice}</p>}

            <button type="submit" disabled={loading} className="btn-primary mt-6 w-full justify-center disabled:opacity-60">
              {loading ? 'Connexion…' : 'Se connecter'}
            </button>

            <button type="button" onClick={() => { setSetupOpen(true); setForgotOpen(false); clearError(); }} className="mt-4 flex w-full items-center justify-center gap-2 text-xs font-semibold text-[#64748B] hover:text-[#B99A62]">
              <KeyRound className="h-3.5 w-3.5" />
              Configurer un accès avec un lien d’invitation
            </button>
          </form>
        )}

        {setupOpen && (
          <form onSubmit={handleSetup} className="mt-6 w-full max-w-xl rounded-2xl border border-[#E7EAF0] bg-white p-7 shadow-sm">
            <h3 className="text-base font-semibold text-[#101B2B]">Première configuration</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#7B8493]">
              Saisissez le lien de configuration reçu ou le token généré lors de la création du compte.
            </p>
            <div className="mt-5 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#202B3C]">Token de configuration</span>
                <input className="input-field" required value={setupToken} onChange={(event) => setSetupToken(event.target.value)} placeholder="Collez le token reçu" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#202B3C]">Nouveau mot de passe</span>
                <input className="input-field" type="password" required minLength={10} value={setupPasswordValue} onChange={(event) => setSetupPasswordValue(event.target.value)} placeholder="10 caractères minimum" />
                <span className="mt-1.5 block text-[11px] text-[#7B8493]">Majuscule, minuscule et chiffre requis.</span>
              </label>
            </div>
            {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
            <div className="mt-6 flex gap-3">
              <button type="button" onClick={() => { setSetupOpen(false); clearError(); }} className="btn-secondary flex-1 justify-center">Retour</button>
              <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center disabled:opacity-60">{loading ? 'Configuration…' : 'Configurer'}</button>
            </div>
          </form>
        )}

        {forgotOpen && (
          <form onSubmit={handleForgot} className="mt-6 w-full max-w-xl rounded-2xl border border-[#E7EAF0] bg-white p-7 shadow-sm">
            <h3 className="text-base font-semibold text-[#101B2B]">Réinitialiser le mot de passe</h3>
            <p className="mt-1 text-xs text-[#7B8493]">Un lien valable 15 minutes sera généré pour votre compte.</p>
            <label className="mt-5 block">
              <span className="mb-1.5 block text-xs font-semibold text-[#202B3C]">Adresse e-mail</span>
              <input className="input-field" type="email" required value={forgotEmail} onChange={(event) => setForgotEmail(event.target.value)} />
            </label>
            {forgotMessage && (
              <p className="mt-4 flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {forgotMessage}
              </p>
            )}
            <div className="mt-6 flex gap-3">
              <button type="button" onClick={() => setForgotOpen(false)} className="btn-secondary flex-1 justify-center">Fermer</button>
              <button type="submit" className="btn-primary flex-1 justify-center">Envoyer le lien</button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
