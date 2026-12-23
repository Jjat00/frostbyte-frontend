import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarX,
  Check,
  CheckCircle2,
  GraduationCap,
  MessageSquarePlus,
  PackageX,
  Plus,
  Sparkles,
  Thermometer,
  Users,
  Wrench,
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSanidadList, useSanidadResumen } from '@/hooks/useSanidad';
import { cn } from '@/lib/utils';
import { Badge, Button, Card, CardTitle, Dot, ErrorBox, Note, PageHeader, Sheet, Spinner } from './ui';
import { AccionCorrectivaSheet, LimpiezaHechaSheet, TemperaturaForm, useMarcarLimpieza } from './shared';
import {
  ESTADO_DOC,
  ESTADO_MANT,
  TZ,
  daysUntil,
  formatDate,
  formatDateTime,
  formatHours,
  formatTemp,
} from './utils';

// La jornada va de 6 a. m. a 6 a. m.: a la 1 a. m. sigue siendo la de anoche.
const hoyLargo = (jornada) => {
  const fecha = jornada ? new Date(`${jornada}T12:00:00-05:00`) : new Date();
  const s = new Intl.DateTimeFormat('es-CO', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(
    fecha
  );
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const Chip = ({ done, children }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.7rem] font-medium',
      done ? 'border-green-500/30 bg-green-500/10 text-green-300' : 'border-red-500/35 bg-red-500/10 text-red-300'
    )}
  >
    {done ? <Check className="h-3 w-3" style={{ strokeWidth: 2.5 }} /> : <Dot tone="bad" />}
    {children}
  </span>
);

const AlDia = ({ children }) => (
  <p className="flex items-center gap-2 text-[0.8rem] text-green-300/90">
    <CheckCircle2 className="h-4 w-4" /> {children}
  </p>
);

/** Cuánto falta para una fecha, en palabras. */
const cuandoVence = (iso) => {
  const d = daysUntil(iso);
  if (d === null) return '';
  if (d < 0) return `venció hace ${-d} ${-d === 1 ? 'día' : 'días'}`;
  if (d === 0) return 'vence hoy';
  return `vence en ${d} ${d === 1 ? 'día' : 'días'}`;
};

