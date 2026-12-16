import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ClipboardCheck,
  GraduationCap,
  Home,
  LogOut,
  Menu,
  MoreHorizontal,
  Printer,
  ShieldCheck,
  Sparkles,
  Thermometer,
  Truck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { Toaster } from '@/components/ui/toaster';
import './sanidad-print.css';

// Las secciones del módulo, en el orden del día a día: primero lo que se
// anota en cada turno, después lo que se gestiona de vez en cuando y al
// final las planillas que se imprimen para la visita.
const SECTIONS = [
  { name: 'Hoy', path: '/sanidad', icon: ClipboardCheck, end: true },
  { name: 'Temperaturas', short: 'Temp.', path: '/sanidad/temperaturas', icon: Thermometer },
  { name: 'Limpieza', path: '/sanidad/limpieza', icon: Sparkles },
  { name: 'Personal', path: '/sanidad/personal', icon: Users },
  { name: 'Capacitaciones', path: '/sanidad/capacitaciones', icon: GraduationCap },
  { name: 'Mantenimientos', path: '/sanidad/mantenimientos', icon: Wrench },
  { name: 'Recepción', path: '/sanidad/recepcion', icon: Truck },
  { name: 'Planillas', path: '/sanidad/planillas', icon: Printer },
];

// En la barra inferior del celular solo caben cuatro más "Más": las que se
// usan en el turno. El resto está en el menú lateral.
const BOTTOM = ['/sanidad', '/sanidad/temperaturas', '/sanidad/limpieza', '/sanidad/planillas'];

const SanidadLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (item) =>
    item.end ? location.pathname === item.path : location.pathname.startsWith(item.path);

  const linkClass = (active, big) =>
    `flex items-center gap-3 rounded-xl px-4 ${big ? 'py-3.5' : 'py-3'} transition-all text-gray hover:text-light hover:bg-white/[0.06] ${
      active ? 'border border-primary/30 bg-primary/[0.08] text-light' : ''
    }`;

  const renderNav = (big, onNavigate) => (
    <>
      <NavLink to="/home" onClick={onNavigate} className={linkClass(false, big)}>
        <Home className="h-5 w-5" />
        <span className="font-medium">Home</span>
      </NavLink>
      <div className="fb-hairline my-2" />
      {SECTIONS.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          end={item.end}
          onClick={onNavigate}
          className={() => linkClass(isActive(item), big)}
        >
          <item.icon className="h-5 w-5" />
          <span className="font-medium">{item.name}</span>
        </NavLink>
      ))}
    </>
  );

  const renderUser = (big) => (
    <div className="flex items-center gap-3">
      <div
        className={`flex ${big ? 'h-11 w-11' : 'h-10 w-10'} items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.04] text-[0.8rem] font-medium text-light`}
      >
        {user?.first_name?.charAt(0) || user?.username?.charAt(0) || 'U'}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-light">{user?.full_name || user?.username}</p>
        <p className="text-xs text-gray">{user?.role_display}</p>
      </div>
    </div>
  );

  return (
    <div className="sanidad-root fb-screen fb-screen--plain flex min-h-screen flex-col md:flex-row print:block">
      {/* Cabecera móvil */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/[0.07] bg-dark/95 px-4 md:hidden print:hidden">
        <NavLink to="/home" className="flex items-center gap-2 transition-opacity hover:opacity-80 active:scale-95">
          <img loading="lazy" decoding="async" src="/logo.png" alt="Frostbyte" className="h-8 w-8" />
          <span className="font-bold text-light">FROSTBYTE</span>
          <span className="text-xs text-gray">Sanidad</span>
        </NavLink>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="rounded-lg p-2 text-gray transition-colors hover:bg-white/[0.06] hover:text-light"
          aria-label="Abrir menú"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Menú lateral móvil */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/60 md:hidden print:hidden"
              onClick={() => setMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed bottom-0 right-0 top-0 z-50 flex w-72 flex-col border-l border-white/[0.07] bg-dark md:hidden print:hidden"
            >
              <div className="flex items-center justify-between border-b border-white/[0.1] p-4">
                <span className="font-bold text-light">Sanidad</span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg p-2 text-gray hover:text-light"
                  aria-label="Cerrar menú"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="border-b border-white/[0.07] p-4">
                {renderUser(true)}
              </div>
              <nav className="flex-1 space-y-1.5 overflow-y-auto p-4">
                {renderNav(true, () => setMenuOpen(false))}
              </nav>
              <div className="border-t border-white/[0.1] p-4">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="fb-btn w-full border-red-500/25 text-red-400 hover:border-red-500/45 hover:text-red-300"
                >
                  <LogOut className="h-5 w-5" />
                  <span className="font-medium">Cerrar sesión</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Barra lateral de escritorio */}
      <aside className="fixed left-0 top-0 hidden h-screen w-64 flex-col border-r border-white/[0.07] bg-dark md:flex print:hidden">
        <div className="border-b border-white/[0.07] p-5">
          <NavLink to="/home" className="group flex items-center gap-3 transition-opacity hover:opacity-80">
            <img
              loading="lazy"
              decoding="async"
              src="/logo.png"
              alt="Frostbyte"
              className="h-10 w-10 transition-transform group-hover:scale-105"
            />
            <div>
              <h1 className="font-display text-[0.88rem] font-semibold tracking-[0.16em] text-light">FROSTBYTE</h1>
              <p className="flex items-center gap-1 text-xs text-gray">
                <ShieldCheck className="h-3 w-3" /> Sanidad
              </p>
            </div>
          </NavLink>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {renderNav(false)}
        </nav>
        <div className="border-t border-white/[0.1] p-3">
          <div className="mb-2 px-3 py-2">
            {renderUser(false)}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-red-400 transition-colors hover:bg-red-500/10"
          >
            <LogOut className="h-5 w-5" />
            <span className="text-sm">Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Contenido */}
      <div className="relative z-[1] flex min-h-screen min-w-0 flex-1 flex-col md:ml-64 print:ml-0 print:min-h-0">
        <main className="flex-1 overflow-x-hidden p-4 pb-24 md:p-6 md:pb-8 print:overflow-visible print:p-0">
          <Outlet />
        </main>
      </div>

      {/* Barra inferior móvil */}
      <nav className="safe-area-pb fixed bottom-0 left-0 right-0 z-30 border-t border-white/[0.07] bg-dark/95 md:hidden print:hidden">
        <div className="flex items-center justify-around py-2">
          {SECTIONS.filter((s) => BOTTOM.includes(s.path)).map((item) => {
            const active = isActive(item);
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={`flex min-w-[60px] flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 transition-colors ${
                  active ? 'text-primary' : 'text-gray'
                }`}
              >
                <item.icon className="h-5 w-5" />
                <span className="text-[10px] font-medium">{item.short || item.name}</span>
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className={`flex min-w-[60px] flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 transition-colors ${
              SECTIONS.some((s) => !BOTTOM.includes(s.path) && isActive(s)) ? 'text-primary' : 'text-gray'
            }`}
          >
            <MoreHorizontal className="h-5 w-5" />
            <span className="text-[10px] font-medium">Más</span>
          </button>
        </div>
      </nav>

      <div className="print:hidden">
        <Toaster />
      </div>
    </div>
  );
};

export default SanidadLayout;
