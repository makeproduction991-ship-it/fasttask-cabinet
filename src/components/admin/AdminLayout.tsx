import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  Plus,
  ScrollText,
  Settings,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../store/auth';

const sections = [
  {
    title: 'OVERVIEW',
    items: [
      { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
      { label: 'Clients / Workspaces', to: '/admin/workspaces', icon: Building2 },
      { label: 'Administrators', to: '/admin/administrators', icon: UserCog },
      { label: 'Users', to: '/admin/users', icon: Users }
    ]
  },
  {
    title: 'MANAGEMENT',
    items: [
      { label: 'Create Workspace', to: '/admin/create-workspace', icon: Plus },
      { label: 'Workspace Customization', to: '/admin/customization', icon: Palette },
      { label: 'Access Management', to: '/admin/access', icon: KeyRound },
      { label: 'Activity Logs', to: '/admin/logs', icon: ScrollText }
    ]
  },
  {
    title: 'PLATFORM',
    items: [
      { label: 'Global Statistics', to: '/admin/statistics', icon: BarChart3 },
      { label: 'Platform Settings', to: '/admin/settings', icon: Settings }
    ]
  }
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 1024);
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    if (confirmLogout || typeof window === 'undefined') return undefined;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && window.innerWidth < 1024) setOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [confirmLogout]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F6F7F9] text-[#202B3C]">
      {open && <button type="button" aria-label="Fermer le menu" onClick={() => setOpen(false)} className="fixed inset-0 z-30 bg-black/50 lg:hidden" />}

      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[270px] flex-col bg-[#111D2D] text-white transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-5">
          <div className="flex items-center gap-3">
            <img
              src="/fasttask-logo.png"
              alt="FastTask"
              className="h-10 w-10 rounded-lg object-cover shadow-sm"
            />
            <div>
              <div className="font-sans text-xl font-bold tracking-tight leading-none">
                <span className="text-white">Fast</span>
                <span className="text-[#006EFF]">Task</span>
              </div>
              <div className="mt-1 text-[10px] uppercase tracking-[0.14em] text-[#B99A62]">Super Admin</div>
            </div>
          </div>
          <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Fermer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {sections.map((section) => (
            <div key={section.title}>
              <div className="mb-2 px-3 text-[10px] font-semibold tracking-[0.14em] text-white/35">{section.title}</div>
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={'end' in item ? Boolean(item.end) : false}
                        onClick={() => { if (window.innerWidth < 1024) setOpen(false); }}
                        className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors ${
                          isActive
                            ? 'bg-[#B99A62]/15 text-[#B99A62] shadow-[inset_2px_0_0_#B99A62]'
                            : 'text-white/60 hover:bg-white/[0.05] hover:text-white'
                        }`}
                      >
                        <Icon className="h-[18px] w-[18px] shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/[0.07] bg-[#0E1826]/60 p-3.5">
          <div className="flex items-center gap-3 rounded-lg p-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#B99A62]/20 text-xs font-semibold text-[#B99A62]">SA</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-white">{user?.name || 'Super Admin'}</p>
              <p className="truncate text-[11px] text-white/50">{user?.email}</p>
            </div>
            <button type="button" onClick={() => setConfirmLogout(true)} title="Déconnexion" aria-label="Déconnexion" className="rounded-lg p-1.5 text-white/50 hover:bg-red-500/10 hover:text-red-400">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className={`flex min-w-0 flex-1 flex-col overflow-hidden transition-[padding] duration-300 ${open ? 'lg:pl-[270px]' : ''}`}>
        <header className="flex items-center justify-between border-b border-[#E7EAF0] bg-white px-5 py-3.5">
          <button type="button" onClick={() => setOpen((value) => !value)} className="rounded-lg p-2 text-[#64748B] hover:bg-gray-100 lg:hidden" aria-label="Ouvrir le menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden text-xs font-medium uppercase tracking-[0.14em] text-[#7B8493] lg:block">Platform Control Center</div>
          <div className="flex items-center gap-2 rounded-full bg-[#101B2B]/5 px-3 py-1.5 text-xs font-semibold text-[#101B2B]">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            SUPER ADMIN
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>

      {confirmLogout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setConfirmLogout(false)}>
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl" onClick={(event) => event.stopPropagation()}>
            <h3 className="text-base font-semibold text-[#202B3C]">Se déconnecter ?</h3>
            <p className="mt-2 text-sm text-[#7B8493]">Vous quitterez le centre de contrôle FastTask.</p>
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
