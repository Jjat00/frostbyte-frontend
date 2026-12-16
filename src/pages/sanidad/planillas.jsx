import React, { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import {
  usePlanillaRecepcion,
  useSanidadItem,
  useSanidadList,
} from '@/hooks/useSanidad';
import { Button, ErrorBox, MonthPicker, Spinner } from './ui';
import {
  currentMonth,
  dateOf,
  daysInMonth,
  formatDate,
  formatDateNum,
  formatHours,
  formatTemp,
  monthLabel,
  num,
  rangoTexto,
  timeOf,
} from './utils';

// Vistas de impresión de las planillas para la visita del IDSN.
// En pantalla se ven como una hoja de papel (blanca, texto negro, tabla con
// bordes); al imprimir, el layout del panel se esconde y solo sale la hoja.

const ESTABLECIMIENTO = 'Frostbyte, Cra. 8 #18-13, Cumbal, Nariño';

/** Mes de la URL (?mes=AAAA-MM) o el actual. */
const useMesParam = () => {
  const [params, setParams] = useSearchParams();
  const raw = params.get('mes');
  const mes = /^\d{4}-\d{2}$/.test(raw || '') ? raw : currentMonth();
  const setMes = (m) => setParams({ mes: m }, { replace: true });
  return [mes, setMes];
};

const siNo = (v) => (v === true ? 'Sí' : v === false ? 'No' : '');

/** Barra de herramientas (no se imprime) + hoja. */
const Shell = ({ mes, onMes, loading, error, onRetry, children, aviso, vertical }) => (
  <div className="mx-auto max-w-[1100px]">
    <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
      <Link
        to="/sanidad/planillas"
        className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-[0.8rem] text-light/60 hover:bg-white/[0.06] hover:text-light"
      >
        <ArrowLeft className="h-4 w-4" /> Planillas
      </Link>
      {mes && <MonthPicker value={mes} onChange={onMes} />}
      <Button variant="primary" icon={Printer} className="ml-auto" onClick={() => window.print()} disabled={loading || !!error}>
        Imprimir
      </Button>
    </div>
    {aviso && <div className="mb-3 print:hidden">{aviso}</div>}
    {loading ? (
      <Spinner />
    ) : error ? (
      <ErrorBox error={error} onRetry={onRetry} />
    ) : (
      <div className="overflow-x-auto rounded-xl print:overflow-visible print:rounded-none">
        <div
          className={`planilla-hoja ${vertical ? 'planilla-vertical min-w-[640px]' : 'min-w-[760px]'} rounded-xl p-6 shadow-2xl sm:p-8 print:min-w-0`}
        >
          {children}
        </div>
      </div>
    )}
  </div>
);

/** Encabezado común: establecimiento, nombre de la planilla, mes y norma. */
const Encabezado = ({ titulo, periodo, norma, extra }) => (
  <div className="mb-4">
    <table>
      <tbody>
        <tr>
          <td style={{ width: '55%' }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>{ESTABLECIMIENTO}</div>
            <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4, textTransform: 'uppercase' }}>{titulo}</div>
          </td>
          <td>
            {periodo && (
              <div>
                <strong>Periodo:</strong> <span style={{ textTransform: 'capitalize' }}>{periodo}</span>
              </div>
            )}
            <div style={{ marginTop: 2 }}>
              <strong>Norma:</strong> {norma}
            </div>
            {extra}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
);

/** Espacio de firma del responsable al pie. */
const Firmas = ({ firmas = ['Responsable'] }) => (
  <div style={{ display: 'flex', gap: 40, marginTop: 40, pageBreakInside: 'avoid' }}>
    {firmas.map((f) => (
      <div key={f} style={{ flex: 1 }}>
        <div style={{ borderTop: '1px solid #000', paddingTop: 4, fontSize: 11 }}>
          <strong>{f}</strong>
          <div style={{ marginTop: 14 }}>Nombre: ______________________________</div>
          <div style={{ marginTop: 10 }}>C.C.: ________________ Fecha: ____________</div>
        </div>
      </div>
    ))}
  </div>
);

