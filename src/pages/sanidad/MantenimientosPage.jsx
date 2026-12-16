import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ClipboardEdit, History, Settings2, Trash2, Wrench } from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAuthStore } from '@/stores/useAuthStore';
import { sanidadService } from '@/services/sanidad.service';
import { useSanidadList, useSanidadMutation, useSanidadResumen } from '@/hooks/useSanidad';
import { cn } from '@/lib/utils';
import {
  Badge,
  Button,
  DateInput,
  Dot,
  Empty,
  ErrorBox,
  Field,
  Note,
  PageHeader,
  Sheet,
  Spinner,
  Switch,
  inputClass,
} from './ui';
import { useNotify } from './shared';
import { AVISO_DIAS, ESTADO_MANT, daysUntil, formatDate, todayISO } from './utils';

/** El mismo criterio de la API, por si el resumen aún no cargó. */
const estadoLocal = (m) => {
  if (!m.proxima_fecha) return 'sin_registro';
  const d = daysUntil(m.proxima_fecha);
  if (d < 0) return 'vencido';
  if (d <= Math.min(AVISO_DIAS, Math.floor(m.frecuencia_dias / 3) || 1)) return 'proximo';
  return 'al_dia';
};

const cadaCuanto = (dias) => {
  if (!dias) return '';
  if (dias % 365 === 0) return dias === 365 ? 'cada año' : `cada ${dias / 365} años`;
  if (dias % 30 === 0) return dias === 30 ? 'cada mes' : `cada ${dias / 30} meses`;
  return `cada ${dias} días`;
};

const RegistroSheet = ({ mant, onClose }) => {
  const notify = useNotify();
  const [form, setForm] = useState({ fecha: todayISO(), realizado_por: '', detalle: '' });
  useEffect(() => {
    if (mant) setForm({ fecha: todayISO(), realizado_por: '', detalle: '' });
  }, [mant]);
  const crear = useSanidadMutation(sanidadService.registrosMantenimiento.create);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const enviar = () =>
    crear.mutate(
      { mantenimiento: mant.id, fecha: form.fecha, realizado_por: form.realizado_por.trim(), detalle: form.detalle.trim() },
      {
        onSuccess: () => {
          notify.ok('Mantenimiento registrado', mant.nombre);
          onClose();
        },
        onError: (err) => notify.fail(err),
      }
    );

  return (
    <Sheet
      open={!!mant}
      onClose={onClose}
      title="Registrar mantenimiento"
      description={mant?.nombre}
      footer={
        <>
          <Button variant="ghost" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            loading={crear.isPending}
            disabled={!form.fecha || !form.realizado_por.trim()}
            onClick={enviar}
          >
            Registrar
          </Button>
        </>
      }
    >
      <Field label="Fecha en que se hizo">
        <DateInput value={form.fecha} onChange={(v) => set('fecha', v)} max={todayISO()} />
      </Field>
      <Field label="Persona o empresa">
        <input
          className={inputClass}
          value={form.realizado_por}
          onChange={(e) => set('realizado_por', e.target.value)}
          placeholder="Fumigaciones del Sur S.A.S."
        />
      </Field>
      <Field label="Detalle">
        <textarea
          className={cn(inputClass, 'min-h-[84px] resize-y')}
          value={form.detalle}
          onChange={(e) => set('detalle', e.target.value)}
          placeholder="Qué se hizo, certificado n.º, productos usados"
        />
      </Field>
      <Note>El certificado o la factura en papel van a la carpeta física de Sanidad.</Note>
    </Sheet>
  );
};

