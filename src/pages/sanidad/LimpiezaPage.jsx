import React, { useEffect, useMemo, useState } from 'react';
import {
  Armchair,
  Bath,
  Bug,
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  ChefHat,
  Footprints,
  GlassWater,
  MessageSquarePlus,
  Package,
  Pencil,
  Plus,
  Snowflake,
  Sparkles,
  Trash2,
} from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAuthStore } from '@/stores/useAuthStore';
import { sanidadService } from '@/services/sanidad.service';
import { useSanidadList, useSanidadMutation, useSanidadResumen } from '@/hooks/useSanidad';
import { cn } from '@/lib/utils';
import {
  Badge,
  Button,
  Card,
  CardTitle,
  Choice,
  Empty,
  ErrorBox,
  Field,
  MonthPicker,
  PageHeader,
  Sheet,
  Spinner,
  Switch,
  inputClass,
} from './ui';
import { LimpiezaHechaSheet, useMarcarLimpieza, useNotify } from './shared';
import { FRECUENCIAS, currentMonth, dateOf, monthLabel, timeOf } from './utils';

const BLANK_TAREA = {
  area: '',
  nombre: '',
  procedimiento: '',
  producto: '',
  concentracion: '',
  frecuencia: 'diaria',
  orden: 0,
  activa: true,
};

const PERIODO = {
  diaria: 'hoy',
  semanal: 'esta semana',
  quincenal: 'esta quincena',
  mensual: 'este mes',
};

/** Cómo se presenta cada frecuencia: cuándo toca y cuándo vuelve a pedirse. */
const GRUPO = {
  diaria: { titulo: 'Todos los días', ayuda: 'Vuelven a pedirse cada día.' },
  semanal: { titulo: 'Cada semana', ayuda: 'Una vez entre lunes y domingo.' },
  quincenal: { titulo: 'Cada quincena', ayuda: 'Una vez del 1 al 15 y otra del 16 a fin de mes.' },
  mensual: { titulo: 'Cada mes', ayuda: 'Una vez en el mes.' },
};

/** El área es texto libre: el ícono sale de la palabra que contenga. */
const AREA_ICONOS = [
  [/fr[ií]o|nevera|congela|hielo/, Snowflake],
  [/cocina|food|freidora/, ChefHat],
  [/barra/, GlassWater],
  [/sal[oó]n|mesa/, Armchair],
  [/ba[nñ]o/, Bath],
  [/residuo|caneca|basura/, Trash2],
  [/bodega/, Package],
  [/escalera/, Footprints],
  [/plaga/, Bug],
  [/com[uú]n|pared|techo/, Building2],
];
const iconoDeArea = (area = '') => {
  const a = area.toLowerCase();
  return AREA_ICONOS.find(([re]) => re.test(a))?.[1] || Sparkles;
};

const accionClass =
  'inline-flex items-center gap-1 rounded-lg px-2 py-2.5 text-[0.72rem] text-light/45 md:py-1.5 hover:bg-white/[0.06] hover:text-light';