const SinDatos = ({ children }) => (
  <p style={{ padding: '16px 0', fontStyle: 'italic' }}>{children}</p>
);

// ───────────────────────── (a) Temperaturas del mes ─────────────────────────

export const PlanillaTemperaturas = () => {
  const [mes, setMes] = useMesParam();
  const q = useSanidadList('temperaturas', { mes });
  const equiposQ = useSanidadList('equipos');

  const porEquipo = useMemo(() => {
    const regs = [...(q.data || [])].sort((a, b) => (a.registrado_en < b.registrado_en ? -1 : 1));
    const map = new Map();
    for (const e of equiposQ.data || []) map.set(e.id, { equipo: e, regs: [] });
    for (const r of regs) {
      if (!map.has(r.equipo)) map.set(r.equipo, { equipo: { id: r.equipo, nombre: r.equipo_nombre }, regs: [] });
      map.get(r.equipo).regs.push(r);
    }
    // Equipos inactivos sin registros en el mes no salen
    return [...map.values()].filter((g) => g.regs.length > 0 || g.equipo.activo !== false);
  }, [q.data, equiposQ.data]);

  return (
    <Shell mes={mes} onMes={setMes} loading={q.isLoading || equiposQ.isLoading} error={q.error || equiposQ.error} onRetry={q.refetch}>
      <Encabezado
        titulo="Control de temperaturas de equipos de frío"
        periodo={monthLabel(mes)}
        norma="Resolución 2674 de 2013 (Minsalud): conservación de alimentos en frío"
      />
      {porEquipo.length === 0 && <SinDatos>No hay equipos ni registros en este mes.</SinDatos>}
      {porEquipo.map(({ equipo, regs }, i) => (
        <div key={equipo.id} style={{ marginTop: i ? 18 : 0, pageBreakInside: 'auto' }}>
          <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 4 }}>
            Equipo: {equipo.nombre}
            {equipo.tipo_display && ` (${equipo.tipo_display}, piso ${equipo.piso})`}
            {equipo.temp_min != null && ` · Rango aceptable: ${rangoTexto(equipo)}`}
          </div>
          <table>
            <thead>
              <tr>
                <th style={{ width: 70 }}>Fecha</th>
                <th style={{ width: 70 }}>Hora</th>
                <th style={{ width: 80 }}>Momento</th>
                <th style={{ width: 55 }}>°C</th>
                <th style={{ width: 60 }}>Fuera de rango</th>
                <th>Acción correctiva</th>
                <th style={{ width: 120 }}>Quién</th>
              </tr>
            </thead>
            <tbody>
              {regs.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ fontStyle: 'italic' }}>
                    Sin registros en el mes.
                  </td>
                </tr>
              ) : (
                regs.map((r) => (
                  <tr key={r.id}>
                    <td>{dateOf(r.registrado_en)}</td>
                    <td>{timeOf(r.registrado_en)}</td>
                    <td>{r.momento_display}</td>
                    <td style={{ fontWeight: r.fuera_de_rango ? 700 : 400 }}>{formatTemp(r.temperatura).replace(' °C', '')}</td>
                    <td>{r.fuera_de_rango ? 'Sí' : 'No'}</td>
                    <td>{r.accion_correctiva}</td>
                    <td>{r.quien}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ))}
      <Firmas firmas={['Responsable de la revisión']} />
    </Shell>
  );
};

// ───────────────────────── (b) Limpieza del mes ─────────────────────────

