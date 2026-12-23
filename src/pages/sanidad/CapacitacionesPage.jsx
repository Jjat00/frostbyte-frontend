import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Clock, GraduationCap, Pencil, Plus, Printer, Trash2, Users } from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAuthStore } from '@/stores/useAuthStore';
import { sanidadService } from '@/services/sanidad.service';
import { useSanidadList, useSanidadMutation, useSanidadResumen } from '@/hooks/useSanidad';
import { cn } from '@/lib/utils';
import {
  Badge,
  Button,
  Card,
  DateInput,
  Empty,
  ErrorBox,
  Field,
  MultiSelect,
  PageHeader,
  Sheet,
  Spinner,
  YearPicker,
  inputClass,
} from './ui';
import { useNotify } from './shared';
import { currentYear, formatDate, formatHours, num, todayISO } from './utils';

const META_DEFAULT = 10;

const SesionSheet = ({ sesion, manipuladores, onClose }) => {
  const notify = useNotify();
  const [form, setForm] = useState(null);
  const esNueva = sesion && !sesion.id;

  useEffect(() => {
    if (sesion) {
      setForm({
        tema: sesion.tema || '',
        fecha: sesion.fecha || todayISO(),
        duracion_horas: sesion.duracion_horas != null ? String(num(sesion.duracion_horas)) : '1',
        dictada_por: sesion.dictada_por || '',
        evaluacion: sesion.evaluacion || '',
        asistentes: sesion.asistentes || [],
      });
    }
  }, [sesion]);

  const guardar = useSanidadMutation((data) =>
    esNueva ? sanidadService.capacitaciones.create(data) : sanidadService.capacitaciones.update(sesion.id, data)
  );
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  // Activos, más los inactivos que ya estaban en la sesión (para no perderlos al editar)
  const opciones = useMemo(
    () =>
      manipuladores
        .filter((m) => m.activo || form?.asistentes.includes(m.id))
        .map((m) => ({ value: m.id, label: m.nombre })),
    [manipuladores, form?.asistentes]
  );

  const horas = form ? num(form.duracion_horas.replace(',', '.')) : null;
  const valido = form && form.tema.trim() && form.fecha && horas !== null && horas > 0;

  const enviar = () =>
    guardar.mutate(
      {
        tema: form.tema.trim(),
        fecha: form.fecha,
        duracion_horas: String(horas),
        dictada_por: form.dictada_por.trim(),
        evaluacion: form.evaluacion.trim(),
        asistentes: form.asistentes,
      },
      {
        onSuccess: () => {
          notify.ok(esNueva ? 'Sesión anotada' : 'Sesión guardada');
          onClose();
        },
        onError: (err) => notify.fail(err),
      }
    );

  return (
    <Sheet
      open={!!sesion}
      onClose={onClose}
      size="lg"
      title={esNueva ? 'Nueva capacitación' : 'Editar capacitación'}
      footer={
        <>
          <Button variant="ghost" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" className="flex-1" loading={guardar.isPending} disabled={!valido} onClick={enviar}>
            Guardar
          </Button>
        </>
      }
    >
      {form && (
        <>
          <Field label="Tema">
            <input
              className={inputClass}
              value={form.tema}
              onChange={(e) => set('tema', e.target.value)}
              placeholder="Lavado de manos y prácticas higiénicas"
            />
          </Field>
          <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
            <Field label="Fecha">
              <DateInput value={form.fecha} onChange={(v) => set('fecha', v)} max={todayISO()} />
            </Field>
            <Field label="Duración (horas)">
              <input
                className={inputClass}
                inputMode="decimal"
                value={form.duracion_horas}
                onChange={(e) => set('duracion_horas', e.target.value.replace(/[^0-9,.]/g, ''))}
              />
            </Field>
          </div>
          <Field label="Quién la dicta">
            <input
              className={inputClass}
              value={form.dictada_por}
              onChange={(e) => set('dictada_por', e.target.value)}
              placeholder="Nombre y entidad"
            />
          </Field>
          <Field label="Cómo se evaluó">
            <textarea
              className={cn(inputClass, 'min-h-[72px] resize-y')}
              value={form.evaluacion}
              onChange={(e) => set('evaluacion', e.target.value)}
              placeholder="Prueba escrita de 5 preguntas; todos aprobaron"
            />
          </Field>
          <Field label={`Asistentes (${form.asistentes.length})`}>
            <MultiSelect
              options={opciones}
              value={form.asistentes}
              onChange={(v) => set('asistentes', v)}
              empty="No hay manipuladores registrados. Agrégalos en Personal."
            />
          </Field>
        </>
      )}
    </Sheet>
  );
};

