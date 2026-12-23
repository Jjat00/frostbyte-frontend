import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Save } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { sanidadService } from '@/services/sanidad.service';
import { useSanidadMutation } from '@/hooks/useSanidad';
import { cn } from '@/lib/utils';
import { Button, Choice, Field, Note, SelectMenu, Sheet, inputClass } from './ui';
import { MOMENTOS, errorMessage, formatDate, formatTemp, fueraDeRango, num, rangoTexto } from './utils';

/** Toast de éxito o error con el mensaje legible de la API. */
export const useNotify = () => {
  const { toast } = useToast();
  return {
    ok: (title, description) => toast({ title, description }),
    fail: (error, title = 'No se pudo guardar') =>
      toast({ title, description: errorMessage(error), variant: 'destructive' }),
  };
};

/** 'apertura' de 6 a. m. a 3 p. m.; después y hasta las 6 a. m., 'cierre' (hora de Colombia). */
const momentoSugerido = () => {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Bogota', hour: 'numeric', hourCycle: 'h23' }).format(
      new Date()
    )
  );
  return hour >= 6 && hour < 15 ? 'apertura' : 'cierre';
};

/** '-18,5' o '4.2' -> '4.2' (lo que espera la API). */
const normalizaTemp = (v) => v.replace(',', '.').trim();

/**
 * Formulario rápido de temperatura. Muestra el rango del equipo y marca en
 * rojo antes de enviar si el valor se sale, pidiendo la acción correctiva.
 * `enHoja`: dentro de un Sheet, el botón se queda pegado abajo a la vista.
 */
export const TemperaturaForm = ({ equipos = [], equipoInicial, momentoInicial, onDone, compact, enHoja }) => {
  const notify = useNotify();
  const activos = useMemo(() => equipos.filter((e) => e.activo), [equipos]);
  const [equipoId, setEquipoId] = useState(equipoInicial ?? '');
  const [temperatura, setTemperatura] = useState('');
  const [momento, setMomento] = useState(momentoInicial || momentoSugerido());
  const [accion, setAccion] = useState('');

  useEffect(() => {
    if (equipoInicial !== undefined) setEquipoId(equipoInicial);
  }, [equipoInicial]);
  useEffect(() => {
    if (momentoInicial) setMomento(momentoInicial);
  }, [momentoInicial]);

  // Si solo hay un equipo, que no haya que elegirlo
  useEffect(() => {
    if (!equipoId && activos.length === 1) setEquipoId(activos[0].id);
  }, [activos, equipoId]);

  const equipo = activos.find((e) => String(e.id) === String(equipoId));
  const valor = normalizaTemp(temperatura);
  const valido = valor !== '' && num(valor) !== null;
  const fuera = valido ? fueraDeRango(equipo, valor) : null;

  const crear = useSanidadMutation(sanidadService.temperaturas.create);

  const enviar = (e) => {
    e?.preventDefault();
    if (!equipo || !valido) return;
    crear.mutate(
      {
        equipo: equipo.id,
        temperatura: valor,
        momento,
        accion_correctiva: fuera ? accion.trim() : '',
      },
      {
        onSuccess: (reg) => {
          notify.ok(
            reg.fuera_de_rango ? 'Anotada, fuera de rango' : 'Temperatura anotada',
            `${reg.equipo_nombre}: ${formatTemp(reg.temperatura)}`
          );
          setTemperatura('');
          setAccion('');
          onDone?.(reg);
        },
        onError: (err) => notify.fail(err, 'No se pudo anotar la temperatura'),
      }
    );
  };

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className={cn('grid grid-cols-1 gap-4', !compact && 'md:grid-cols-2')}>
        <Field label="Equipo">
          <SelectMenu
            value={equipoId}
            onChange={setEquipoId}
            placeholder={activos.length ? 'Elige el equipo' : 'No hay equipos activos'}
            options={activos.map((e) => ({
              value: e.id,
              label: e.nombre,
              hint: `${e.tipo_display} · piso ${e.piso} · ${rangoTexto(e)}`,
            }))}
          />
        </Field>
        <Field
          label="Temperatura (°C)"
          hint={equipo ? `Rango aceptable: ${rangoTexto(equipo)}` : 'Elige el equipo para ver su rango'}
          error={fuera ? `Fuera de rango (${rangoTexto(equipo)})` : undefined}
        >
          <input
            className={cn(
              inputClass,
              'text-base font-semibold',
              fuera === true && 'border-red-500/60 bg-red-500/[0.08] text-red-200 focus:border-red-400',
              fuera === false && 'border-green-500/40'
            )}
            value={temperatura}
            inputMode="decimal"
            placeholder="4,0"
            onChange={(e) => setTemperatura(e.target.value.replace(/[^0-9,.-]/g, ''))}
          />
        </Field>
      </div>

      <Field label="Momento">
        <Choice options={MOMENTOS} value={momento} onChange={setMomento} />
      </Field>

      {fuera && (
        <>
          <Note icon={AlertTriangle} tone="bad">
            Está fuera del rango del equipo. Anota qué hiciste (ajustar el termostato, pasar los productos a otro
            equipo, desechar algo). Queda en la planilla.
          </Note>
          <Field label="Acción correctiva">
            <textarea
              className={cn(inputClass, 'min-h-[84px] resize-y')}
              value={accion}
              onChange={(e) => setAccion(e.target.value)}
              placeholder="Ej.: se bajó el termostato y se volvió a medir a la hora"
            />
          </Field>
        </>
      )}

      <div
        className={cn(
          enHoja &&
            'sticky bottom-0 z-10 -mx-5 -mb-4 border-t border-white/[0.07] bg-dark-secondary px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3'
        )}
      >
        <Button
          type="submit"
          variant="primary"
          icon={Save}
          loading={crear.isPending}
          disabled={!equipo || !valido}
          className="w-full py-3"
        >
          Anotar temperatura
        </Button>
      </div>
    </form>
  );
};