const ConfigSheet = ({ mant, onClose }) => {
  const notify = useNotify();
  const [form, setForm] = useState(null);
  useEffect(() => {
    if (mant)
      setForm({
        nombre: mant.nombre,
        descripcion: mant.descripcion || '',
        frecuencia_dias: String(mant.frecuencia_dias),
        activo: mant.activo,
      });
  }, [mant]);
  const guardar = useSanidadMutation((data) => sanidadService.mantenimientos.update(mant.id, data));
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const dias = form ? Number(form.frecuencia_dias) : 0;

  const enviar = () =>
    guardar.mutate(
      { nombre: form.nombre.trim(), descripcion: form.descripcion.trim(), frecuencia_dias: dias, activo: form.activo },
      {
        onSuccess: () => {
          notify.ok('Mantenimiento guardado');
          onClose();
        },
        onError: (err) => notify.fail(err),
      }
    );

  return (
    <Sheet
      open={!!mant}
      onClose={onClose}
      title="Configurar mantenimiento"
      footer={
        <>
          <Button variant="ghost" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            loading={guardar.isPending}
            disabled={!form?.nombre.trim() || !(dias > 0)}
            onClick={enviar}
          >
            Guardar
          </Button>
        </>
      }
    >
      {form && (
        <>
          <Field label="Nombre">
            <input className={inputClass} value={form.nombre} onChange={(e) => set('nombre', e.target.value)} />
          </Field>
          <Field label="Descripción">
            <textarea
              className={cn(inputClass, 'min-h-[72px] resize-y')}
              value={form.descripcion}
              onChange={(e) => set('descripcion', e.target.value)}
            />
          </Field>
          <Field label="Frecuencia en días" hint={dias > 0 ? `Se repite ${cadaCuanto(dias)}.` : 'Escribe cuántos días.'}>
            <input
              className={inputClass}
              inputMode="numeric"
              value={form.frecuencia_dias}
              onChange={(e) => set('frecuencia_dias', e.target.value.replace(/\D/g, ''))}
            />
          </Field>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[0.85rem] text-light">Activo</p>
              <p className="text-[0.72rem] text-light/40">Si no aplica al local, apágalo y deja de avisar.</p>
            </div>
            <Switch checked={form.activo} onChange={(v) => set('activo', v)} label="Activo" />
          </div>
        </>
      )}
    </Sheet>
  );
};