const CapacitacionesPage = () => {
  const { isAdmin } = useAuthStore();
  const admin = isAdmin();
  const notify = useNotify();
  const [ano, setAno] = useState(currentYear());
  const [edit, setEdit] = useState(null);
  const [borrar, setBorrar] = useState(null);

  const q = useSanidadList('capacitaciones', { ano });
  const manipQ = useSanidadList('manipuladores');
  const resumenQ = useSanidadResumen();
  const borrarMut = useSanidadMutation((id) => sanidadService.capacitaciones.remove(id));

  const sesiones = useMemo(
    () => [...(q.data || [])].sort((a, b) => (a.fecha < b.fecha ? 1 : -1)),
    [q.data]
  );
  const horas = sesiones.reduce((t, s) => t + (num(s.duracion_horas) || 0), 0);
  const meta = resumenQ.data?.capacitacion?.meta || META_DEFAULT;
  const pct = Math.min(100, (horas / meta) * 100);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <PageHeader
        title="Capacitaciones"
        description="Sesiones de formación en manipulación de alimentos. La meta es de 10 horas al año por establecimiento."
        actions={
          <Button icon={Plus} onClick={() => setEdit({})}>
            Nueva sesión
          </Button>
        }
      />

      <Card accent={horas < meta}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <YearPicker value={ano} onChange={setAno} max={currentYear()} />
          {horas >= meta ? <Badge tone="ok">Meta cumplida</Badge> : <Badge tone="warn">Faltan {formatHours(meta - horas)} h</Badge>}
        </div>
        <div className="mt-4 flex items-baseline gap-2">
          <span className="text-3xl font-semibold tabular-nums text-light">{formatHours(horas)}</span>
          <span className="text-[0.82rem] text-light/50">de {formatHours(meta)} horas en {ano}</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className={cn('h-full rounded-full', horas >= meta ? 'bg-green-400' : 'bg-gradient-to-r from-secondary to-primary')}
            style={{ width: `${pct}%` }}
          />
        </div>
      </Card>

      {q.isLoading ? (
        <Spinner />
      ) : q.error ? (
        <ErrorBox error={q.error} onRetry={q.refetch} />
      ) : sesiones.length === 0 ? (
        <Card>
          <Empty icon={GraduationCap}>No hay capacitaciones anotadas en {ano}.</Empty>
        </Card>
      ) : (
        <div className="space-y-3">
          {sesiones.map((s) => (
            <div key={s.id} className="fb-card p-4">
              <div className="flex items-start gap-3">
                <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
                <div className="min-w-0 flex-1">
                  <p className="text-[0.9rem] font-medium text-light">{s.tema}</p>
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[0.72rem] text-light/50">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" /> {formatDate(s.fecha)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {formatHours(s.duracion_horas)} h
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {s.asistentes.length}
                    </span>
                    {s.dictada_por && <span>Dicta: {s.dictada_por}</span>}
                  </p>
                  {s.evaluacion && <p className="mt-1.5 text-[0.75rem] text-light/60">Evaluación: {s.evaluacion}</p>}
                  {s.asistentes_nombres?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {s.asistentes_nombres.map((n, i) => (
                        <span key={`${n}-${i}`} className="rounded-full border border-white/[0.08] px-2 py-0.5 text-[0.68rem] text-light/60">
                          {n}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-end gap-1">
                <Link
                  to={`/sanidad/planillas/asistencia/${s.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.75rem] text-secondary hover:bg-white/[0.06]"
                >
                  <Printer className="h-4 w-4" /> Lista de asistencia
                </Link>
                {admin && (
                  <>
                    <button
                      type="button"
                      onClick={() => setEdit(s)}
                      className="rounded-lg p-2 text-light/40 hover:bg-white/[0.06] hover:text-light"
                      aria-label="Editar sesión"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setBorrar(s)}
                      className="rounded-lg p-2 text-light/40 hover:bg-red-500/10 hover:text-red-300"
                      aria-label="Borrar sesión"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cualquiera del equipo anota una sesión; editarla o borrarla es del admin */}
      <SesionSheet sesion={edit} manipuladores={manipQ.data || []} onClose={() => setEdit(null)} />
      <ConfirmDialog
        open={!!borrar}
        tone="danger"
        icon={Trash2}
        title="Borrar capacitación"
        message={borrar ? `Se borra "${borrar.tema}" del ${formatDate(borrar.fecha)} y sus horas salen del total.` : ''}
        confirmLabel="Borrar"
        loading={borrarMut.isPending}
        onCancel={() => setBorrar(null)}
        onConfirm={() =>
          borrarMut.mutate(borrar.id, {
            onSuccess: () => {
              notify.ok('Capacitación borrada');
              setBorrar(null);
            },
            onError: (err) => notify.fail(err, 'No se pudo borrar'),
          })
        }
      />
    </div>
  );
};

export default CapacitacionesPage;