/** Una tarea: qué limpiar en negrilla, dónde y con qué debajo, y el botón para marcarla. */
const FilaTarea = ({ tarea: t, admin, conResumen, enCurso, onMarcar, onNota, onEditar }) => {
  const Icono = iconoDeArea(t.area);
  const hecha = t.activa && conResumen && !t.pendiente;
  return (
    <li
      className={cn(
        'fb-inset flex gap-3 px-3 py-3',
        hecha && 'opacity-60',
        !t.activa && 'opacity-50'
      )}
    >
      <span
        className={cn(
          'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
          hecha ? 'bg-green-500/10 text-green-400' : 'bg-white/[0.05] text-light/70'
        )}
      >
        {hecha ? <CheckCircle2 className="h-[1.15rem] w-[1.15rem]" /> : <Icono className="h-[1.15rem] w-[1.15rem]" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start gap-2">
          <div className="min-w-0 flex-1 basis-32">
            <p className={cn('text-[0.92rem] leading-snug', hecha ? 'text-light/70' : 'font-semibold text-light')}>
              {t.nombre}
            </p>
            <p className="mt-0.5 text-[0.74rem] text-light/50">
              <span className="font-medium text-light/75">{t.area}</span>
              {t.producto && (
                <>
                  {' · con '}
                  <span className="font-medium text-light/75">{t.producto}</span>
                </>
              )}
              {t.concentracion && <>{t.producto ? ' a ' : ' · '}{t.concentracion}</>}
            </p>
          </div>
          {/* Sin resumen no se sabe si está hecha, pero siempre se puede marcar. */}
          {t.activa && (
            hecha ? (
              <Badge tone="ok">Hecha {PERIODO[t.frecuencia]}</Badge>
            ) : (
              <Button
                icon={Check}
                variant="primary"
                className="shrink-0 px-3.5 py-2.5 md:py-2"
                loading={enCurso === t.id}
                onClick={() => onMarcar(t)}
              >
                Hecho
              </Button>
            )
          )}
          {!t.activa && <Badge>Inactiva</Badge>}
        </div>
        {t.procedimiento && !hecha && (
          <p className="mt-1.5 text-[0.74rem] leading-relaxed text-light/55">{t.procedimiento}</p>
        )}
        <div className="-ml-2 mt-1.5 flex flex-wrap items-center gap-0.5">
          {t.activa && (
            <button type="button" onClick={() => onNota(t)} className={accionClass}>
              <MessageSquarePlus className="h-3.5 w-3.5" />
              {hecha ? 'Anotar otra vez' : 'Hecho con nota'}
            </button>
          )}
          {admin && (
            <button type="button" onClick={() => onEditar(t)} className={accionClass}>
              <Pencil className="h-3.5 w-3.5" />
              Editar
            </button>
          )}
        </div>
      </div>
    </li>
  );
};

/** Un bloque por frecuencia, con cuántas van hechas. */
const GrupoFrecuencia = ({ grupo, conResumen, ...fila }) => {
  const total = grupo.tareas.length;
  const hechas = grupo.key === 'inactivas' ? null : grupo.tareas.filter((t) => !t.pendiente).length;
  return (
    <section>
      <div className="mb-2.5 flex items-end justify-between gap-3">
        <div>
          <h3 className="text-[1rem] font-semibold text-light">{grupo.titulo}</h3>
          <p className="text-[0.72rem] text-light/45">{grupo.ayuda}</p>
        </div>
        {conResumen && hechas !== null && (
          <span className={cn('text-[0.78rem] font-medium', hechas === total ? 'text-green-400' : 'text-light/60')}>
            {hechas} de {total} hechas
          </span>
        )}
      </div>
      {conResumen && hechas !== null && (
        <div className="mb-3 h-1 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className={cn('h-full rounded-full transition-all', hechas === total ? 'bg-green-400' : 'bg-secondary')}
            style={{ width: `${total ? (hechas / total) * 100 : 0}%` }}
          />
        </div>
      )}
      <ul className="grid gap-2 lg:grid-cols-2">
        {grupo.tareas.map((t) => (
          <FilaTarea key={t.id} tarea={t} conResumen={conResumen} {...fila} />
        ))}
      </ul>
    </section>
  );
};

/** Crear o editar una tarea del plan de limpieza (solo admin). */
const TareaSheet = ({ tarea, areas, onClose }) => {
  const notify = useNotify();
  const [form, setForm] = useState(BLANK_TAREA);
  const esNueva = tarea && !tarea.id;

  useEffect(() => {
    if (tarea) setForm({ ...BLANK_TAREA, ...tarea });
  }, [tarea]);

  const guardar = useSanidadMutation((data) =>
    esNueva ? sanidadService.tareas.create(data) : sanidadService.tareas.update(tarea.id, data)
  );
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const valido = form.area.trim() && form.nombre.trim();

  const enviar = () =>
    guardar.mutate(
      {
        area: form.area.trim(),
        nombre: form.nombre.trim(),
        procedimiento: form.procedimiento.trim(),
        producto: form.producto.trim(),
        concentracion: form.concentracion.trim(),
        frecuencia: form.frecuencia,
        orden: Number(form.orden) || 0,
        activa: form.activa,
      },
      {
        onSuccess: () => {
          notify.ok(esNueva ? 'Tarea creada' : 'Tarea guardada');
          onClose();
        },
        onError: (err) => notify.fail(err),
      }
    );

  return (
    <Sheet
      open={!!tarea}
      onClose={onClose}
      size="lg"
      title={esNueva ? 'Nueva tarea de limpieza' : 'Editar tarea'}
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
      <Field label="Área">
        <input
          className={inputClass}
          value={form.area}
          onChange={(e) => set('area', e.target.value)}
          placeholder="Barra piso 2"
        />
        {areas.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {areas.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => set('area', a)}
                className={cn(
                  'fb-pill px-2.5 py-2.5 md:py-1',
                  form.area === a && 'border-secondary/45 text-light'
                )}
              >
                {a}
              </button>
            ))}
          </div>
        )}
      </Field>
      <Field label="Qué se limpia">
        <input
          className={inputClass}
          value={form.nombre}
          onChange={(e) => set('nombre', e.target.value)}
          placeholder="Mesones y superficies de preparación"
        />
      </Field>
      <Field label="Procedimiento">
        <textarea
          className={cn(inputClass, 'min-h-[90px] resize-y')}
          value={form.procedimiento}
          onChange={(e) => set('procedimiento', e.target.value)}
          placeholder="Retirar residuos, lavar con jabón, enjuagar, desinfectar y dejar secar"
        />
      </Field>
      <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
        <Field label="Producto">
          <input
            className={inputClass}
            value={form.producto}
            onChange={(e) => set('producto', e.target.value)}
            placeholder="Hipoclorito de sodio"
          />
        </Field>
        <Field label="Concentración">
          <input
            className={inputClass}
            value={form.concentracion}
            onChange={(e) => set('concentracion', e.target.value)}
            placeholder="200 ppm"
          />
        </Field>
      </div>
      <Field label="Frecuencia">
        <Choice options={FRECUENCIAS} value={form.frecuencia} onChange={(v) => set('frecuencia', v)} />
      </Field>
      <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
        <Field label="Orden" hint="Las de número menor salen primero.">
          <input
            className={inputClass}
            inputMode="numeric"
            value={form.orden}
            onChange={(e) => set('orden', e.target.value.replace(/\D/g, ''))}
          />
        </Field>
        <div className="flex items-center justify-between gap-3 sm:pt-6">
          <div>
            <p className="text-[0.85rem] text-light">Activa</p>
            <p className="text-[0.72rem] text-light/40">Una tarea inactiva no se pide ni sale en Hoy.</p>
          </div>
          <Switch checked={form.activa} onChange={(v) => set('activa', v)} label="Activa" />
        </div>
      </div>
    </Sheet>
  );
};

