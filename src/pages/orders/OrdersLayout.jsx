import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ClipboardList,
  PlusCircle,
  Clock,
  History,
  LogOut,
  Menu,
  X,
  Home,
  BarChart3,
  Store,
  Music,
  Gamepad2,
  Utensils,
  LayoutGrid,
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSongRequestsNotification } from '@/hooks';
import { useTeclado } from '@/hooks/useTeclado';

const OrdersLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAdmin } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { hasPendingRequests, pendingCount } = useSongRequestsNotification();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const allNavItems = [
    {
      name: 'Home',
      shortName: 'Home',
      path: '/home',
      icon: Home,
    },
    {
      name: 'Carta',
      shortName: 'Carta',
      path: '/',
      icon: Store,
      external: true,
    },
    {
      name: 'Pedidos Activos',
      shortName: 'Activos',
      path: '/pedidos',
      icon: Clock,
      end: true,
    },
    {
      name: 'Cocina',
      shortName: 'Cocina',
      path: '/pedidos/cocina',
      icon: Utensils,
    },
    {
      name: 'Nuevo Pedido',
      shortName: 'Nuevo',
      path: '/pedidos/nuevo',
      icon: PlusCircle,
    },
    {
      name: 'Historial',
      shortName: 'Historial',
      path: '/pedidos/historial',
      icon: History,
    },
    {
      name: 'Estadísticas',
      shortName: 'Stats',
      path: '/pedidos/estadisticas',
      icon: BarChart3,
      adminOnly: true,
    },
    {
      name: 'Mesas',
      shortName: 'Mesas',
      path: '/pedidos/mesas',
      icon: LayoutGrid,
      adminOnly: true,
    },
    {
      name: 'Música',
      shortName: 'Música',
      path: '/musica',
      icon: Music,
      hasNotification: true,
    },
    {
      name: 'Juegos',
      shortName: 'Juegos',
      path: '/juegos-admin',
      icon: Gamepad2,
    },
  ];

  // Filtrar items según el rol
  const navItems = allNavItems.filter(item => !item.adminOnly || isAdmin());

  const teclado = useTeclado(true);

  const isActive = (path, end) => {
    if (end) {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div
      className="fb-screen fb-screen--plain flex h-dvh flex-col overflow-hidden md:flex-row"
      style={teclado ? { paddingBottom: teclado.tapado } : undefined}
    >
      {/* Mobile Header */}
      <header
        className={`relative z-30 h-14 shrink-0 items-center justify-between border-b border-white/[0.07] bg-dark/95 px-4 md:hidden ${
          // Celular acostado con teclado: queda tan poco alto que manda el contenido
          teclado && teclado.libre < 260 ? 'hidden' : 'flex'
        }`}
      >
        <NavLink 
          to="/home" 
          className="flex items-center gap-2 hover:opacity-80 transition-opacity active:scale-95"
          title="Ir al Home"
        >
          <img loading="lazy" decoding="async" src="/logo.png" alt="Frostbyte" className="w-8 h-8" />
          <span className="font-bold text-light">FROSTBYTE</span>
        </NavLink>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 text-gray hover:text-light hover:bg-white/[0.06] rounded-lg transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Mobile Slide-out Menu */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed bottom-0 right-0 top-0 z-50 flex w-72 flex-col border-l border-white/[0.07] bg-dark md:hidden"
            >
              <div className="p-4 border-b border-white/[0.1] flex items-center justify-between">
                <span className="font-bold text-light">Menú</span>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-2 text-gray hover:text-light rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* User info */}
              <div className="p-4 border-b border-white/[0.07]">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.04] text-[0.85rem] font-medium text-light">
                    {user?.first_name?.charAt(0) || user?.username?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <p className="font-medium text-light">{user?.full_name || user?.username}</p>
                    <p className="text-sm text-gray">{user?.role_display || 'Mesero'}</p>
                  </div>
                </div>
              </div>

              {/* Navigation */}
              <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                {navItems.map((item) => {
                  const baseClasses = "flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all text-gray hover:text-light hover:bg-white/[0.06]";
                  
                  if (item.external) {
                    return (
                      <a
                        key={item.path}
                        href={item.path}
                        onClick={() => setSidebarOpen(false)}
                        className={baseClasses}
                      >
                        <item.icon className="w-5 h-5" />
                        <span className="font-medium">{item.name}</span>
                      </a>
                    );
                  }
                  
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `${baseClasses} ${
                          isActive
                            ? 'bg-gradient-to-r from-secondary/20 to-primary/20 text-light border border-secondary/30'
                            : ''
                        }`
                      }
                    >
                      <div className="relative">
                        <item.icon className="w-5 h-5" />
                        {item.hasNotification && hasPendingRequests && (
                          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-dark animate-pulse" />
                        )}
                      </div>
                      <span className="font-medium flex-1">{item.name}</span>
                      {item.hasNotification && hasPendingRequests && (
                        <span className="px-1.5 py-0.5 text-xs font-bold bg-green-500 text-dark rounded-full">
                          {pendingCount}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </nav>

              {/* Logout */}
              <div className="p-4 border-t border-white/[0.1]">
                <button
                  onClick={handleLogout}
                  className="fb-btn w-full border-red-500/25 text-red-400 hover:border-red-500/45 hover:text-red-300"
                >
                  <LogOut className="w-5 h-5" />
                  <span className="font-medium">Cerrar sesión</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside className="fixed left-0 top-0 hidden h-screen w-64 flex-col border-r border-white/[0.07] bg-dark md:flex">
        {/* Logo */}
        <div className="p-5 border-b border-white/[0.07]">
          <NavLink 
            to="/home" 
            className="flex items-center gap-3 hover:opacity-80 transition-opacity group"
            title="Ir al Home"
          >
            <img loading="lazy" decoding="async" src="/logo.png" alt="Frostbyte" className="w-10 h-10 group-hover:scale-105 transition-transform" />
            <div>
              <h1 className="text-lg font-bold text-light tracking-wider group-hover:text-secondary transition-colors">FROSTBYTE</h1>
              <p className="text-xs text-secondary">Pedidos</p>
            </div>
          </NavLink>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const baseClasses = "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 text-gray hover:text-light hover:bg-white/[0.06]";
            
            if (item.external) {
              return (
                <a
                  key={item.path}
                  href={item.path}
                  className={baseClasses}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-medium">{item.name}</span>
                </a>
              );
            }
            
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `${baseClasses} ${
                    isActive
                      ? 'bg-gradient-to-r from-secondary/20 to-primary/20 text-light border border-secondary/30'
                      : ''
                  }`
                }
              >
                <div className="relative">
                  <item.icon className="w-5 h-5" />
                  {item.hasNotification && hasPendingRequests && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-dark animate-pulse" />
                  )}
                </div>
                <span className="font-medium flex-1">{item.name}</span>
                {item.hasNotification && hasPendingRequests && (
                  <span className="px-1.5 py-0.5 text-xs font-bold bg-green-500 text-dark rounded-full">
                    {pendingCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* User section */}
        <div className="p-3 border-t border-white/[0.1]">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.04] text-[0.8rem] font-medium text-light">
              {user?.first_name?.charAt(0) || user?.username?.charAt(0) || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-light truncate">
                {user?.full_name || user?.username}
              </p>
              <p className="text-xs text-gray">{user?.role_display || 'Mesero'}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span className="text-sm">Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col md:ml-64">
        {/* Page content */}
        <main className="min-h-0 flex-1 overflow-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation — desplazable en horizontal para que quepan
          todos los ítems (incluida Mesas) sin que se corten en pantallas angostas.
          Ocupa su propio espacio (no flota): así nunca tapa el contenido. */}
      <nav
        className={`relative z-30 shrink-0 overflow-x-auto border-t border-white/[0.1] bg-dark pb-[env(safe-area-inset-bottom)] no-scrollbar md:hidden ${
          teclado ? 'hidden' : ''
        }`}
      >
        <div className="flex items-center justify-around py-2 w-max min-w-full">
          {navItems
            .filter(item => item.path !== '/home' && item.path !== '/')
            .map((item) => {
              const active = !item.external && isActive(item.path, item.end);
              const baseClasses = `flex flex-col items-center gap-0.5 shrink-0 px-3 py-1.5 rounded-lg min-w-[60px] transition-colors ${
                active ? 'text-secondary' : 'text-gray'
              }`;
              
              if (item.external) {
                return (
                  <a
                    key={item.path}
                    href={item.path}
                    className={baseClasses}
                  >
                    <item.icon className="w-5 h-5" />
                    <span className="text-[10px] font-medium">{item.shortName}</span>
                  </a>
                );
              }
              
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  className={baseClasses}
                >
                  <div className="relative">
                    <item.icon className={`w-5 h-5 ${active ? 'text-secondary' : ''}`} />
                    {item.hasNotification && hasPendingRequests && (
                      <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-green-500 rounded-full border border-dark animate-pulse" />
                    )}
                  </div>
                  <span className="text-[10px] font-medium">{item.shortName}</span>
                </NavLink>
              );
            })}
        </div>
      </nav>
    </div>
  );
};

export default OrdersLayout;