export const PlanillaLimpieza = () => {
  const [mes, setMes] = useMesParam();
  const q = useSanidadList('limpiezas', { mes });
  const regs = useMemo(
    () => [...(q.data || [])].sort((a, b) => (a.hecho_en < b.hecho_en ? -1 : 1)),
    [q.data]
  );

  return (
    <Shell mes={mes} onMes={setMes} loading={q.isLoading} error={q.error} onRetry={q.refetch}>
      <Encabezado
        titulo="Registro de limpieza y desinfección"
        periodo={monthLabel(mes)}
        norma="Resolución 2674 de 2013 (Minsalud): plan de saneamiento, programa de limpieza y desinfección"
      />
      <table>
        <thead>
          <tr>
            <th style={{ width: 70 }}>Fecha</th>
            <th style={{ width: 70 }}>Hora</th>
            <th style={{ width: 110 }}>Área</th>
            <th>Tarea</th>
            <th style={{ width: 120 }}>Quién</th>
            <th style={{ width: 190 }}>Observaciones</th>
          </tr>
        </thead>
        <tbody>
          {regs.length === 0 ? (
            <tr>
              <td colSpan={6} style={{ fontStyle: 'italic' }}>
                Sin registros en el mes.
              </td>
            </tr>
          ) : (
            regs.map((r) => (
              <tr key={r.id}>
                <td>{dateOf(r.hecho_en)}</td>
                <td>{timeOf(r.hecho_en)}</td>
                <td>{r.area}</td>
                <td>{r.tarea_nombre}</td>
                <td>{r.quien}</td>
                <td>
                  {[
                    r.observaciones,
                    // Marcada días después de hacerse: que se vea en la evidencia
                    r.anotado_en && dateOf(r.anotado_en) !== dateOf(r.hecho_en) ? `Anotado el ${dateOf(r.anotado_en)}` : '',
                  ]
                    .filter(Boolean)
                    .join('. ')}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      <Firmas firmas={['Responsable de la revisión']} />
    </Shell>
  );
};

// ───────────────────────── (c) Recepción del mes ─────────────────────────

export const PlanillaRecepcion = () => {
  const [mes, setMes] = useMesParam();
  const q = usePlanillaRecepcion(mes);
  const filas = q.data || [];
  const sinRevisar = filas.filter((f) => !f.revisado).length;

  return (
    <Shell
      mes={mes}
      onMes={setMes}
      loading={q.isLoading}
      error={q.error}
      onRetry={q.refetch}
      aviso={
        sinRevisar > 0 && (
          <p className="text-[0.78rem] text-amber-200">
            {sinRevisar} {sinRevisar === 1 ? 'insumo no tiene' : 'insumos no tienen'} la recepción anotada. Complétala en{' '}
            <Link to={`/sanidad/recepcion?mes=${mes}`} className="underline">
              Recepción
            </Link>{' '}
            antes de imprimir.
          </p>
        )
      }
    >
      <Encabezado
        titulo="Recepción de materias primas e insumos"
        periodo={monthLabel(mes)}
        norma="Resolución 2674 de 2013 (Minsalud), art. 16: materias primas e insumos"
      />
      <table>
        <thead>
          <tr>
            <th style={{ width: 62 }}>Fecha</th>
            <th>Insumo</th>
            <th style={{ width: 60 }}>Cantidad</th>
            <th style={{ width: 90 }}>Proveedor</th>
            <th style={{ width: 60 }}>Lote</th>
            <th style={{ width: 62 }}>Vence</th>
            <th style={{ width: 85 }}>Reg. INVIMA</th>
            <th style={{ width: 40 }}>°C</th>
            <th style={{ width: 50 }}>Empaque ok</th>
            <th style={{ width: 52 }}>Aceptado</th>
            <th style={{ width: 85 }}>Recibió</th>
            <th style={{ width: 120 }}>Observaciones</th>
          </tr>
        </thead>
        <tbody>
          {filas.length === 0 ? (
            <tr>
              <td colSpan={12} style={{ fontStyle: 'italic' }}>
                Sin compras registradas en el mes.
              </td>
            </tr>
          ) : (
            filas.map((f) => (
              <tr key={f.item_id}>
                <td>{dateOf(f.fecha)}{f.fecha_estimada && ' (aprox.)'}</td>
                <td>{f.insumo}</td>
                <td>
                  {num(f.cantidad)} {f.unidad}
                </td>
                <td>{f.proveedor}</td>
                <td>{f.lote}</td>
                <td>{formatDateNum(f.fecha_vencimiento)}</td>
                <td>{f.registro_invima}</td>
                <td>{f.temperatura_recepcion != null ? formatTemp(f.temperatura_recepcion).replace(' °C', '') : ''}</td>
                <td>{siNo(f.empaque_ok)}</td>
                <td>{siNo(f.aceptado)}</td>
                <td>{f.recibido_por}</td>
                <td>{f.observaciones}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      <Firmas firmas={['Responsable de la revisión']} />
    </Shell>
  );
};

// ───────────────────────── (d) Asistencia a capacitación ─────────────────────────

export const PlanillaAsistencia = () => {
  const { id } = useParams();
  const q = useSanidadItem('capacitaciones', id);
  const manipQ = useSanidadList('manipuladores');
  const s = q.data;
  const porId = useMemo(() => new Map((manipQ.data || []).map((m) => [m.id, m])), [manipQ.data]);
  const asistentes = s ? s.asistentes.map((aid, i) => porId.get(aid) || { id: aid, nombre: s.asistentes_nombres[i] }) : [];
  // Renglones en blanco para quien llegue sin estar en la lista
  const blancos = Math.max(3, 10 - asistentes.length);

  return (
    <Shell
      vertical
      loading={q.isLoading || manipQ.isLoading}
      // Sin la lista del personal faltarían cédulas y cargos: no se imprime a medias
      error={q.error || manipQ.error}
      onRetry={() => {
        if (q.error) q.refetch();
        if (manipQ.error) manipQ.refetch();
      }}
    >
      {s && (
        <>
          <Encabezado
            titulo="Lista de asistencia a capacitación"
            norma="Resolución 2674 de 2013 (Minsalud): educación y capacitación del personal manipulador"
            extra={
              <div style={{ marginTop: 2 }}>
                <strong>Fecha:</strong> {formatDateNum(s.fecha)}
              </div>
            }
          />
          <table style={{ marginBottom: 14 }}>
            <tbody>
              <tr>
                <th style={{ width: 130 }}>Tema</th>
                <td colSpan={3}>{s.tema}</td>
              </tr>
              <tr>
                <th>Duración</th>
                <td style={{ width: '30%' }}>{formatHours(s.duracion_horas)} horas</td>
                <th style={{ width: 130 }}>Dictada por</th>
                <td>{s.dictada_por}</td>
              </tr>
              <tr>
                <th>Cómo se evaluó</th>
                <td colSpan={3}>{s.evaluacion}</td>
              </tr>
            </tbody>
          </table>
          <table className="planilla-celda-alta">
            <thead>
              <tr>
                <th style={{ width: 30 }}>N.º</th>
                <th>Nombre</th>
                <th style={{ width: 110 }}>Cédula</th>
                <th style={{ width: 160 }}>Cargo</th>
                <th style={{ width: 200 }}>Firma</th>
              </tr>
            </thead>
            <tbody>
              {asistentes.map((m, i) => (
                <tr key={m.id}>
                  <td>{i + 1}</td>
                  <td>{m.nombre}</td>
                  <td>{m.cedula}</td>
                  <td>{m.cargo}</td>
                  <td />
                </tr>
              ))}
              {Array.from({ length: blancos }).map((_, i) => (
                <tr key={`b${i}`}>
                  <td>{asistentes.length + i + 1}</td>
                  <td />
                  <td />
                  <td />
                  <td />
                </tr>
              ))}
            </tbody>
          </table>
          <Firmas firmas={['Quien dicta la capacitación', 'Responsable del establecimiento']} />
        </>
      )}
    </Shell>
  );
};

// ───────────────────────── (e) Acta de entrega de dotación ─────────────────────────

export const ActaDotacion = () => {
  const { id } = useParams();
  const q = useSanidadItem('documentos', id);
  const d = q.data;
  const personaQ = useSanidadItem('manipuladores', d?.manipulador);
  const p = personaQ.data;
  const noEsDotacion = d && d.tipo !== 'dotacion';

  return (
    <Shell vertical loading={q.isLoading || (d && personaQ.isLoading)} error={q.error || personaQ.error}
      onRetry={() => {
        if (q.error) q.refetch();
        if (personaQ.error) personaQ.refetch();
      }}
    >
      {noEsDotacion && <SinDatos>Este documento no es una entrega de dotación.</SinDatos>}
      {d && !noEsDotacion && (
        <>
          <Encabezado
            titulo="Acta de entrega de dotación"
            norma="Código Sustantivo del Trabajo, art. 230; Resolución 2674 de 2013 (Minsalud), dotación del manipulador"
            extra={
              <div style={{ marginTop: 2 }}>
                <strong>Fecha de entrega:</strong> {formatDateNum(d.fecha)}
              </div>
            }
          />
          <table style={{ marginBottom: 14 }}>
            <tbody>
              <tr>
                <th style={{ width: 160 }}>Trabajador</th>
                <td>{p?.nombre || d.manipulador_nombre}</td>
                <th style={{ width: 90 }}>Cédula</th>
                <td style={{ width: 150 }}>{p?.cedula}</td>
              </tr>
              <tr>
                <th>Cargo</th>
                <td>{p?.cargo}</td>
                <th>Próxima entrega</th>
                <td>{formatDateNum(d.vence)}</td>
              </tr>
              <tr>
                <th>Entrega</th>
                <td colSpan={3}>{d.entidad || 'Frostbyte'}</td>
              </tr>
              <tr>
                <th>Elementos entregados</th>
                <td colSpan={3} style={{ height: 90, whiteSpace: 'pre-wrap' }}>
                  {d.detalle}
                </td>
              </tr>
            </tbody>
          </table>
          <p style={{ fontSize: 11.5, lineHeight: 1.5 }}>
            Hago constar que recibí la dotación descrita en buen estado, que me comprometo a usarla durante la
            jornada de trabajo en la manipulación de alimentos y a mantenerla limpia, y que fue entregada el{' '}
            {formatDate(d.fecha)}.
          </p>
          <Firmas firmas={['Entrega (empleador)', 'Recibe (trabajador)']} />
        </>
      )}
    </Shell>
  );
};

// ───────────────────────── (f) Temperaturas en blanco ─────────────────────────

export const PlanillaTemperaturasBlanco = () => {
  const [mes, setMes] = useMesParam();
  const q = useSanidadList('equipos');
  const equipos = (q.data || []).filter((e) => e.activo);
  const lista = equipos.length ? equipos : [null];
  const dias = Array.from({ length: daysInMonth(mes) }, (_, i) => i + 1);

  return (
    <Shell vertical mes={mes} onMes={setMes} loading={q.isLoading} error={q.error} onRetry={q.refetch}>
      {lista.map((e, i) => (
        <div key={e?.id ?? 'generico'} style={i ? { pageBreakBefore: 'always', marginTop: 28 } : undefined}>
          <Encabezado
            titulo="Control de temperaturas (para llenar a mano)"
            periodo={monthLabel(mes)}
            norma="Resolución 2674 de 2013 (Minsalud): conservación de alimentos en frío"
            extra={
              <div style={{ marginTop: 2 }}>
                <strong>Equipo:</strong>{' '}
                {e ? `${e.nombre} (${e.tipo_display}) · Rango: ${rangoTexto(e)}` : '______________________ Rango: ________'}
              </div>
            }
          />
          <table>
            <thead>
              <tr>
                <th rowSpan={2} style={{ width: 34 }}>
                  Día
                </th>
                <th colSpan={3} style={{ textAlign: 'center' }}>
                  Al abrir
                </th>
                <th colSpan={3} style={{ textAlign: 'center' }}>
                  Al cerrar
                </th>
                <th rowSpan={2}>Acción correctiva (si está fuera de rango)</th>
              </tr>
              <tr>
                <th style={{ width: 50 }}>Hora</th>
                <th style={{ width: 45 }}>°C</th>
                <th style={{ width: 70 }}>Iniciales</th>
                <th style={{ width: 50 }}>Hora</th>
                <th style={{ width: 45 }}>°C</th>
                <th style={{ width: 70 }}>Iniciales</th>
              </tr>
            </thead>
            <tbody>
              {dias.map((d) => (
                <tr key={d} style={{ height: 17 }}>
                  <td style={{ textAlign: 'center', padding: '2px 4px' }}>{d}</td>
                  <td />
                  <td />
                  <td />
                  <td />
                  <td />
                  <td />
                  <td />
                </tr>
              ))}
            </tbody>
          </table>
          <Firmas firmas={['Responsable de la revisión']} />
        </div>
      ))}
    </Shell>
  );
};
