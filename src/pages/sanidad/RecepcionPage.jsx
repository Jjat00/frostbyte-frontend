import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Pencil, Printer, Truck } from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePlanillaRecepcion } from '@/hooks/useSanidad';
import { cn } from '@/lib/utils';
import { Badge, Card, Dot, Empty, ErrorBox, MonthPicker, Note, PageHeader, Spinner } from './ui';
import RecepcionSheet, { recepcionDesdeFila } from './RecepcionSheet';
import { currentMonth, dateOf, formatDate, formatTemp, monthLabel, num } from './utils';

const siNo = (v) => (v === true ? 'Sí' : v === false ? 'No' : '');

const SiNoBadge = ({ value }) =>
  value === true ? <Badge tone="ok">Sí</Badge> : value === false ? <Badge tone="bad">No</Badge> : <span className="text-light/25">-</span>;

const RecepcionPage = () => {
  const { isAdmin } = useAuthStore();
  const admin = isAdmin();
  const [params, setParams] = useSearchParams();
  const mesParam = params.get('mes');
  const mes = /^\d{4}-\d{2}$/.test(mesParam || '') ? mesParam : currentMonth();
  const setMes = (m) => setParams(m === currentMonth() ? {} : { mes: m }, { replace: true });
  const [editar, setEditar] = useState(null);
  const q = usePlanillaRecepcion(mes);
  const filas = q.data || [];
  const sinRevisar = filas.filter((f) => !f.revisado).length;

  const abrir = (f) => admin && setEditar(recepcionDesdeFila(f));

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <PageHeader
        title="Recepción"
        description="Insumos comprados en el mes y lo que se revisó al recibirlos: lote, vencimiento, INVIMA, temperatura y empaque."
        actions={
          <Link
            to={`/sanidad/planillas/recepcion?mes=${mes}`}
            className="fb-btn inline-flex items-center gap-2 px-3.5 py-2.5 text-[0.8rem]"
          >
            <Printer className="h-4 w-4" /> Planilla
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <MonthPicker value={mes} onChange={setMes} />
        {q.data &&
          (sinRevisar > 0 ? (
            <Badge tone="warn">{sinRevisar} sin revisar</Badge>
          ) : filas.length > 0 ? (
            <Badge tone="ok">Todo revisado</Badge>
          ) : null)}
      </div>

      {!admin && <Note>La revisión de cada insumo la completa el admin.</Note>}

      {q.isLoading ? (
        <Spinner />
      ) : q.error ? (
        <ErrorBox error={q.error} onRetry={q.refetch} />
      ) : filas.length === 0 ? (
        <Card>
          <Empty icon={Truck}>No hay compras registradas en {monthLabel(mes)}.</Empty>
        </Card>
      ) : (
        <>
          {/* Celular: tarjetas */}
          <div className="space-y-2 md:hidden">
            {filas.map((f) => (
              <button
                key={f.item_id}
                type="button"
                onClick={() => abrir(f)}
                disabled={!admin}
                className={cn('fb-card block w-full p-3.5 text-left', !f.revisado && 'fb-card--accent')}
              >
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.86rem] font-medium text-light">{f.insumo}</p>
                    <p className="text-[0.72rem] text-light/45">
                      {dateOf(f.fecha)}{f.fecha_estimada && ' (aprox.)'} · {num(f.cantidad)} {f.unidad}
                      {f.proveedor && ` · ${f.proveedor}`}
                    </p>
                  </div>
                  {f.revisado ? <Badge tone="ok">Revisado</Badge> : <Badge tone="warn">Sin revisar</Badge>}
                </div>
                {f.revisado && (
                  <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[0.72rem] text-light/60">
                    <span>Lote: {f.lote || '-'}</span>
                    <span>Vence: {f.fecha_vencimiento ? formatDate(f.fecha_vencimiento) : '-'}</span>
                    <span>INVIMA: {f.registro_invima || '-'}</span>
                    <span>T°: {f.temperatura_recepcion != null ? formatTemp(f.temperatura_recepcion) : '-'}</span>
                    <span>Empaque: {siNo(f.empaque_ok) || '-'}</span>
                    <span className={f.aceptado === false ? 'text-red-300' : ''}>Aceptado: {siNo(f.aceptado) || '-'}</span>
                  </div>
                )}
              </button>
            ))}
          </div>

          {/* Escritorio: tabla */}
          <Card className="hidden overflow-x-auto p-0 md:block md:p-0">
            <table className="w-full min-w-[980px] text-left text-[0.78rem]">
              <thead>
                <tr className="border-b border-white/[0.08] text-[0.68rem] uppercase tracking-wider text-light/45">
                  <th className="px-3 py-3 font-medium">Fecha</th>
                  <th className="px-3 py-3 font-medium">Insumo</th>
                  <th className="px-3 py-3 font-medium">Cantidad</th>
                  <th className="px-3 py-3 font-medium">Proveedor</th>
                  <th className="px-3 py-3 font-medium">Lote</th>
                  <th className="px-3 py-3 font-medium">Vence</th>
                  <th className="px-3 py-3 font-medium">INVIMA</th>
                  <th className="px-3 py-3 font-medium">T°</th>
                  <th className="px-3 py-3 font-medium">Empaque</th>
                  <th className="px-3 py-3 font-medium">Aceptado</th>
                  <th className="px-3 py-3 font-medium">Recibió</th>
                  <th className="px-3 py-3" />
                </tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr
                    key={f.item_id}
                    onClick={() => abrir(f)}
                    className={cn(
                      'border-b border-white/[0.05] last:border-0',
                      admin && 'cursor-pointer hover:bg-white/[0.03]',
                      !f.revisado && 'bg-amber-400/[0.04]'
                    )}
                  >
                    <td className="whitespace-nowrap px-3 py-2.5 text-light/60">{dateOf(f.fecha)}{f.fecha_estimada && ' (aprox.)'}</td>
                    <td className="px-3 py-2.5 text-light">
                      <span className="flex items-center gap-2">
                        <Dot tone={f.revisado ? 'ok' : 'warn'} />
                        {f.insumo}
                      </span>
                      {f.observaciones && <span className="mt-0.5 block pl-4 text-[0.7rem] text-light/45">{f.observaciones}</span>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-light/70">
                      {num(f.cantidad)} {f.unidad}
                    </td>
                    <td className="px-3 py-2.5 text-light/70">{f.proveedor}</td>
                    <td className="px-3 py-2.5 text-light/70">{f.lote}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-light/70">
                      {f.fecha_vencimiento ? formatDate(f.fecha_vencimiento) : ''}
                    </td>
                    <td className="px-3 py-2.5 text-light/70">{f.registro_invima}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-light/70">
                      {f.temperatura_recepcion != null ? formatTemp(f.temperatura_recepcion) : ''}
                    </td>
                    <td className="px-3 py-2.5">
                      <SiNoBadge value={f.empaque_ok} />
                    </td>
                    <td className="px-3 py-2.5">
                      <SiNoBadge value={f.aceptado} />
                    </td>
                    <td className="px-3 py-2.5 text-light/70">{f.recibido_por}</td>
                    <td className="px-3 py-2.5 text-right">
                      {admin && (
                        <span className="inline-flex items-center gap-1 text-[0.72rem] text-secondary">
                          <Pencil className="h-3.5 w-3.5" />
                          {f.revisado ? 'Editar' : 'Revisar'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}

      {admin && <RecepcionSheet target={editar} onClose={() => setEditar(null)} />}
    </div>
  );
};

export default RecepcionPage;
