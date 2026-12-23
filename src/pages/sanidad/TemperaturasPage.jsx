import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Pencil, Plus, Refrigerator, Snowflake, Thermometer, Trash2 } from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAuthStore } from '@/stores/useAuthStore';
import { sanidadService } from '@/services/sanidad.service';
import { useSanidadList, useSanidadMutation } from '@/hooks/useSanidad';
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
  SelectMenu,
  Sheet,
  Spinner,
  Switch,
  inputClass,
} from './ui';
import { AccionCorrectivaSheet, TemperaturaForm, useNotify } from './shared';
import {
  RANGO_POR_TIPO,
  TIPOS_EQUIPO,
  currentMonth,
  dateOf,
  formatTemp,
  monthLabel,
  num,
  rangoTexto,
  timeOf,
} from './utils';

const BLANK_EQUIPO = { nombre: '', tipo: 'nevera', piso: '2', temp_min: '2', temp_max: '6', activo: true };

/** Formulario de equipo de frío (solo admin). */
const EquipoSheet = ({ equipo, onClose }) => {
  const notify = useNotify();
  const [form, setForm] = useState(null);
  const open = !!equipo;
  const esNuevo = equipo && !equipo.id;

  // Se reinicia cada vez que se abre
  useEffect(() => {
    if (!equipo) return;
    setForm({
      nombre: equipo.nombre || '',
      tipo: equipo.tipo || 'nevera',
      piso: String(equipo.piso ?? '2'),
      temp_min: equipo.temp_min != null ? String(num(equipo.temp_min)) : RANGO_POR_TIPO.nevera.min,
      temp_max: equipo.temp_max != null ? String(num(equipo.temp_max)) : RANGO_POR_TIPO.nevera.max,
      activo: equipo.activo ?? true,
    });
  }, [equipo]);

  const guardar = useSanidadMutation((data) =>
    esNuevo ? sanidadService.equipos.create(data) : sanidadService.equipos.update(equipo.id, data)
  );

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const cambiarTipo = (tipo) =>
    setForm((f) => ({ ...f, tipo, temp_min: RANGO_POR_TIPO[tipo].min, temp_max: RANGO_POR_TIPO[tipo].max }));

  const min = form ? num(form.temp_min.replace(',', '.')) : null;
  const max = form ? num(form.temp_max.replace(',', '.')) : null;
  const rangoMal = min !== null && max !== null && min >= max;
  const valido = form && form.nombre.trim() && min !== null && max !== null && !rangoMal;

  const enviar = () =>
    guardar.mutate(
      {
        nombre: form.nombre.trim(),
        tipo: form.tipo,
        piso: Number(form.piso) || 0,
        temp_min: String(min),
        temp_max: String(max),
        activo: form.activo,
      },
      {
        onSuccess: () => {
          notify.ok(esNuevo ? 'Equipo agregado' : 'Equipo guardado');
          onClose();
        },
        onError: (err) => notify.fail(err),
      }
    );

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={esNuevo ? 'Nuevo equipo' : 'Editar equipo'}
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
          <Field label="Nombre">
            <input
              className={inputClass}
              value={form.nombre}
              onChange={(e) => set('nombre', e.target.value)}
              placeholder="Nevera de la barra piso 2"
            />
          </Field>
          <Field label="Tipo" hint="Al cambiar el tipo se pone el rango de la norma; puedes ajustarlo.">
            <Choice options={TIPOS_EQUIPO} value={form.tipo} onChange={cambiarTipo} />
          </Field>
          <Field label="Piso">
            <Choice
              options={[1, 2, 3].map((p) => ({ value: String(p), label: `Piso ${p}` }))}
              value={form.piso}
              onChange={(v) => set('piso', v)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Mínima (°C)">
              <input
                className={inputClass}
                inputMode="decimal"
                value={form.temp_min}
                onChange={(e) => set('temp_min', e.target.value.replace(/[^0-9,.-]/g, ''))}
              />
            </Field>
            <Field label="Máxima (°C)">
              <input
                className={inputClass}
                inputMode="decimal"
                value={form.temp_max}
                onChange={(e) => set('temp_max', e.target.value.replace(/[^0-9,.-]/g, ''))}
              />
            </Field>
          </div>
          {rangoMal && <p className="text-[0.75rem] text-red-400">La mínima tiene que ser menor que la máxima.</p>}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[0.85rem] text-light">Activo</p>
              <p className="text-[0.72rem] text-light/40">Un equipo inactivo no aparece para anotar ni en Hoy.</p>
            </div>
            <Switch checked={form.activo} onChange={(v) => set('activo', v)} label="Activo" />
          </div>
        </>
      )}
    </Sheet>
  );
};

