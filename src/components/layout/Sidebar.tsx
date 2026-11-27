import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FolderOpen,
  Calendar,
  Phone,
  CheckSquare,
  FileText,
  BarChart3,
  Bot,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import { useStore } from '../../store/index';
import { useAuth } from '../../store/auth';

interface NavItem {
  label: string;
  to: string;
  tabId: string;
  module: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const ROUTE_TAB_MAP: Array<{ to: string; tabId: string }> = [
  { to: '/', tabId: 'dashboard' },
  { to: '/clients', tabId: 'clients' },
  { to: '/dossiers', tabId: 'dossiers' },
  { to: '/calendrier', tabId: 'calendrier' },
  { to: '/appels', tabId: 'appels' },
  { to: '/taches', tabId: 'taches' },
  { to: '/documents', tabId: 'documents' },
  { to: '/statistiques', tabId: 'statistiques' },
  { to: '/assistant', tabId: 'assistant' },
  { to: '/parametres', tabId: 'parametres' },
];

const Sidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const sidebarOpen = useStore((state) => state.sidebarOpen);
  const toggleSidebar = useStore((state) => state.toggleSidebar);
  const setActiveTab = useStore((state) => state.setActiveTab);
  const appels = useStore((state) => state.appels);
  const taches = useStore((state) => state.taches);
  const { user, tenant, logout } = useAuth();

  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const pendingCallsCount = appels.filter(
    (appel) => appel.statut === 'nouveau' || appel.statut === 'a_rappeler'
  ).length;

  const pendingTasksCount = taches.filter(
    (tache) => tache.statut === 'a_faire' || tache.statut === 'en_cours'
  ).length;

  const sections: NavSection[] = [
    {
      title: 'PRINCIPAL',
      items: [
        {
          label: 'Tableau de bord',
          to: '/',
          tabId: 'dashboard',
          module: 'dashboard',
          icon: LayoutDashboard,
        },
        {
          label: 'Clients',
          to: '/clients',
          tabId: 'clients',
          module: 'clients',
          icon: Users,
        },
        {
          label: 'Dossiers',
          to: '/dossiers',
          tabId: 'dossiers',
          module: 'dossiers',
          icon: FolderOpen,
        },
        {
          label: 'Calendrier',
          to: '/calendrier',
          tabId: 'calendrier',
          module: 'calendrier',
          icon: Calendar,
        },
      ],
    },
    {
      title: 'GESTION',
      items: [
        {
          label: 'Appels & Communications',
          to: '/appels',
          tabId: 'appels',
          module: 'appels',
          icon: Phone,
          badge: pendingCallsCount,
        },
        {
          label: 'Tâches',
          to: '/taches',
          tabId: 'taches',
          module: 'taches',
          icon: CheckSquare,
          badge: pendingTasksCount,
        },
        {
          label: 'Documents',
          to: '/documents',
          tabId: 'documents',
          module: 'documents',
          icon: FileText,
        },
        {
          label: 'Statistiques',
          to: '/statistiques',
          tabId: 'statistiques',
          module: 'statistiques',
          icon: BarChart3,
        },
      ],
    },
    {
      title: 'OUTILS',
      items: [
        {
          label: 'Assistant IA',
          to: '/assistant',
          tabId: 'assistant',
          module: 'assistant',
          icon: Bot,
        },
        {
          label: 'Paramètres',
          to: '/parametres',
          tabId: 'parametres',
          module: 'parametres',
          icon: Settings,
        },
      ],
    },
  ];

  useEffect(() => {
    const matchedItem = ROUTE_TAB_MAP.find((item) =>
      item.to === '/'
        ? location.pathname === '/'
        : location.pathname.startsWith(item.to)
    );

    if (matchedItem) {
      setActiveTab(matchedItem.tabId);
    }
  }, [location.pathname, setActiveTab]);

  const isRouteActive = (path: string): boolean => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const handleNavClick = (tabId: string) => {
    setActiveTab(tabId);
    if (sidebarOpen && window.innerWidth < 1024) {
      toggleSidebar();
    }
  };

