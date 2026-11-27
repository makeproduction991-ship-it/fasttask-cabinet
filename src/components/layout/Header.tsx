import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { format, isValid, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  AlertTriangle,
  Bell,
  Briefcase,
  Calendar,
  CheckCheck,
  CheckSquare,
  ChevronRight,
  Clock,
  Menu,
  PhoneCall,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../../store';
import type { Notification } from '../../types';

const PAGE_TITLES: Record<string, string> = {
  '/': 'Tableau de bord',
  '/clients': 'Clients',
  '/dossiers': 'Dossiers',
  '/calendrier': 'Calendrier',
  '/appels': 'Appels & Communications',
  '/taches': 'Tâches',
  '/documents': 'Documents',
  '/statistiques': 'Statistiques',
  '/assistant': 'Assistant IA',
  '/parametres': 'Paramètres',
};

interface SearchResultItem {
  id: string;
  label: string;
  sublabel: string;
  category: string;
  route: string;
}

const formatNotificationDate = (dateValue: string): string => {
  const parsed = parseISO(dateValue);
  if (!isValid(parsed)) {
    return dateValue;
  }
  return format(parsed, 'dd/MM/yyyy à HH:mm', { locale: fr });
};

const getNotificationIcon = (type: Notification['type']) => {
  switch (type) {
    case 'rendez_vous':
      return <Calendar className="h-4 w-4 text-[#B99A62]" />;
    case 'tache':
      return <CheckSquare className="h-4 w-4 text-amber-600" />;
    case 'appel':
      return <PhoneCall className="h-4 w-4 text-red-600" />;
    case 'echeance':
      return <AlertTriangle className="h-4 w-4 text-red-600" />;
    case 'client':
      return <UserPlus className="h-4 w-4 text-emerald-600" />;
    case 'rappel':
    default:
      return <Clock className="h-4 w-4 text-blue-600" />;
  }
};

const Header: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const notifications = useStore((state) => state.notifications);
  const clients = useStore((state) => state.clients);
  const dossiers = useStore((state) => state.dossiers);
  const taches = useStore((state) => state.taches);
  const rendezVous = useStore((state) => state.rendezVous);
  const markNotificationRead = useStore((state) => state.markNotificationRead);
  const markAllNotificationsRead = useStore((state) => state.markAllNotificationsRead);
  const toggleSidebar = useStore((state) => state.toggleSidebar);
  const sidebarOpen = useStore((state) => state.sidebarOpen);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const currentPath = location.pathname;
  const pageTitle = PAGE_TITLES[currentPath] ?? 'Tableau de bord';
  const isHome = currentPath === '/';

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.lu).length,
    [notifications]
  );

  const [today] = useState(() => new Date());

  const formattedToday = useMemo(() => {
    const raw = format(today, 'EEEE d MMMM yyyy', { locale: fr });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [today]);

  const searchResults = useMemo<SearchResultItem[]>(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return [];
    }

    const results: SearchResultItem[] = [];

    clients.forEach((client) => {
      const fullName = `${client.prenom} ${client.nom}`.trim();
      if (
        fullName.toLowerCase().includes(query) ||
        client.email.toLowerCase().includes(query) ||
        client.telephone.toLowerCase().includes(query)
      ) {
        results.push({
          id: `client-${client.id}`,
          label: fullName || client.nom,
          sublabel: client.telephone,
          category: 'Client',
          route: '/clients',
        });
      }
    });

    dossiers.forEach((dossier) => {
      if (
        dossier.reference.toLowerCase().includes(query) ||
        dossier.objet.toLowerCase().includes(query) ||
        dossier.clientNom.toLowerCase().includes(query)
      ) {
        results.push({
          id: `dossier-${dossier.id}`,
          label: `${dossier.reference} — ${dossier.objet}`,
          sublabel: dossier.clientNom,
          category: 'Dossier',
          route: '/dossiers',
        });
      }
    });

    taches.forEach((tache) => {
      if (
        tache.titre.toLowerCase().includes(query) ||
        (tache.clientNom && tache.clientNom.toLowerCase().includes(query))
      ) {
        results.push({
          id: `tache-${tache.id}`,
          label: tache.titre,
          sublabel: tache.clientNom ?? 'Tâche interne',
          category: 'Tâche',
          route: '/taches',
        });
      }
    });

    rendezVous.forEach((rdv) => {
      if (
        rdv.titre.toLowerCase().includes(query) ||
        rdv.clientNom.toLowerCase().includes(query) ||
        rdv.lieu.toLowerCase().includes(query)
      ) {
        results.push({
          id: `rdv-${rdv.id}`,
          label: rdv.titre,
          sublabel: `${rdv.clientNom} • ${rdv.heureDebut}`,
          category: 'Rendez-vous',
          route: '/calendrier',
        });
      }
    });

    return results.slice(0, 8);
  }, [searchQuery, clients, dossiers, taches, rendezVous]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotifOpen(false);
        setSearchOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.lu) {
      markNotificationRead(notification.id);
    }
    setNotifOpen(false);
    if (notification.lien) {
      navigate(notification.lien);
    }
  };

  const handleSearchSelect = (item: SearchResultItem) => {
    setSearchOpen(false);
    setSearchQuery('');
    navigate(item.route);
  };

  return (
    <header className="sticky top-0 z-30 h-[60px] w-full bg-white border-b border-[#E7EAF0] px-4 lg:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile menu toggle + Page title & Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={sidebarOpen ? 'Fermer le menu latéral' : 'Ouvrir le menu latéral'}
          aria-expanded={sidebarOpen}
          title={sidebarOpen ? 'Fermer le menu latéral' : 'Ouvrir le menu latéral'}
          className="p-2 rounded-lg text-[#202B3C] hover:bg-[#F6F7F9] transition-colors cursor-pointer"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] text-[#7B8493] leading-none mb-1">
            <Link
              to="/"
              className="hover:text-[#101B2B] transition-colors truncate"
            >
              Cabinet
            </Link>
            <ChevronRight className="h-3 w-3 shrink-0 text-[#7B8493]" />
            {isHome ? (
              <span className="text-[#B99A62] font-medium truncate">
                Tableau de bord
              </span>
            ) : (
              <span className="text-[#B99A62] font-medium truncate">
                {pageTitle}
              </span>
            )}
          </div>
          <h1 className="text-base lg:text-lg font-semibold text-[#202B3C] leading-tight truncate">
            {pageTitle}
          </h1>
        </div>
      </div>

      {/* Center: Global Search Input */}
      <div ref={searchRef} className="relative flex-1 max-w-md hidden sm:block">
        <div className="relative flex items-center">
          <Search className="h-4 w-4 text-[#7B8493] absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Rechercher..."
            aria-label="Rechercher dans le cabinet"
            className="w-full h-9 pl-9 pr-8 text-sm text-[#202B3C] placeholder-[#7B8493] bg-[#F6F7F9] border border-[#E7EAF0] rounded-lg outline-none transition-all focus:bg-white focus:border-[#B99A62] focus:ring-2 focus:ring-[#B99A62]/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchOpen(false);
              }}
              aria-label="Effacer la recherche"
              className="absolute right-2.5 text-[#7B8493] hover:text-[#202B3C] transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {searchOpen && searchQuery.trim().length > 0 && (
          <div className="absolute left-0 right-0 mt-2 bg-white border border-[#E7EAF0] rounded-xl shadow-lg overflow-hidden z-50">
            {searchResults.length > 0 ? (
              <ul className="divide-y divide-[#E7EAF0] max-h-80 overflow-y-auto">
                {searchResults.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSearchSelect(item)}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-[#F6F7F9] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="h-7 w-7 rounded-lg bg-[#101B2B]/5 flex items-center justify-center shrink-0 text-[#101B2B]">
                          {item.category === 'Client' ? (
                            <Users className="h-3.5 w-3.5" />
                          ) : item.category === 'Dossier' ? (
                            <Briefcase className="h-3.5 w-3.5" />
                          ) : item.category === 'Tâche' ? (
                            <CheckSquare className="h-3.5 w-3.5" />
                          ) : (
                            <Calendar className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#202B3C] truncate">
                            {item.label}
                          </p>
                          <p className="text-xs text-[#7B8493] truncate">
                            {item.sublabel}
                          </p>
                        </div>
                      </div>
                      <span className="badge badge-neutral shrink-0">
                        {item.category}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="px-4 py-6 text-center text-sm text-[#7B8493]">
                Aucun résultat trouvé pour « {searchQuery} »
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: French Date, Notification Bell + Dropdown, FA Avatar */}
      <div className="flex items-center gap-3 lg:gap-4 shrink-0">
        <span className="hidden md:inline-block text-xs font-medium text-[#7B8493] whitespace-nowrap">
          {formattedToday}
        </span>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className="relative h-9 w-9 rounded-lg border border-[#E7EAF0] bg-white hover:bg-[#F6F7F9] flex items-center justify-center text-[#202B3C] transition-colors cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span
                className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-600 ring-2 ring-white"
                aria-label={`${unreadCount} notifications non lues`}
              />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#E7EAF0] rounded-xl shadow-xl overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-[#E7EAF0] flex items-center justify-between bg-[#F6F7F9]/60">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-[#202B3C]">
                    Notifications
                  </h2>
                  {unreadCount > 0 && (
                    <span className="badge badge-danger">
                      {unreadCount} non {unreadCount > 1 ? 'lues' : 'lue'}
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#B99A62] hover:text-[#101B2B] transition-colors cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Tout marquer comme lu
                  </button>
                )}
              </div>

              <div className="max-h-96 overflow-y-auto divide-y divide-[#E7EAF0]">
                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-[#7B8493]">
                    Aucune notification pour le moment.
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <button
                      key={notification.id}
                      type="button"
                      onClick={() => handleNotificationClick(notification)}
                      className={`w-full px-4 py-3 text-left transition-colors flex items-start gap-3 cursor-pointer ${
                        notification.lu
                          ? 'bg-white hover:bg-[#F6F7F9]/70'
                          : 'bg-[#B99A62]/5 hover:bg-[#B99A62]/10'
                      }`}
                    >
                      <div className="mt-0.5 h-8 w-8 rounded-lg bg-[#F6F7F9] border border-[#E7EAF0] flex items-center justify-center shrink-0">
                        {getNotificationIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={`text-sm truncate ${
                              notification.lu
                                ? 'font-medium text-[#202B3C]'
                                : 'font-semibold text-[#101B2B]'
                            }`}
                          >
                            {notification.titre}
                          </p>
                          {!notification.lu && (
                            <span className="h-2 w-2 rounded-full bg-[#B99A62] shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-[#7B8493] mt-0.5 line-clamp-2">
                          {notification.message}
                        </p>
                        <p className="text-[11px] text-[#7B8493] mt-1">
                          {formatNotificationDate(notification.date)}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Avatar */}
        <Link
          to="/parametres"
          title="Maître Fatma Arfaoui — Paramètres"
          className="flex items-center gap-2.5 pl-2 border-l border-[#E7EAF0] group"
        >
          <div className="h-9 w-9 rounded-full bg-[#101B2B] text-[#B99A62] border border-[#B99A62]/40 flex items-center justify-center text-xs font-semibold tracking-wide group-hover:bg-[#101B2B]/90 transition-colors">
            FA
          </div>
          <div className="hidden xl:flex flex-col text-left leading-tight">
            <span className="text-xs font-semibold text-[#202B3C]">
              Me Fatma Arfaoui
            </span>
            <span className="text-[11px] text-[#7B8493]">Avocate — Tunis</span>
          </div>
        </Link>
      </div>
    </header>
  );
};

export default Header;
