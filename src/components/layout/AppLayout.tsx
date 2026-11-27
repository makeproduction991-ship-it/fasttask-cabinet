import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu, X, Scale } from 'lucide-react';
import { useStore } from '../../store';
import { useAuth } from '../../store/auth';
import Sidebar from './Sidebar';
import Header from './Header';

export default function AppLayout() {
  const sidebarOpen = useStore((state) => state.sidebarOpen);
  const toggleSidebar = useStore((state) => state.toggleSidebar);
  const { tenant } = useAuth();

  useEffect(() => {
    if (!sidebarOpen || window.innerWidth >= 1024) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        toggleSidebar();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen, toggleSidebar]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F6F7F9] text-[#202B3C]">
      <div
        aria-hidden="true"
        className={`hidden shrink-0 overflow-hidden transition-[width] duration-300 ease-in-out lg:block ${
          sidebarOpen ? 'w-[260px]' : 'w-0'
        }`}
      />

      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E7EAF0] bg-[#101B2B] px-4 py-3 text-white lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#B99A62]/20 text-[#B99A62]">
              <Scale className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-wide">
              {tenant?.displayName || 'Cabinet Maître Fatma Arfaoui'}
            </span>
          </div>
          <button
            type="button"
            onClick={toggleSidebar}
            className="inline-flex items-center justify-center rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#B99A62]"
            aria-label={sidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={sidebarOpen}
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <Header />

        <main className="flex-1 overflow-y-auto bg-[#F6F7F9] p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