const HoyPage = () => {
  const { isAdmin } = useAuthStore();
  const admin = isAdmin();
  const { data, isLoading, error, refetch } = useSanidadResumen();
  const { data: equipos = [] } = useSanidadList('equipos');

  const [anotar, setAnotar] = useState(null); // { equipoId, momento }
  const [accionDe, setAccionDe] = useState(null);
  const [limpiezaNota, setLimpiezaNota] = useState(null);
  const [tardia, setTardia] = useState(null); // { tarea, fecha }
  const { marcar, enCurso } = useMarcarLimpieza();
  const { data: tareas = [] } = useSanidadList('tareas');
  const { data: manipuladores } = useSanidadList('manipuladores');
  const sinPersonal = Array.isArray(manipuladores) && !manipuladores.some((m) => m.activo);

  const r = data || {};
  const temps = r.temperaturas_hoy || [];
  const fuera = r.fuera_de_rango_sin_accion || [];
  const limpieza = r.limpieza_pendiente || [];
  const personal = r.personal || [];
  const mants = (r.mantenimientos || []).filter((m) => m.estado !== 'al_dia');
  const insumos = r.insumos_por_vencer || [];
  const cap = r.capacitacion;
  const atrasoTemps = r.atrasos?.temperaturas || [];
  const atrasoLimpieza = r.atrasos?.limpieza || [];

  const faltanTemps = temps.reduce((n, t) => n + (t.apertura ? 0 : 1) + (t.cierre ? 0 : 1), 0);
  const pendientes =
    faltanTemps + fuera.length + limpieza.length + personal.length + mants.length + insumos.length;

  const limpiezaPorArea = useMemo(() => {
    const map = new Map();
    for (const t of limpieza) {
      if (!map.has(t.area)) map.set(t.area, []);
      map.get(t.area).push(t);
    }
    return [...map.entries()];
  }, [limpieza]);

  // El resumen trae la tarea en corto; la hoja muestra el procedimiento completo.
  const tareaCompleta = (t) => tareas.find((x) => x.id === t.id) || t;

  if (isLoading) return <Spinner />;
  if (error) {
    return (
      <>
        <PageHeader title="Hoy" />
        <ErrorBox error={error} onRetry={refetch} />
      </>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Hoy"
        description={hoyLargo(data?.jornada)}
        actions={
          pendientes === 0 ? (
            <Badge tone="ok">Todo al día</Badge>
          ) : (
            <Badge tone="warn">
              {pendientes} {pendientes === 1 ? 'pendiente' : 'pendientes'}
            </Badge>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Temperaturas de hoy */}
        <Card accent={faltanTemps > 0} className="lg:col-span-2">
          <CardTitle
            icon={Thermometer}
            right={
              <Link to="/sanidad/temperaturas" className="-my-2.5 shrink-0 py-2.5 text-[0.75rem] text-secondary hover:underline">
                Ver mes
              </Link>
            }
            hint="Cada equipo se mide al abrir y al cerrar."
          >
            Temperaturas de hoy
          </CardTitle>
          {temps.length === 0 ? (
            <Note>
              No hay equipos de frío activos.{' '}
              {admin ? 'Agrégalos en Temperaturas.' : 'Pídele al admin que los agregue.'}
            </Note>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {temps.map((t) => {
                const falta = !t.apertura ? 'apertura' : !t.cierre ? 'cierre' : 'otro';
                return (
                  <li key={t.equipo_id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1 basis-40">
                      <p className="text-[0.88rem] font-medium sm:truncate text-light">{t.equipo}</p>
                      <p className="text-[0.72rem] text-light/45">
                        {t.ultima !== null && t.ultima !== undefined
                          ? `Última hoy: ${formatTemp(t.ultima)}`
                          : 'Sin medir hoy'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Chip done={t.apertura}>Al abrir</Chip>
                      <Chip done={t.cierre}>Al cerrar</Chip>
                    </div>
                    <Button
                      variant={t.apertura && t.cierre ? 'ghost' : 'default'}
                      icon={Plus}
                      className="px-3 py-2"
                      onClick={() => setAnotar({ equipoId: t.equipo_id, momento: falta })}
                    >
                      Anotar
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Lo que quedó sin anotar en las últimas jornadas */}
        {(atrasoTemps.length > 0 || atrasoLimpieza.length > 0) && (
          <Card accent className="lg:col-span-2">
            <CardTitle
              icon={CalendarX}
              hint="Jornadas anteriores (hasta 7 días) en que el local abrió y algo quedó sin anotar. En la planilla del mes se ven como huecos."
            >
              Quedó sin anotar
            </CardTitle>
            {atrasoTemps.length > 0 && (
              <>
                <ul className="divide-y divide-white/[0.06]">
                  {atrasoTemps.map((f) => (
                    <li key={`${f.jornada}-${f.equipo_id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 first:pt-0">
                      <span className="w-24 shrink-0 text-[0.75rem] text-light/50">{formatDate(f.jornada)}</span>
                      <span className="min-w-0 flex-1 basis-40 text-[0.85rem] text-light">{f.equipo}</span>
                      <span className="text-[0.75rem] text-amber-200/80">
                        Faltó {f.faltan.map((m) => (m === 'apertura' ? 'al abrir' : 'al cerrar')).join(' y ')}
                      </span>
                    </li>
                  ))}
                </ul>
                <Note className="mt-2">
                  Una temperatura no se puede medir después: esos huecos quedan así. Lo que sirve es que no se repitan.
                </Note>
              </>
            )}
            {atrasoLimpieza.length > 0 && (
              <ul className={cn('divide-y divide-white/[0.06]', atrasoTemps.length > 0 && 'mt-4 border-t border-white/[0.06] pt-3')}>
                {atrasoLimpieza.map((f) => (
                  <li key={`${f.tarea_id}-${f.desde}`} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5 first:pt-0">
                    <span className="w-24 shrink-0 text-[0.75rem] text-light/50">
                      {f.desde === f.hasta ? formatDate(f.desde) : `${formatDate(f.desde)} al ${formatDate(f.hasta)}`}
                    </span>
                    <span className="min-w-0 flex-1 basis-40 text-[0.85rem] text-light">
                      {f.area}: {f.nombre}
                    </span>
                    <Button
                      variant="ghost"
                      className="ml-auto px-3 py-2.5 text-[0.78rem] md:py-1.5"
                      onClick={() => setTardia({ tarea: tareaCompleta({ id: f.tarea_id, area: f.area, nombre: f.nombre }), fecha: f.hasta })}
                    >
                      Sí se hizo
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}

        {/* Fuera de rango sin acción */}
        {fuera.length > 0 && (
          <Card accent className="lg:col-span-2">
            <CardTitle
              icon={AlertTriangle}
              hint="Temperaturas de los últimos 7 días que se salieron del rango y no dicen qué se hizo."
            >
              Fuera de rango sin acción
            </CardTitle>
            <ul className="divide-y divide-white/[0.06]">
              {fuera.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.85rem] text-light">
                      {f.equipo}: <span className="font-semibold text-red-300">{formatTemp(f.temperatura)}</span>
                    </p>
                    <p className="text-[0.72rem] text-light/45">{formatDateTime(f.registrado_en)}</p>
                  </div>
                  {admin && (
                    <Button className="px-3 py-2" onClick={() => setAccionDe(f)}>
                      Anotar acción
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            {!admin && (
              <Note className="mt-3">
                La acción la completa el admin. También puedes contársela a Frosty por WhatsApp desde un número
                autorizado.
              </Note>
            )}
          </Card>
        )}

        {/* Limpieza pendiente */}
        <Card accent={limpieza.length > 0}>
          <CardTitle
            icon={Sparkles}
            right={
              <Link to="/sanidad/limpieza" className="-my-2.5 shrink-0 py-2.5 text-[0.75rem] text-secondary hover:underline">
                Ver todo
              </Link>
            }
          >
            Limpieza pendiente
          </CardTitle>
          {limpieza.length === 0 ? (
            <AlDia>Todo lo de este periodo está hecho.</AlDia>
          ) : (
            <div className="space-y-4">
              {limpiezaPorArea.map(([area, lista]) => (
                <div key={area}>
                  <p className="fb-eyebrow mb-1.5">{area}</p>
                  <ul className="space-y-1.5">
                    {lista.map((t) => (
                      <li key={t.id} className="fb-inset flex flex-wrap items-center gap-2 px-3 py-2">
                        <div className="min-w-0 flex-1 basis-28">
                          <p className="text-[0.83rem] text-light">{t.nombre}</p>
                          <p className="text-[0.7rem] text-light/40">{t.frecuencia}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setLimpiezaNota(tareaCompleta(t))}
                          className="ml-auto rounded-lg p-2 text-light/45 hover:bg-white/[0.06] hover:text-light"
                          aria-label="Hecho con observación"
                          title="Hecho con observación"
                        >
                          <MessageSquarePlus className="h-4 w-4" />
                        </button>
                        <Button
                          icon={Check}
                          className="px-3 py-2"
                          loading={enCurso === t.id}
                          onClick={() => marcar(t)}
                        >
                          Hecho
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-4">
          {/* Personal */}
          <Card accent={personal.length > 0}>
            <CardTitle
              icon={Users}
              right={
                <Link to="/sanidad/personal" className="-my-2.5 shrink-0 py-2.5 text-[0.75rem] text-secondary hover:underline">
                  Ver personal
                </Link>
              }
            >
              Personal
            </CardTitle>
            {sinPersonal ? (
              <Note>
                No hay manipuladores registrados.{' '}
                {admin ? 'Agrégalos en Personal con sus documentos.' : 'Pídele al admin que los agregue.'}
              </Note>
            ) : personal.length === 0 ? (
              <AlDia>Certificados, cursos y dotación al día.</AlDia>
            ) : (
              <ul className="space-y-2">
                {personal.map((p) => {
                  const est = ESTADO_DOC[p.estado] || ESTADO_DOC.falta;
                  return (
                    <li key={`${p.manipulador_id}-${p.tipo}`} className="flex items-center gap-2">
                      <Dot tone={est.tone} />
                      <p className="min-w-0 flex-1 text-[0.8rem] text-light/80">
                        <span className="text-light">{p.manipulador}</span>: {p.documento}
                        {p.vence && <span className="text-light/45"> ({cuandoVence(p.vence)})</span>}
                      </p>
                      <Badge tone={est.tone}>{est.label}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {/* Mantenimientos */}
          <Card accent={mants.some((m) => m.estado === 'vencido')}>
            <CardTitle
              icon={Wrench}
              right={
                <Link to="/sanidad/mantenimientos" className="-my-2.5 shrink-0 py-2.5 text-[0.75rem] text-secondary hover:underline">
                  Ver todos
                </Link>
              }
            >
              Mantenimientos
            </CardTitle>
            {mants.length === 0 ? (
              <AlDia>Todos al día.</AlDia>
            ) : (
              <ul className="space-y-2">
                {mants.map((m) => {
                  const est = ESTADO_MANT[m.estado] || ESTADO_MANT.sin_registro;
                  return (
                    <li key={m.id} className="flex items-center gap-2">
                      <Dot tone={est.tone} />
                      <p className="min-w-0 flex-1 text-[0.8rem] text-light">
                        {m.nombre}
                        {m.proxima_fecha && (
                          <span className="text-light/45"> ({formatDate(m.proxima_fecha)})</span>
                        )}
                      </p>
                      <Badge tone={est.tone}>{est.label}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        {/* Capacitación */}
        {cap && (
          <Card>
            <CardTitle
              icon={GraduationCap}
              right={
                <Link to="/sanidad/capacitaciones" className="-my-2.5 shrink-0 py-2.5 text-[0.75rem] text-secondary hover:underline">
                  Ver sesiones
                </Link>
              }
            >
              Capacitación {cap.ano}
            </CardTitle>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-semibold tabular-nums text-light">{formatHours(cap.horas)}</span>
              <span className="text-[0.8rem] text-light/50">de {formatHours(cap.meta)} horas al año</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className={cn(
                  'h-full rounded-full',
                  cap.horas >= cap.meta ? 'bg-green-400' : 'bg-gradient-to-r from-secondary to-primary'
                )}
                style={{ width: `${Math.min(100, (cap.horas / (cap.meta || 1)) * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-[0.72rem] text-light/45">
              {cap.horas >= cap.meta
                ? 'Meta del año cumplida.'
                : `Faltan ${formatHours(cap.meta - cap.horas)} horas para la meta.`}
            </p>
          </Card>
        )}

        {/* Insumos por vencer */}
        <Card accent={insumos.some((i) => i.vencido)}>
          <CardTitle
            icon={PackageX}
            right={
              <Link to="/sanidad/recepcion" className="-my-2.5 shrink-0 py-2.5 text-[0.75rem] text-secondary hover:underline">
                Recepción
              </Link>
            }
            hint="Insumos recibidos que vencen en los próximos 15 días."
          >
            Insumos por vencer
          </CardTitle>
          {insumos.length === 0 ? (
            <AlDia>Nada por vencer.</AlDia>
          ) : (
            <ul className="space-y-2">
              {insumos.map((i) => (
                <li key={i.item_id} className="flex items-center gap-2">
                  <Dot tone={i.vencido ? 'bad' : 'warn'} />
                  <p className="min-w-0 flex-1 text-[0.8rem] text-light">
                    {i.insumo}
                    {i.lote && <span className="text-light/45"> · lote {i.lote}</span>}
                  </p>
                  <Badge tone={i.vencido ? 'bad' : 'warn'}>
                    {i.vencido ? 'Vencido' : formatDate(i.fecha_vencimiento)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Sheet open={!!anotar} onClose={() => setAnotar(null)} title="Anotar temperatura">
        {anotar && (
          <TemperaturaForm
            compact
            enHoja
            equipos={equipos}
            equipoInicial={anotar.equipoId}
            momentoInicial={anotar.momento}
            onDone={() => setAnotar(null)}
          />
        )}
      </Sheet>
      <AccionCorrectivaSheet registro={accionDe} onClose={() => setAccionDe(null)} />
      <LimpiezaHechaSheet tarea={limpiezaNota} onClose={() => setLimpiezaNota(null)} />
      <LimpiezaHechaSheet tarea={tardia?.tarea} fecha={tardia?.fecha} onClose={() => setTardia(null)} />
    </div>
  );
};

export default HoyPage;