const MantenimientosPage = () => {
  const { isAdmin } = useAuthStore();
  const admin = isAdmin();
  const notify = useNotify();
  const [registrar, setRegistrar] = useState(null);
  const [config, setConfig] = useState(null);
  const [abierto, setAbierto] = useState(null);
  const [borrar, setBorrar] = useState(null);

  const q = useSanidadList('mantenimientos');
  const regsQ = useSanidadList('mantenimientos-registros');
  const resumenQ = useSanidadResumen();
  const borrarMut = useSanidadMutation((id) => sanidadService.registrosMantenimiento.remove(id));

  const estados = useMemo(() => {
    const map = {};
    for (const m of resumenQ.data?.mantenimientos || []) map[m.id] = m.estado;
    return map;
  }, [resumenQ.data]);

  const historial = useMemo(() => {
    const map = {};
    for (const r of regsQ.data || []) (map[r.mantenimiento] ||= []).push(r);
    for (const k of Object.keys(map)) map[k].sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
    return map;
  }, [regsQ.data]);

  const lista = (q.data || []).filter((m) => admin || m.activo);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <PageHeader
        title="Mantenimientos"
        description="Tanque de agua, control de plagas, extintores y demás. Cada uno con su último registro y la próxima fecha."
      />
      {!admin && <Note>Los mantenimientos los registra el admin cuando llega el certificado.</Note>}

      {q.isLoading ? (
        <Spinner />
      ) : q.error ? (
        <ErrorBox error={q.error} onRetry={q.refetch} />
      ) : lista.length === 0 ? (
        <Empty icon={Wrench}>No hay mantenimientos configurados.</Empty>
      ) : (
        <div className="space-y-3">
          {lista.map((m) => {
            const est = ESTADO_MANT[m.activo ? estados[m.id] || estadoLocal(m) : 'sin_registro'];
            const hist = historial[m.id] || [];
            return (
              <div key={m.id} className={cn('fb-card p-4', !m.activo && 'opacity-55')}>
                <div className="flex items-start gap-3">
                  <Wrench className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[0.9rem] font-medium text-light">{m.nombre}</p>
                      {m.activo ? <Badge tone={est.tone}>{est.label}</Badge> : <Badge>Inactivo</Badge>}
                    </div>
                    {m.descripcion && <p className="mt-0.5 text-[0.74rem] text-light/50">{m.descripcion}</p>}
                    <div className="mt-2 grid gap-2 text-[0.75rem] sm:grid-cols-3">
                      <div>
                        <p className="fb-eyebrow">Frecuencia</p>
                        <p className="mt-0.5 text-light/80">{cadaCuanto(m.frecuencia_dias)}</p>
                      </div>
                      <div>
                        <p className="fb-eyebrow">Último</p>
                        <p className="mt-0.5 text-light/80">
                          {m.ultimo ? `${formatDate(m.ultimo.fecha)} · ${m.ultimo.realizado_por}` : 'Sin registro'}
                        </p>
                      </div>
                      <div>
                        <p className="fb-eyebrow">Próximo</p>
                        <p className={cn('mt-0.5 flex items-center gap-1.5', est.tone === 'bad' ? 'text-red-300' : 'text-light/80')}>
                          {m.proxima_fecha ? (
                            <>
                              <Dot tone={est.tone} /> {formatDate(m.proxima_fecha)}
                            </>
                          ) : (
                            'Cuando se registre el primero'
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAbierto(abierto === m.id ? null : m.id)}
                    className="mr-auto inline-flex items-center gap-1.5 rounded-lg px-1 py-2 text-[0.75rem] text-light/55 hover:text-light"
                  >
                    <History className="h-4 w-4" />
                    Historial ({hist.length})
                    <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', abierto === m.id && 'rotate-180')} />
                  </button>
                  {admin && (
                    <>
                      <button
                        type="button"
                        onClick={() => setConfig(m)}
                        className="rounded-lg p-2 text-light/40 hover:bg-white/[0.06] hover:text-light"
                        aria-label="Configurar"
                        title="Configurar"
                      >
                        <Settings2 className="h-4 w-4" />
                      </button>
                      {m.activo && (
                        <Button icon={ClipboardEdit} className="px-3 py-2" onClick={() => setRegistrar(m)}>
                          Registrar
                        </Button>
                      )}
                    </>
                  )}
                </div>

                {abierto === m.id && (
                  <ul className="mt-2 space-y-1.5">
                    {hist.length === 0 && <li className="text-[0.75rem] text-light/40">Aún no hay registros.</li>}
                    {hist.map((r) => (
                      <li key={r.id} className="fb-inset flex items-start gap-2 px-3 py-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="text-[0.8rem] text-light">
                            {formatDate(r.fecha)} · {r.realizado_por}
                          </p>
                          {r.detalle && <p className="mt-0.5 text-[0.72rem] text-light/55">{r.detalle}</p>}
                        </div>
                        {admin && (
                          <button
                            type="button"
                            onClick={() => setBorrar(r)}
                            className="rounded-lg p-1.5 text-light/40 hover:bg-red-500/10 hover:text-red-300"
                            aria-label="Borrar registro"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {admin && (
        <>
          <RegistroSheet mant={registrar} onClose={() => setRegistrar(null)} />
          <ConfigSheet mant={config} onClose={() => setConfig(null)} />
        </>
      )}
      <ConfirmDialog
        open={!!borrar}
        tone="danger"
        icon={Trash2}
        title="Borrar registro"
        message={borrar ? `Se borra el registro del ${formatDate(borrar.fecha)} (${borrar.realizado_por}).` : ''}
        confirmLabel="Borrar"
        loading={borrarMut.isPending}
        onCancel={() => setBorrar(null)}
        onConfirm={() =>
          borrarMut.mutate(borrar.id, {
            onSuccess: () => {
              notify.ok('Registro borrado');
              setBorrar(null);
            },
            onError: (err) => notify.fail(err, 'No se pudo borrar'),
          })
        }
      />
    </div>
  );
};

export default MantenimientosPage;