const LimpiezaPage = () => {
  const { isAdmin } = useAuthStore();
  const admin = isAdmin();
  const notify = useNotify();
  const [mes, setMes] = useState(currentMonth());
  const [editTarea, setEditTarea] = useState(null);
  const [conNota, setConNota] = useState(null);
  const [borrar, setBorrar] = useState(null);
  const { marcar, enCurso } = useMarcarLimpieza();

  const tareasQ = useSanidadList('tareas');
  const resumenQ = useSanidadResumen();
  const regsQ = useSanidadList('limpiezas', { mes });
  const borrarMut = useSanidadMutation((id) => sanidadService.limpiezas.remove(id));

  const tareas = tareasQ.data || [];
  const pendientes = useMemo(
    () => new Set((resumenQ.data?.limpieza_pendiente || []).map((t) => t.id)),
    [resumenQ.data]
  );

  const visibles = admin ? tareas : tareas.filter((t) => t.activa);
  const grupos = useMemo(() => {
    const ordenadas = [...visibles].sort((a, b) => a.orden - b.orden);
    const activas = ordenadas.filter((t) => t.activa);
    const lista = FRECUENCIAS.map(({ value }) => {
      const tareasG = activas
        .filter((t) => t.frecuencia === value)
        .map((t) => ({ ...t, pendiente: pendientes.has(t.id) }));
      // Lo que falta primero; lo hecho baja.
      tareasG.sort((a, b) => Number(b.pendiente) - Number(a.pendiente));
      return { key: value, ...GRUPO[value], tareas: tareasG };
    }).filter((g) => g.tareas.length > 0);
    const inactivas = ordenadas.filter((t) => !t.activa);
    if (inactivas.length) {
      lista.push({ key: 'inactivas', titulo: 'Inactivas', ayuda: 'No se piden ni salen en Hoy.', tareas: inactivas });
    }
    return lista;
  }, [visibles, pendientes]);
  const areas = useMemo(() => [...new Set(tareas.map((t) => t.area))], [tareas]);

  const registros = regsQ.data || [];
  const pendientesCount = visibles.filter((t) => t.activa && pendientes.has(t.id)).length;

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PageHeader
        title="Limpieza"
        description="El plan de limpieza y desinfección por área. Marca cada tarea cuando quede hecha."
        actions={
          admin && (
            <Button icon={Plus} onClick={() => setEditTarea({ ...BLANK_TAREA })}>
              Nueva tarea
            </Button>
          )
        }
      />

      <Card>
        <CardTitle
          icon={Sparkles}
          right={
            resumenQ.data &&
            (pendientesCount === 0 ? (
              <Badge tone="ok">Todo hecho</Badge>
            ) : (
              <Badge tone="warn">{pendientesCount} por hacer</Badge>
            ))
          }
        >
          Tareas
        </CardTitle>
        {tareasQ.isLoading ? (
          <Spinner />
        ) : tareasQ.error ? (
          <ErrorBox error={tareasQ.error} onRetry={tareasQ.refetch} />
        ) : grupos.length === 0 ? (
          <Empty icon={Sparkles}>
            No hay tareas de limpieza. {admin ? 'Crea el plan con "Nueva tarea".' : 'Pídele al admin que cree el plan.'}
          </Empty>
        ) : (
          <div className="space-y-6">
            {grupos.map((g) => (
              <GrupoFrecuencia
                key={g.key}
                grupo={g}
                admin={admin}
                conResumen={!!resumenQ.data}
                enCurso={enCurso}
                onMarcar={marcar}
                onNota={setConNota}
                onEditar={setEditTarea}
              />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <CardTitle icon={ClipboardList} right={<Badge>{registros.length}</Badge>}>
          Historial del mes
        </CardTitle>
        <div className="mb-4">
          <MonthPicker value={mes} onChange={setMes} />
        </div>
        {regsQ.isLoading ? (
          <Spinner />
        ) : regsQ.error ? (
          <ErrorBox error={regsQ.error} onRetry={regsQ.refetch} />
        ) : registros.length === 0 ? (
          <Empty icon={ClipboardList}>No hay limpiezas anotadas en {monthLabel(mes)}.</Empty>
        ) : (
          <ul className="divide-y divide-white/[0.05] rounded-xl border border-white/[0.06]">
            {registros.map((r) => (
              <li key={r.id} className="flex items-start gap-3 px-3 py-2.5">
                <div className="w-[5.5rem] shrink-0 text-[0.72rem] leading-snug text-light/45">
                  <p>{dateOf(r.hecho_en)}</p>
                  <p className="whitespace-nowrap">{timeOf(r.hecho_en)}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.82rem] text-light">{r.tarea_nombre}</p>
                  <p className="text-[0.7rem] text-light/45">
                    {r.area} · {r.quien}
                    {r.origen === 'whatsapp' && ' · por WhatsApp'}
                  </p>
                  {r.observaciones && <p className="mt-1 text-[0.74rem] text-light/65">{r.observaciones}</p>}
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
      </Card>

      {admin && <TareaSheet tarea={editTarea} areas={areas} onClose={() => setEditTarea(null)} />}
      <LimpiezaHechaSheet tarea={conNota} onClose={() => setConNota(null)} />
      <ConfirmDialog
        open={!!borrar}
        tone="danger"
        icon={Trash2}
        title="Borrar registro"
        message={
          borrar
            ? `Se borra "${borrar.tarea_nombre}" del ${dateOf(borrar.hecho_en)}. Bórralo solo si quedó mal anotado.`
            : ''
        }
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

export default LimpiezaPage;
