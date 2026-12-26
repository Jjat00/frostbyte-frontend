import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { DollarSign, Package, ShoppingCart, Sigma } from 'lucide-react';
import { analyticsService } from '@/services/analytics.service';
import { themeColorRaw } from '@/lib/themeColors';

/**
 * Total histórico y acumulado: pedidos, productos vendidos e ingresos desde la
 * primera venta registrada. No sigue el mes elegido arriba; sí el negocio.
 * Tocar una cifra cambia lo que muestra la gráfica.
 */

const integer = (value) => Math.round(value || 0).toLocaleString('es-CO');
const money = (value) => `$${integer(value)}`;
const compact = (value) => {
  if (value >= 1e6) return `${(value / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`;
  if (value >= 1e4) return `${Math.round(value / 1e3)} mil`;
  return integer(value);
};

const METRICS = [
  { key: 'orders', label: 'Pedidos', icon: ShoppingCart, format: integer, axis: compact },
  { key: 'units', label: 'Productos vendidos', icon: Package, format: integer, axis: compact },
  { key: 'revenue', label: 'Ingresos', icon: DollarSign, format: money, axis: (v) => `$${compact(v)}` },
];

const VIEWS = [
  { key: 'accumulated', label: 'Acumulado' },
  { key: 'monthly', label: 'Por mes' },
];

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const monthLabel = (month) => {
  const [year, number] = month.split('-').map(Number);
  return `${MONTHS[number - 1]} ${String(year).slice(2)}`;
};

const longDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
};

const TotalsTooltip = ({ active, payload, metric }) => {
  const row = active && payload?.[0]?.payload;
  if (!row) return null;
  return (
    <div className="fb-sheet min-w-44 p-3">
      <p className="mb-1.5 text-xs font-bold text-light">{row.label}</p>
      {[['Ese mes', row[metric.key]], ['Acumulado', row[`accumulated_${metric.key}`]]].map(([name, value]) => (
        <p key={name} className="flex justify-between gap-5 text-xs text-gray">
          {name}
          <span className="font-semibold text-light">{metric.format(value)}</span>
        </p>
      ))}
    </div>
  );
};

const HistoricTotals = ({ business }) => {
  const [selected, setSelected] = useState('orders');
  const [view, setView] = useState('accumulated');
  const color = useMemo(() => themeColorRaw('--color-secondary') || '#06B6D4', []);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['analytics-totals', business || ''],
    queryFn: () => analyticsService.getTotals(business),
  });

  const rows = useMemo(() => (data?.data || []).map((row) => ({ ...row, label: monthLabel(row.month) })), [data]);
  const metric = METRICS.find((item) => item.key === selected);

  // Lo de este año, para leer el total con contexto. El año sale del último
  // mes que manda el servidor (hora de Colombia), no del reloj del aparato.
  const year = rows.length ? rows[rows.length - 1].month.slice(0, 4) : '';
  const thisYear = (key) => rows.filter((row) => row.month.startsWith(year)).reduce((sum, row) => sum + row[key], 0);

  const chartProps = { data: rows, margin: { top: 5, right: 8, left: 0, bottom: 0 } };
  const axes = [
    <CartesianGrid key="grid" strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />,
    <XAxis key="x" dataKey="label" tick={{ fill: '#9CA3AF', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={12} />,
    <YAxis key="y" tickFormatter={metric.axis} tick={{ fill: '#9CA3AF', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} width={58} />,
    <Tooltip key="tip" content={<TotalsTooltip metric={metric} />} cursor={{ fill: 'rgba(255,255,255,0.04)', stroke: 'rgba(255,255,255,0.12)' }} />,
  ];

  return (
    <section className="fb-card p-4 md:p-6" aria-labelledby="historic-totals-title">
      <div className="mb-4 flex items-start gap-3">
        <Sigma className="mt-0.5 h-5 w-5 flex-shrink-0 text-secondary" aria-hidden="true" />
        <div>
          <h2 id="historic-totals-title" className="text-base font-bold text-light md:text-lg">Total histórico y acumulado</h2>
          <p className="mt-0.5 text-xs text-gray">
            {data?.since
              ? `Todo lo vendido desde el ${longDate(data.since)}, la primera venta registrada. Solo cuenta lo pagado.`
              : 'Todo lo vendido desde la primera venta registrada. Solo cuenta lo pagado.'}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="h-96 animate-pulse rounded-xl bg-white/5" />
      ) : isError ? (
        <p className="fb-inset p-6 text-center text-sm text-gray">No se pudo cargar el total. Recarga la página para intentarlo otra vez.</p>
      ) : !rows.length ? (
        <p className="fb-inset p-6 text-center text-sm text-gray">Todavía no hay ventas registradas.</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {METRICS.map(({ key, label, icon: Icon, format }) => (
              <button
                key={key}
                type="button"
                aria-pressed={selected === key}
                onClick={() => setSelected(key)}
                className={`rounded-2xl border p-4 text-left transition-colors ${
                  selected === key ? 'border-secondary/50 bg-secondary/[0.08]' : 'border-white/[0.085] bg-white/[0.02] hover:border-white/20'
                }`}
              >
                <span className="flex items-center justify-between gap-2 text-sm text-gray">
                  {label}
                  <Icon className={`h-4 w-4 ${selected === key ? 'text-secondary' : 'text-gray'}`} aria-hidden="true" />
                </span>
                <span className="mt-2 block text-2xl font-bold tabular-nums text-light lg:text-3xl">{format(data.totals[key])}</span>
                <span className="mt-1 block text-xs text-gray">En {year}: {format(thisYear(key))}</span>
              </button>
            ))}
          </div>

          <div className="mb-3 mt-6 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-light">
              {metric.label}, {view === 'accumulated' ? 'acumulado mes a mes' : 'cada mes'}
            </h3>
            <div className="flex gap-2">
              {VIEWS.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={view === key}
                  onClick={() => setView(key)}
                  className={`fb-pill ${view === key ? '!border-primary/50 !text-light' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 md:h-72">
            <ResponsiveContainer width="100%" height="100%">
              {view === 'accumulated' ? (
                <AreaChart {...chartProps}>
                  {axes}
                  <Area dataKey={`accumulated_${selected}`} type="monotone" stroke={color} strokeWidth={2} fill={color} fillOpacity={0.14} activeDot={{ r: 5 }} />
                </AreaChart>
              ) : (
                <BarChart {...chartProps}>
                  {axes}
                  <Bar dataKey={selected} fill={color} radius={[4, 4, 0, 0]} maxBarSize={36} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </>
      )}
    </section>
  );
};

export default HistoricTotals;
