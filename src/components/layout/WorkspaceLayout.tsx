import { useState } from 'react';
import { NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  Building2,
  Calendar,
  CheckSquare,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Phone,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../store/auth';

const modules = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'dossiers', label: 'Dossiers', icon: FolderOpen },
  { id: 'calendrier', label: 'Calendrier', icon: Calendar },
  { id: 'appels', label: 'Appels', icon: Phone },
  { id: 'taches', label: 'Tâches', icon: CheckSquare },
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'statistiques', label: 'Statistiques', icon: BarChart3 },
  { id: 'assistant', label: 'Assistant IA', icon: Bot },
  { id: 'parametres', label: 'Paramètres', icon: Settings }
];

export default function WorkspaceLayout() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const { tenant, user, logout } = useAuth();
  const [open, setOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 1024);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const enabled = tenant?.modules || [];
  const visibleModules = modules.filter((module) => enabled.includes(module.id));

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F6F7F9] text-[#202B3C]">
      {open && <button type="button" aria-label="Fermer le menu" onClick={() => setOpen(false)} className="fixed inset-0 z-30 bg-black/50 lg:hidden" />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col text-white transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ backgroundColor: tenant?.primaryColor || '#101B2B' }}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <NavLink to={`/workspace/${slug}`} onClick={() => { if (window.innerWidth < 1024) setOpen(false); }} className="flex min-w-0 items-center gap-3">
            {tenant?.logo ? (
              <img src={tenant.logo} alt="" className="h-10 w-10 shrink-0 rounded-lg bg-white/10 object-contain p-1" />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 font-bold" style={{ color: tenant?.secondaryColor || '#B99A62' }}>F.</div>
            )}
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold tracking-wide">{tenant?.displayName || tenant?.name || 'Espace client'}</div>
              <div className="mt-0.5 truncate text-[10px] uppercase tracking-[0.14em] text-white/50">Espace professionnel</div>
            </div>
          </NavLink>
          <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Fermer"><X className="h-4 w-4" /></button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35">Navigation</div>
          <ul className="space-y-1">
            {visibleModules.map((module) => {
              const Icon = module.icon;
              return (
                <li key={module.id}>
                  <NavLink
                    to={`/workspace/${slug}/${module.id}`}
                    end={module.id === 'dashboard'}
                    onClick={() => { if (window.innerWidth < 1024) setOpen(false); }}
                    className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors ${
                      isActive ? 'bg-white/10 text-white shadow-[inset_2px_0_0]' : 'text-white/60 hover:bg-white/[0.05] hover:text-white'
                    }`}
                    style={({ isActive }) => isActive ? { color: tenant?.secondaryColor || '#B99A62', boxShadow: `inset 2px 0 0 ${tenant?.secondaryColor || '#B99A62'}` } : undefined}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                    {module.label}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-white/10 bg-black/15 p-3.5">
          <div className="flex items-center gap-3 rounded-lg p-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold">
              {(user?.name || 'U').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-medium">{user?.name}</div>
              <div className="truncate text-[11px] text-white/50">{user?.role}</div>
            </div>
            <button type="button" onClick={() => setConfirmLogout(true)} className="rounded-lg p-1.5 text-white/50 hover:bg-red-500/10 hover:text-red-400" aria-label="Déconnexion"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
      </aside>

      <div className={`flex min-w-0 flex-1 flex-col overflow-hidden transition-[padding] duration-300 ${open ? 'lg:pl-[260px]' : ''}`}>
        <header className="flex items-center justify-between border-b border-[#E7EAF0] bg-white px-5 py-3.5">
          <button type="button" onClick={() => setOpen((value) => !value)} className="rounded-lg p-2 text-[#64748B] hover:bg-gray-100 lg:hidden" aria-label="Ouvrir le menu"><Menu className="h-5 w-5" /></button>
          <div className="hidden items-center gap-2 text-xs text-[#7B8493] lg:flex"><Building2 className="h-4 w-4" /> {tenant?.name}</div>
          <div className="flex items-center gap-2 rounded-full bg-[#F6F7F9] px-3 py-1.5 text-xs font-semibold text-[#101B2B]">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {tenant?.status || 'Active'}
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6" style={{ backgroundColor: '#F6F7F9' }}>
          <Outlet />
        </main>
      </div>

      {confirmLogout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setConfirmLogout(false)}>
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl" onClick={(event) => event.stopPropagation()}>
            <h3 className="text-base font-semibold">Se déconnecter ?</h3>
            <p className="mt-2 text-sm text-[#7B8493]">Vous quitterez {tenant?.displayName || tenant?.name}.</p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setConfirmLogout(false)} className="btn-secondary">Annuler</button>
              <button type="button" onClick={handleLogout} className="btn-danger">Se déconnecter</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