/** Hoja para anotar la acción correctiva de una temperatura fuera de rango (admin). */
export const AccionCorrectivaSheet = ({ registro, onClose }) => {
  const notify = useNotify();
  const [accion, setAccion] = useState('');
  const guardar = useSanidadMutation(({ id, data }) => sanidadService.temperaturas.update(id, data));

  useEffect(() => {
    setAccion(registro?.accion_correctiva || '');
  }, [registro]);

  const enviar = () =>
    guardar.mutate(
      { id: registro.id, data: { accion_correctiva: accion.trim() } },
      {
        onSuccess: () => {
          notify.ok('Acción anotada');
          onClose();
        },
        onError: (err) => notify.fail(err),
      }
    );

  return (
    <Sheet
      open={!!registro}
      onClose={onClose}
      title="Acción correctiva"
      description={
        registro
          ? `${registro.equipo_nombre || registro.equipo}: ${formatTemp(registro.temperatura)}, fuera de rango.`
          : ''
      }
      footer={
        <>
          <Button variant="ghost" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            icon={Check}
            loading={guardar.isPending}
            disabled={!accion.trim()}
            onClick={enviar}
          >
            Guardar
          </Button>
        </>
      }
    >
      <Field label="Qué se hizo">
        <textarea
          autoFocus
          className={cn(inputClass, 'min-h-[110px] resize-y')}
          value={accion}
          onChange={(e) => setAccion(e.target.value)}
          placeholder="Ej.: se cerró bien la puerta, a la hora marcó 4 °C"
        />
      </Field>
    </Sheet>
  );
};

/** Hoja para marcar una tarea de limpieza como hecha, con observación opcional. */
/**
 * Marca una tarea como hecha. Con `fecha` (AAAA-MM-DD) se anota en ese día:
 * para lo que sí se hizo y quedó sin marcar. El registro guarda también cuándo
 * se anotó, así que en la planilla se ve que fue después.
 */
export const LimpiezaHechaSheet = ({ tarea, fecha, onClose }) => {
  const notify = useNotify();
  const [obs, setObs] = useState('');
  const crear = useSanidadMutation(sanidadService.limpiezas.create);

  useEffect(() => {
    setObs('');
  }, [tarea]);

  const enviar = () =>
    crear.mutate(
      {
        tarea: tarea.id,
        observaciones: obs.trim(),
        // Mediodía de esa jornada (va de 6 a. m. a 6 a. m.), siempre en el pasado
        ...(fecha ? { hecho_en: `${fecha}T12:00:00-05:00` } : {}),
      },
      {
        onSuccess: () => {
          notify.ok('Limpieza anotada', tarea.nombre);
          onClose();
        },
        onError: (err) => notify.fail(err, 'No se pudo anotar'),
      }
    );

  return (
    <Sheet
      open={!!tarea}
      onClose={onClose}
      title={fecha ? `Se hizo el ${formatDate(fecha)}` : 'Marcar como hecha'}
      description={tarea ? `${tarea.area}: ${tarea.nombre}` : ''}
      footer={
        <>
          <Button variant="ghost" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" className="flex-1" icon={Check} loading={crear.isPending} onClick={enviar}>
            Hecho
          </Button>
        </>
      }
    >
      {tarea?.procedimiento && (
        <Note tone="info">
          <span className="block font-medium text-light">Cómo se hace</span>
          {tarea.procedimiento}
          {(tarea.producto || tarea.concentracion) && (
            <span className="mt-1 block text-light/60">
              {[tarea.producto, tarea.concentracion].filter(Boolean).join(' · ')}
            </span>
          )}
        </Note>
      )}
      {fecha && (
        <Note>Solo si de verdad se hizo ese día. Queda anotado que se marcó después.</Note>
      )}
      <Field label="Observaciones (opcional)">
        <textarea
          className={cn(inputClass, 'min-h-[84px] resize-y')}
          value={obs}
          onChange={(e) => setObs(e.target.value)}
          placeholder="Ej.: faltó desengrasante, se usó jabón"
        />
      </Field>
    </Sheet>
  );
};

/** Botón "Hecho" de una tarea: anota al toque; el lápiz abre la hoja con observación. */
export const useMarcarLimpieza = () => {
  const notify = useNotify();
  const crear = useSanidadMutation(sanidadService.limpiezas.create);
  const [enCurso, setEnCurso] = useState(null);
  const marcar = (tarea) => {
    setEnCurso(tarea.id);
    crear.mutate(
      { tarea: tarea.id, observaciones: '' },
      {
        onSuccess: () => notify.ok('Limpieza anotada', tarea.nombre),
        onError: (err) => notify.fail(err, 'No se pudo anotar'),
        onSettled: () => setEnCurso(null),
      }
    );
  };
  return { marcar, enCurso };
};