const TemperaturasPage = () => {
  const { isAdmin } = useAuthStore();
  const admin = isAdmin();
  const notify = useNotify();
  const [mes, setMes] = useState(currentMonth());
  const [filtroEquipo, setFiltroEquipo] = useState('');
  const [editEquipo, setEditEquipo] = useState(null);
  const [accionDe, setAccionDe] = useState(null);
  const [borrar, setBorrar] = useState(null);

  const equiposQ = useSanidadList('equipos');
  const equipos = equiposQ.data || [];
  const params = { mes, ...(filtroEquipo ? { equipo: filtroEquipo } : {}) };
  const regsQ = useSanidadList('temperaturas', params);
  const registros = regsQ.data || [];

  const borrarMut = useSanidadMutation((id) => sanidadService.temperaturas.remove(id));

  const fueraCount = registros.filter((r) => r.fuera_de_rango).length;

  // Agrupar por día para que el mes se lea de un vistazo
  const porDia = useMemo(() => {
    const map = new Map();
    for (const r of registros) {
      const d = dateOf(r.registrado_en);
      if (!map.has(d)) map.set(d, []);
      map.get(d).push(r);
    }
    return [...map.entries()];
  }, [registros]);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PageHeader
        title="Temperaturas"
        description="Neveras y congeladores se miden al abrir y al cerrar. Si una se sale del rango, se anota qué se hizo."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <Card>
          <CardTitle icon={Thermometer}>Anotar</CardTitle>
          {equiposQ.error ? (
            <ErrorBox error={equiposQ.error} onRetry={equiposQ.refetch} />
          ) : (
            <TemperaturaForm compact equipos={equipos} />
          )}
        </Card>

        <Card>
          <CardTitle
            icon={Thermometer}
            right={fueraCount > 0 && <Badge tone="bad">{fueraCount} fuera de rango</Badge>}
          >
            Registros del mes
          </CardTitle>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <MonthPicker value={mes} onChange={setMes} />
            <div className="min-w-[12rem] flex-1 sm:max-w-xs">
              <SelectMenu
                value={filtroEquipo}
                onChange={setFiltroEquipo}
                options={[{ value: '', label: 'Todos los equipos' }, ...equipos.map((e) => ({ value: e.id, label: e.nombre }))]}
              />
            </div>
          </div>

          {regsQ.isLoading ? (
            <Spinner />
          ) : regsQ.error ? (
            <ErrorBox error={regsQ.error} onRetry={regsQ.refetch} />
          ) : registros.length === 0 ? (
            <Empty icon={Thermometer}>No hay temperaturas anotadas en {monthLabel(mes)}.</Empty>
          ) : (
            <div className="space-y-4">
              {porDia.map(([dia, lista]) => (
                <div key={dia}>
                  <p className="fb-eyebrow mb-1.5">{dia}</p>
                  <ul className="divide-y divide-white/[0.05] rounded-xl border border-white/[0.06]">
                    {lista.map((r) => (
                      <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5">
                        <span className="w-[4.75rem] shrink-0 whitespace-nowrap text-[0.75rem] text-light/45">{timeOf(r.registrado_en)}</span>
                        {/* En el celular el nombre va arriba, completo, con los botones al lado */}
                        <span
                          className={cn(
                            'min-w-0 flex-1 text-[0.82rem] text-light max-sm:order-first sm:truncate',
                            admin ? 'max-sm:basis-[calc(100%-5.75rem)]' : 'max-sm:basis-full'
                          )}
                        >
                          {r.equipo_nombre}
                        </span>
                        <span className="text-[0.72rem] text-light/45">{r.momento_display}</span>
                        <span
                          className={cn(
                            'w-16 text-right text-[0.85rem] max-sm:ml-auto font-semibold',
                            r.fuera_de_rango ? 'text-red-300' : 'text-light'
                          )}
                        >
                          {formatTemp(r.temperatura)}
                        </span>
                        {admin && (
                          <span className="flex items-center max-sm:order-first">
                            {r.fuera_de_rango && (
                              <button
                                type="button"
                                onClick={() => setAccionDe(r)}
                                className="rounded-lg p-1.5 text-light/40 hover:bg-white/[0.06] hover:text-light"
                                aria-label="Editar acción correctiva"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setBorrar(r)}
                              className="rounded-lg p-1.5 text-light/40 hover:bg-red-500/10 hover:text-red-300"
                              aria-label="Borrar registro"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </span>
                        )}
                        {(r.fuera_de_rango || r.quien) && (
                          <div className="w-full sm:pl-[5.5rem] text-[0.72rem] leading-relaxed">
                            {r.fuera_de_rango && (
                              <p className={r.accion_correctiva ? 'text-light/60' : 'text-red-300'}>
                                <AlertTriangle className="mr-1 inline h-3 w-3" />
                                {r.accion_correctiva || 'Fuera de rango, sin acción anotada'}
                              </p>
                            )}
                            <p className="text-light/35">
                              {r.quien}
                              {r.origen === 'whatsapp' && ' · por WhatsApp'}
                            </p>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Equipos */}
      <Card>
        <CardTitle
          icon={Refrigerator}
          right={
            admin && (
              <Button icon={Plus} className="px-3 py-2" onClick={() => setEditEquipo({ ...BLANK_EQUIPO })}>
                Equipo
              </Button>
            )
          }
          hint={admin ? 'Los rangos por defecto son de 2 a 6 °C para neveras y de -30 a -18 °C para congeladores.' : undefined}
        >
          Equipos de frío
        </CardTitle>
        {equiposQ.isLoading ? (
          <Spinner />
        ) : equipos.length === 0 ? (
          <Empty icon={Refrigerator}>
            Todavía no hay equipos. {admin ? 'Agrega las neveras y congeladores del local.' : 'Pídele al admin que los agregue.'}
          </Empty>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {equipos.map((e) => {
              const Icon = e.tipo === 'congelador' ? Snowflake : Refrigerator;
              return (
                <div key={e.id} className={cn('fb-inset flex items-center gap-3 p-3', !e.activo && 'opacity-55')}>
                  <Icon className="h-5 w-5 shrink-0 text-light/50" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.85rem] font-medium sm:truncate text-light">{e.nombre}</p>
                    <p className="text-[0.72rem] text-light/45">
                      {e.tipo_display} · piso {e.piso} · {rangoTexto(e)}
                    </p>
                  </div>
                  {!e.activo && <Badge>Inactivo</Badge>}
                  {admin && (
                    <button
                      type="button"
                      onClick={() => setEditEquipo(e)}
                      className="rounded-lg p-2 text-light/45 hover:bg-white/[0.06] hover:text-light"
                      aria-label={`Editar ${e.nombre}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {admin && <EquipoSheet equipo={editEquipo} onClose={() => setEditEquipo(null)} />}
      <AccionCorrectivaSheet registro={accionDe} onClose={() => setAccionDe(null)} />
      <ConfirmDialog
        open={!!borrar}
        tone="danger"
        icon={Trash2}
        title="Borrar registro"
        message={
          borrar
            ? `Se borra la temperatura de ${borrar.equipo_nombre} (${formatTemp(borrar.temperatura)}, ${dateOf(
                borrar.registrado_en
              )} ${timeOf(borrar.registrado_en)}). Un registro sanitario es evidencia: bórralo solo si quedó mal anotado.`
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

export default TemperaturasPage;