  const visibleSections = sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !tenant || tenant.modules.includes(item.module)),
    }))
    .filter((section) => section.items.length > 0);

  const handleConfirmLogout = async () => {
    setLogoutModalOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px] lg:hidden"
          onClick={toggleSidebar}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Navigation principale"
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col bg-[#111D2D] text-white border-r border-white/[0.07] transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-5 py-6 border-b border-white/[0.07]">
          <NavLink
            to="/"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-3.5 group"
          >
            {tenant?.logo ? (
              <img src={tenant.logo} alt="" className="h-10 w-10 shrink-0 rounded-lg bg-white/10 object-contain p-1" />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[rgba(185,154,98,0.12)] border border-[rgba(185,154,98,0.3)]">
                <span
                  className="text-xl font-bold tracking-tight text-[#B99A62]"
                  style={{ fontFamily: "'Playfair Display', serif" }}
                >
                  FA.
                </span>
              </div>
            )}
            <div className="min-w-0">
              <div className="text-[13px] font-semibold tracking-[0.08em] text-white truncate">
                {(tenant?.displayName || 'CABINET ARFAOUI').toUpperCase()}
              </div>
              <div className="text-[10px] font-medium tracking-[0.14em] text-[#B99A62] uppercase mt-0.5 truncate">
                ESPACE PROFESSIONNEL
              </div>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={toggleSidebar}
            className="rounded-lg p-1.5 text-white/60 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
            aria-label="Fermer le menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          {visibleSections.map((section) => (
            <div key={section.title}>
              <div className="px-3 mb-2 text-[10px] font-semibold tracking-[0.14em] text-white/35 uppercase">
                {section.title}
              </div>
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isRouteActive(item.to);

                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        onClick={() => handleNavClick(item.tabId)}
                        className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-all duration-200 ${
                          active
                            ? 'text-[rgba(185,154,98,1)] bg-[rgba(185,154,98,0.12)] shadow-[inset_2px_0_0_rgba(185,154,98,1)]'
                            : 'text-white/60 hover:text-white/90 hover:bg-white/[0.05]'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                              active ? 'text-[rgba(185,154,98,1)]' : 'text-white/50'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>

                        {typeof item.badge === 'number' && item.badge > 0 && (
                          <span
                            className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold ${
                              active
                                ? 'bg-[rgba(185,154,98,0.22)] text-[#B99A62]'
                                : 'bg-white/[0.08] text-white/75'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom User Profile */}
        <div className="border-t border-white/[0.07] p-3.5 bg-[#0E1826]/60">
          <div className="flex items-center justify-between gap-2.5 rounded-lg p-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[rgba(185,154,98,0.16)] border border-[rgba(185,154,98,0.45)] text-xs font-semibold text-[#B99A62]">
                {(user?.name || 'FA').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-white truncate">
                  {user?.name || 'Maître Fatma Arfaoui'}
                </p>
                <p className="text-[11px] text-white/50 truncate">{user?.role || 'Avocate'}</p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  handleNavClick('parametres');
                  navigate('/parametres');
                }}
                title="Paramètres"
                aria-label="Paramètres"
                className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                  isRouteActive('/parametres')
                    ? 'text-[#B99A62] bg-[rgba(185,154,98,0.12)]'
                    : 'text-white/50 hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                <Settings className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setLogoutModalOpen(true)}
                title="Déconnexion"
                aria-label="Déconnexion"
                className="rounded-lg p-1.5 text-white/50 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Logout Confirmation Modal */}
      {logoutModalOpen && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-modal-title"
          onClick={() => setLogoutModalOpen(false)}
        >
          <div
            className="modal-content max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600">
                  <LogOut className="h-5 w-5" />
                </div>
                <div>
                  <h3
                    id="logout-modal-title"
                    className="text-base font-semibold text-[#202B3C]"
                  >
                    Fermer la session
                  </h3>
                  <p className="text-xs text-[#7B8493] mt-0.5">
                    Cabinet Maître Fatma Arfaoui
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                className="rounded-lg p-1 text-[#7B8493] hover:text-[#202B3C] hover:bg-gray-100 transition-colors cursor-pointer"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm text-[#7B8493] leading-relaxed">
              Voulez-vous verrouiller votre session professionnelle et revenir à l’écran d’accueil du cabinet ?
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                className="btn-secondary"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmLogout}
                className="btn-danger"
              >
                Se déconnecter
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
