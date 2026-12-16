import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ClipboardList, FileSignature, GraduationCap, Printer, Sparkles, Thermometer, Truck } from 'lucide-react';
import { useSanidadList } from '@/hooks/useSanidad';
import { Card, CardTitle, ErrorBox, MonthPicker, Note, PageHeader, Spinner, YearPicker } from './ui';
import { currentMonth, currentYear, formatDate, formatHours } from './utils';

// Las planillas que se imprimen para la visita del IDSN, en el orden en que
// las suele pedir el inspector: primero lo diario y al final lo puntual.
const MENSUALES = [
  {
    key: 'temperaturas',
    icon: Thermometer,
    titulo: 'Temperaturas del mes',
    detalle: 'Por equipo: fecha, hora, momento, °C, fuera de rango, acción y quién.',
  },
  {
    key: 'limpieza',
    icon: Sparkles,
    titulo: 'Limpieza y desinfección del mes',
    detalle: 'Fecha, hora, área, tarea, quién y observaciones.',
  },
  {
    key: 'recepcion',
    icon: Truck,
    titulo: 'Recepción de materias primas del mes',
    detalle: 'Insumos comprados con lote, vencimiento, INVIMA, temperatura y empaque.',
  },
];

const Fila = ({ to, icon: Icon, titulo, detalle }) => (
  <Link
    to={to}
    className="fb-inset flex items-center gap-3 px-3.5 py-3 transition-colors hover:border-white/20 hover:bg-white/[0.04]"
  >
    <Icon className="h-5 w-5 shrink-0 text-secondary" />
    <div className="min-w-0 flex-1">
      <p className="text-[0.86rem] font-medium text-light">{titulo}</p>
      {detalle && <p className="text-[0.72rem] text-light/45">{detalle}</p>}
    </div>
    <Printer className="h-4 w-4 shrink-0 text-light/35" />
    <ChevronRight className="h-4 w-4 shrink-0 text-light/35" />
  </Link>
);

const PlanillasPage = () => {
  const [mes, setMes] = useState(currentMonth());
  const [ano, setAno] = useState(currentYear());
  const sesionesQ = useSanidadList('capacitaciones', { ano });
  const manipQ = useSanidadList('manipuladores');

  const sesiones = useMemo(
    () => [...(sesionesQ.data || [])].sort((a, b) => (a.fecha < b.fecha ? 1 : -1)),
    [sesionesQ.data]
  );
  const dotaciones = useMemo(() => {
    const out = [];
    for (const m of manipQ.data || []) {
      for (const d of m.documentos || []) if (d.tipo === 'dotacion') out.push({ ...d, persona: m.nombre });
    }
    return out.sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  }, [manipQ.data]);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHeader
        title="Planillas"
        description="Para la visita del IDSN: se abren como hoja blanca lista para imprimir, con encabezado del local, norma y espacio de firma."
      />

      <Card>
        <CardTitle icon={ClipboardList} right={<MonthPicker value={mes} onChange={setMes} />}>
          Del mes
        </CardTitle>
        <div className="space-y-2">
          {MENSUALES.map((p) => (
            <Fila key={p.key} to={`/sanidad/planillas/${p.key}?mes=${mes}`} icon={p.icon} titulo={p.titulo} detalle={p.detalle} />
          ))}
          <Fila
            to={`/sanidad/planillas/temperaturas-en-blanco?mes=${mes}`}
            icon={Thermometer}
            titulo="Temperaturas en blanco"
            detalle="Días 1 a 31 con apertura y cierre, para quien prefiera anotar en papel."
          />
        </div>
      </Card>

      <Card>
        <CardTitle icon={GraduationCap} right={<YearPicker value={ano} onChange={setAno} max={currentYear()} />}>
          Asistencia a capacitaciones
        </CardTitle>
        {sesionesQ.isLoading ? (
          <Spinner className="py-4" />
        ) : sesionesQ.error ? (
          <ErrorBox error={sesionesQ.error} onRetry={sesionesQ.refetch} />
        ) : sesiones.length === 0 ? (
          <Note>No hay capacitaciones anotadas en {ano}. Se crean en Capacitaciones.</Note>
        ) : (
          <div className="space-y-2">
            {sesiones.map((s) => (
              <Fila
                key={s.id}
                to={`/sanidad/planillas/asistencia/${s.id}`}
                icon={GraduationCap}
                titulo={s.tema}
                detalle={`${formatDate(s.fecha)} · ${formatHours(s.duracion_horas)} h · ${s.asistentes.length} ${s.asistentes.length === 1 ? "asistente" : "asistentes"}`}
              />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <CardTitle icon={FileSignature}>Actas de entrega de dotación</CardTitle>
        {manipQ.isLoading ? (
          <Spinner className="py-4" />
        ) : manipQ.error ? (
          <ErrorBox error={manipQ.error} onRetry={manipQ.refetch} />
        ) : dotaciones.length === 0 ? (
          <Note>No hay entregas de dotación anotadas. Se anotan en Personal, en los documentos de cada persona.</Note>
        ) : (
          <div className="space-y-2">
            {dotaciones.map((d) => (
              <Fila
                key={d.id}
                to={`/sanidad/planillas/dotacion/${d.id}`}
                icon={FileSignature}
                titulo={d.persona}
                detalle={`Entregada el ${formatDate(d.fecha)}${d.detalle ? ` · ${d.detalle}` : ''}`}
              />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default PlanillasPage;
