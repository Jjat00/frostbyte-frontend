import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Lock,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { currentMonth, errorMessage, isForbidden, monthLabel, shiftMonth } from './utils';

// Piezas de interfaz del módulo Sanidad. Siguen el lenguaje del panel
// (fb-card, fb-sheet, fb-eyebrow, fb-btn) y reemplazan los controles nativos
// del navegador: aquí no hay <select>, confirm() ni alert().

// 16 px en el celular: con menos, iOS hace zoom al enfocar y descuadra la hoja.
export const inputClass =
  'block w-full min-w-0 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3.5 py-3 text-base text-light md:text-sm ' +
  'placeholder:text-light/25 focus:border-secondary/40 focus:outline-none disabled:opacity-50';

export const PageHeader = ({ title, description, actions }) => (
  <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      <h1 className="font-display text-lg font-semibold tracking-[0.08em] text-light md:text-xl">
        {title}
      </h1>
      {description && (
        <p className="mt-1 max-w-2xl text-[0.8rem] leading-relaxed text-light/50">{description}</p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const Card = ({ className, children, accent }) => (
  <section className={cn('fb-card p-4 md:p-5', accent && 'fb-card--accent', className)}>
    {children}
  </section>
);

export const CardTitle = ({ icon: Icon, children, right, hint }) => (
  <div className="mb-3">
    <div className="flex flex-wrap items-center gap-2">
      {Icon && <Icon className="h-4 w-4 shrink-0 text-secondary" />}
      <h2 className="min-w-0 flex-1 basis-32 text-sm font-semibold text-light">{children}</h2>
      {right}
    </div>
    {hint && <p className="mt-1 text-[0.72rem] leading-relaxed text-light/40">{hint}</p>}
  </div>
);

export const Field = ({ label, hint, error, children, className }) => (
  <div className={cn('block min-w-0', className)}>
    {label && <span className="fb-eyebrow mb-2 block">{label}</span>}
    {children}
    {error ? (
      <span className="mt-1.5 block text-[0.72rem] leading-relaxed text-red-400">{error}</span>
    ) : (
      hint && <span className="mt-1.5 block text-[0.72rem] leading-relaxed text-light/40">{hint}</span>
    )}
  </div>
);

const TONE_BADGE = {
  ok: 'border-green-500/30 bg-green-500/10 text-green-300',
  warn: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
  bad: 'border-red-500/35 bg-red-500/10 text-red-300',
  muted: 'border-white/[0.1] bg-white/[0.04] text-light/55',
  info: 'border-secondary/30 bg-secondary/10 text-secondary',
};

export const Badge = ({ tone = 'muted', children, className }) => (
  <span
    className={cn(
      'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[0.68rem] font-medium',
      TONE_BADGE[tone],
      className
    )}
  >
    {children}
  </span>
);

const TONE_DOT = {
  ok: 'bg-green-400',
  warn: 'bg-amber-300',
  bad: 'bg-red-400',
  muted: 'bg-white/30',
  info: 'bg-secondary',
};

export const Dot = ({ tone = 'muted' }) => (
  <span className={cn('inline-block h-2 w-2 shrink-0 rounded-full', TONE_DOT[tone])} />
);

/** Botón de acción del panel. variant: 'default' | 'primary' | 'danger' | 'ghost'. */
export const Button = ({ variant = 'default', loading, icon: Icon, className, children, ...props }) => (
  <button
    type="button"
    {...props}
    disabled={props.disabled || loading}
    className={cn(
      'inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-[0.8rem] font-medium transition-colors disabled:opacity-50',
      variant === 'primary' && 'bg-gradient-to-r from-secondary to-primary font-semibold text-dark hover:opacity-90',
      variant === 'default' && 'fb-btn',
      variant === 'danger' && 'border border-red-500/25 text-red-400 hover:border-red-500/45 hover:text-red-300',
      variant === 'ghost' && 'text-light/60 hover:bg-white/[0.06] hover:text-light',
      className
    )}
  >
    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon && <Icon className="h-4 w-4" />}
    {children}
  </button>
);

/** Opciones en pastillas, para conjuntos chicos (tipo, momento, frecuencia, sí/no). */
export const Choice = ({ options, value, onChange, className, disabled }) => (
  <div role="radiogroup" className={cn('flex flex-wrap gap-1.5', className)}>
    {options.map((opt) => {
      const active = opt.value === value;
      return (
        <button
          key={String(opt.value)}
          type="button"
          role="radio"
          aria-checked={active}
          disabled={disabled}
          onClick={() => onChange(opt.value)}
          className={cn(
            'rounded-xl border px-3 py-2 text-[0.78rem] font-medium transition-colors disabled:opacity-50',
            active
              ? 'border-secondary/45 bg-secondary/[0.12] text-light'
              : 'border-white/[0.1] bg-white/[0.03] text-light/60 hover:border-white/25 hover:text-light'
          )}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

/** Sí / No / Sin anotar, para campos booleanos que pueden quedar vacíos. */
export const YesNo = ({ value, onChange, disabled }) => (
  <Choice
    disabled={disabled}
    value={value === true ? 'si' : value === false ? 'no' : 'nada'}
    onChange={(v) => onChange(v === 'si' ? true : v === 'no' ? false : null)}
    options={[
      { value: 'si', label: 'Sí' },
      { value: 'no', label: 'No' },
      { value: 'nada', label: 'Sin anotar' },
    ]}
  />
);

/** Desplegable propio (reemplaza a <select>). options: [{ value, label, hint? }]. */
export const SelectMenu = ({ options, value, onChange, placeholder = 'Elige una opción', disabled }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const selected = options.find((o) => String(o.value) === String(value));

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(inputClass, 'flex items-center justify-between gap-2 text-left')}
      >
        <span className={cn('min-w-0 truncate', !selected && 'text-light/30')}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-light/40 transition-transform', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="fb-sheet absolute left-0 right-0 z-40 mt-1.5 max-h-64 overflow-y-auto rounded-xl p-1"
          >
            {options.length === 0 && (
              <li className="px-3 py-2.5 text-[0.78rem] text-light/40">No hay opciones</li>
            )}
            {options.map((opt) => {
              const active = String(opt.value) === String(value);
              return (
                <li key={String(opt.value)}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-[0.82rem] transition-colors',
                      active ? 'bg-secondary/[0.12] text-light' : 'text-light/75 hover:bg-white/[0.06] hover:text-light'
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{opt.label}</span>
                      {opt.hint && <span className="block truncate text-[0.7rem] text-light/40">{opt.hint}</span>}
                    </span>
                    {active && <Check className="h-4 w-4 shrink-0 text-secondary" />}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
};

/** Selección múltiple con pastillas marcables. options: [{ value, label }]. */
export const MultiSelect = ({ options, value = [], onChange, empty = 'No hay opciones' }) => {
  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  if (options.length === 0) return <p className="text-[0.78rem] text-light/40">{empty}</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const active = value.includes(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => toggle(opt.value)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[0.78rem] font-medium transition-colors',
              active
                ? 'border-secondary/45 bg-secondary/[0.12] text-light'
                : 'border-white/[0.1] bg-white/[0.03] text-light/60 hover:border-white/25 hover:text-light'
            )}
          >
            <span
              className={cn(
                'flex h-4 w-4 items-center justify-center rounded-[5px] border',
                active ? 'border-secondary bg-secondary text-dark' : 'border-white/25'
              )}
            >
              {active && <Check className="h-3 w-3" style={{ strokeWidth: 3 }} />}
            </span>
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};

/** Selector de mes con flechas: 'AAAA-MM'. No deja pasar del mes actual. */
export const MonthPicker = ({ value, onChange }) => {
  const isCurrent = value >= currentMonth();
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.1] bg-white/[0.03] p-1">
      <button
        type="button"
        onClick={() => onChange(shiftMonth(value, -1))}
        className="rounded-lg p-2 text-light/60 hover:bg-white/[0.06] hover:text-light"
        aria-label="Mes anterior"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="min-w-[8.5rem] text-center text-[0.82rem] font-medium capitalize text-light">
        {monthLabel(value)}
      </span>
      <button
        type="button"
        onClick={() => onChange(shiftMonth(value, 1))}
        disabled={isCurrent}
        className="rounded-lg p-2 text-light/60 hover:bg-white/[0.06] hover:text-light disabled:opacity-25 disabled:hover:bg-transparent"
        aria-label="Mes siguiente"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
};

/** Selector de año con flechas. */
export const YearPicker = ({ value, onChange, max }) => (
  <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.1] bg-white/[0.03] p-1">
    <button
      type="button"
      onClick={() => onChange(value - 1)}
      className="rounded-lg p-2 text-light/60 hover:bg-white/[0.06] hover:text-light"
      aria-label="Año anterior"
    >
      <ChevronLeft className="h-4 w-4" />
    </button>
    <span className="min-w-[4rem] text-center text-[0.82rem] font-medium text-light">{value}</span>
    <button
      type="button"
      onClick={() => onChange(value + 1)}
      disabled={max !== undefined && value >= max}
      className="rounded-lg p-2 text-light/60 hover:bg-white/[0.06] hover:text-light disabled:opacity-25"
      aria-label="Año siguiente"
    >
      <ChevronRight className="h-4 w-4" />
    </button>
  </div>
);

/**
 * Campo de fecha con el estilo del panel (calendario oscuro).
 * Safari de iPhone le pone ancho mínimo, márgenes y texto centrado propios, y lo
 * encoge si está vacío: se le quita todo eso y se fija el alto de los demás campos.
 */
export const DateInput = ({ value, onChange, ...props }) => (
  <input
    type="date"
    value={value || ''}
    onChange={(e) => onChange(e.target.value)}
    className={cn(
      inputClass,
      'h-[50px] max-w-full appearance-none text-left [color-scheme:dark] md:h-[46px]',
      '[&::-webkit-date-and-time-value]:m-0 [&::-webkit-date-and-time-value]:text-left'
    )}
    {...props}
  />
);

/** Interruptor encendido/apagado. */
export const Switch = ({ checked, onChange, disabled, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={cn(
      'relative inline-flex h-6 w-11 shrink-0 items-center before:absolute before:-inset-2 before:content-[""] rounded-full border p-0 transition-colors disabled:opacity-50',
      checked ? 'border-secondary/40 bg-secondary/70' : 'border-white/[0.12] bg-white/[0.07]'
    )}
  >
    <span
      className={cn(
        'block h-[18px] w-[18px] rounded-full bg-light transition-transform',
        checked ? 'translate-x-[22px]' : 'translate-x-[2px]'
      )}
    />
  </button>
);

/**
 * Alto que tapa el teclado del celular y alto que queda libre. El teclado no
 * encoge la página, así que sin esto taparía los botones de la hoja.
 */
const useTeclado = (open) => {
  const [teclado, setTeclado] = useState(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!open || !vv) return undefined;
    const medir = () => {
      const tapado = document.documentElement.clientHeight - vv.height - vv.offsetTop;
      // Con zoom de pellizco el área visible también se encoge, pero no es el teclado
      setTeclado(vv.scale < 1.05 && tapado > 80 ? { tapado, libre: vv.height } : null);
    };
    medir();
    vv.addEventListener('resize', medir);
    vv.addEventListener('scroll', medir);
    return () => {
      vv.removeEventListener('resize', medir);
      vv.removeEventListener('scroll', medir);
      setTeclado(null);
    };
  }, [open]);
  return teclado;
};

/**
 * Hoja flotante (formulario o detalle): bottom sheet en el celular, tarjeta
 * centrada en escritorio. Usa fb-sheet: lo que flota necesita fondo opaco.
 * Va en el <body>: dentro del layout, que tiene su propio z-index, la barra
 * inferior del celular tapaba los botones de guardar.
 */
export const Sheet = ({ open, title, description, onClose, children, footer, size = 'md' }) => {
  const teclado = useTeclado(open);

  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/75 print:hidden"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            className={cn(
              'fixed inset-x-0 bottom-0 z-[71] print:hidden sm:inset-0 sm:m-auto sm:h-fit sm:p-4',
              size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-lg'
            )}
            style={teclado ? { bottom: teclado.tapado } : undefined}
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            <div
              className="fb-sheet flex max-h-[90dvh] flex-col rounded-t-[20px] sm:rounded-[18px]"
              style={teclado ? { maxHeight: teclado.libre - 8 } : undefined}
            >
              <div className="flex shrink-0 items-start gap-3 border-b border-white/[0.07] px-5 py-4">
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-[0.9rem] font-semibold uppercase tracking-[0.12em] text-light">
                    {title}
                  </h3>
                  {description && <p className="mt-1 text-[0.75rem] leading-relaxed text-light/50">{description}</p>}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="-mr-2 -mt-2 rounded-lg p-2.5 text-light/50 hover:bg-white/[0.06] hover:text-light"
                  aria-label="Cerrar"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
              {footer && (
                <div className="flex shrink-0 gap-2 border-t border-white/[0.07] px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">{footer}</div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
};

export const Spinner = ({ className }) => (
  <div className={cn('flex justify-center py-10', className)}>
    <Loader2 className="h-6 w-6 animate-spin text-secondary" />
  </div>
);

/** Error de carga: no rompe la vista. Los 403 dicen qué hacer. */
export const ErrorBox = ({ error, onRetry }) => {
  const forbidden = isForbidden(error);
  const Icon = forbidden ? Lock : AlertTriangle;
  return (
    <div className="fb-inset flex items-start gap-3 p-4">
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', forbidden ? 'text-light/50' : 'text-red-400')} />
      <div className="min-w-0 flex-1">
        <p className="text-[0.82rem] text-light">
          {forbidden ? 'Esta parte no está habilitada para tu usuario.' : 'No se pudo cargar.'}
        </p>
        <p className="mt-1 text-[0.75rem] text-light/50">{errorMessage(error)}</p>
      </div>
      {onRetry && !forbidden && (
        <Button variant="ghost" onClick={onRetry} className="shrink-0 px-2.5 py-1.5">
          Reintentar
        </Button>
      )}
    </div>
  );
};

export const Empty = ({ icon: Icon, children }) => (
  <div className="flex flex-col items-center gap-2 py-8 text-center">
    {Icon && <Icon className="h-6 w-6 text-light/25" />}
    <p className="max-w-sm text-[0.8rem] text-light/45">{children}</p>
  </div>
);

/** Aviso en línea dentro de una tarjeta o formulario. */
export const Note = ({ icon: Icon, tone = 'muted', children, className }) => (
  <div
    className={cn(
      'flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[0.75rem] leading-relaxed',
      tone === 'bad' && 'border-red-500/30 bg-red-500/[0.08] text-red-200',
      tone === 'warn' && 'border-amber-400/25 bg-amber-400/[0.07] text-amber-100',
      tone === 'info' && 'border-secondary/25 bg-secondary/[0.06] text-light/75',
      tone === 'muted' && 'border-white/[0.08] bg-white/[0.025] text-light/55',
      className
    )}
  >
    {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0" />}
    <div className="min-w-0 flex-1">{children}</div>
  </div>
);
