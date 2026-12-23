import React, { useEffect, useState } from 'react';
import { Check, Thermometer } from 'lucide-react';
import { useUpdateRecepcion } from '@/hooks/useSanidad';
import { useAuthStore } from '@/stores/useAuthStore';
import { cn } from '@/lib/utils';
import { Button, DateInput, Field, Note, Sheet, YesNo, inputClass } from './ui';
import { useNotify } from './shared';
import { errorMessage, num, todayISO } from './utils';

const diaColombia = (iso) => (iso ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date(iso)) : '');

/**
 * Formulario de recepción de un insumo comprado: lo que se revisa al
 * recibirlo (Res. 2674 de 2013, art. 16). Se usa desde la planilla de
 * Recepción de Sanidad y desde las órdenes de compra de Inventario.
 * Escribir es solo del admin (lo decide la API).
 */

/** Desde un ítem de orden de compra (serializer de inventario). */
export const recepcionDesdeItem = (ordenId, item) => ({
  ordenId,
  itemId: item.id,
  insumo: item.raw_material_name,
  detalle: [item.quantity_purchased && `${num(item.quantity_purchased)} ${item.unit_abbreviation || ''}`, item.supplier || item.raw_material_supplier]
    .filter(Boolean)
    .join(' · '),
  valores: {
    ...item,
    observaciones: item.observaciones_recepcion,
    fecha: item.comprado_en,
    fecha_estimada: item.comprado_en_estimado,
  },
});

/** Desde una fila de la planilla de recepción de Sanidad. */
export const recepcionDesdeFila = (fila) => ({
  ordenId: fila.orden_id,
  itemId: fila.item_id,
  insumo: fila.insumo,
  detalle: [fila.cantidad && `${num(fila.cantidad)} ${fila.unidad || ''}`, fila.proveedor].filter(Boolean).join(' · '),
  valores: fila,
});

const vacio = (v) => (v === null || v === undefined ? '' : String(v));

const RecepcionSheet = ({ target, onClose }) => {
  const notify = useNotify();
  const [form, setForm] = useState(null);
  const guardar = useUpdateRecepcion();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!target) return;
    guardar.reset();
    const v = target.valores || {};
    setForm({
      lote: vacio(v.lote),
      fecha_vencimiento: vacio(v.fecha_vencimiento),
      registro_invima: vacio(v.registro_invima),
      temperatura_recepcion: v.temperatura_recepcion != null ? String(num(v.temperatura_recepcion)) : '',
      empaque_ok: v.empaque_ok ?? null,
      aceptado: v.aceptado ?? null,
      // Quien abre el formulario suele ser quien recibió: se propone su nombre
      recibido_por: vacio(v.recibido_por) || (v.revisado || v.recibido_en ? '' : user?.full_name || user?.first_name || ''),
      observaciones: vacio(v.observaciones),
      fecha_estimada: !!v.fecha_estimada,
      fecha_compra: diaColombia(v.fecha),
      fecha_compra_original: diaColombia(v.fecha),
      confirmar_fecha: false,
    });
  }, [target, user]);

  const set = (k, val) => setForm((f) => ({ ...f, [k]: val }));
  const temp = form?.temperatura_recepcion.replace(',', '.').trim();
  const tempValida = !temp || num(temp) !== null;

  // El backend la marca revisada solo con esto; si falta algo queda de borrador
  const completa = !!form && form.empaque_ok !== null && form.aceptado !== null && !!form.recibido_por.trim();

  const enviar = () =>
    guardar.mutate(
      {
        ordenId: target.ordenId,
        itemId: target.itemId,
        data: {
          lote: form.lote.trim(),
          fecha_vencimiento: form.fecha_vencimiento || null,
          registro_invima: form.registro_invima.trim(),
          temperatura_recepcion: temp ? temp : null,
          empaque_ok: form.empaque_ok,
          aceptado: form.aceptado,
          recibido_por: form.recibido_por.trim(),
          observaciones_recepcion: form.observaciones.trim(),
          // Fecha estimada de una compra vieja: se confirma (o corrige) solo
          // si el admin lo dice; editar lo demás no la da por buena.
          ...(form.fecha_estimada && form.fecha_compra && (form.confirmar_fecha || form.fecha_compra !== form.fecha_compra_original)
            ? { fecha_compra: form.fecha_compra }
            : {}),
        },
      },
      {
        onSuccess: () => {
          notify.ok(completa ? 'Recepción revisada' : 'Guardada como borrador', target.insumo);
          onClose();
        },
        onError: (err) => notify.fail(err, 'No se pudo guardar la recepción'),
      }
    );

  return (
    <Sheet
      open={!!target}
      onClose={onClose}
      size="lg"
      title="Recepción del insumo"
      description={target ? [target.insumo, target.detalle].filter(Boolean).join(' · ') : ''}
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
            disabled={!tempValida}
            onClick={enviar}
          >
            Guardar
          </Button>
        </>
      }
    >
      {form && (
        <>
          {form.fecha_estimada && (
            <Field label="Fecha de compra (estimada)">
              <div className="flex flex-wrap items-center gap-2">
                <DateInput value={form.fecha_compra} onChange={(v) => set('fecha_compra', v)} max={todayISO()} />
                <button
                  type="button"
                  aria-pressed={form.confirmar_fecha}
                  onClick={() => set('confirmar_fecha', !form.confirmar_fecha)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[0.8rem] transition-colors',
                    form.confirmar_fecha
                      ? 'border-secondary/60 bg-secondary/15 text-secondary'
                      : 'border-white/10 text-light/60 hover:bg-white/[0.06] hover:text-light'
                  )}
                >
                  <Check className="h-4 w-4" /> Esta fecha es la real
                </button>
              </div>
              <p className="mt-1 text-[0.72rem] text-light/50">
                Es una compra anterior al registro por ítem y la fecha sale de la orden. Corrígela o confírmala si la
                sabes; si no, sigue saliendo como aproximada.
              </p>
            </Field>
          )}
          <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
            <Field label="Lote">
              <input className={inputClass} value={form.lote} onChange={(e) => set('lote', e.target.value)} />
            </Field>
            <Field label="Fecha de vencimiento">
              <DateInput value={form.fecha_vencimiento} onChange={(v) => set('fecha_vencimiento', v)} />
            </Field>
            <Field label="Registro INVIMA">
              <input
                className={inputClass}
                value={form.registro_invima}
                onChange={(e) => set('registro_invima', e.target.value)}
                placeholder="RSA-0000000-2024"
              />
            </Field>
            <Field
              label="Temperatura al recibir (°C)"
              hint="Solo para refrigerados y congelados."
              error={!tempValida ? 'Escribe un número.' : undefined}
            >
              <input
                className={cn(inputClass, !tempValida && 'border-red-500/60')}
                inputMode="decimal"
                value={form.temperatura_recepcion}
                onChange={(e) => set('temperatura_recepcion', e.target.value.replace(/[^0-9,.-]/g, ''))}
              />
            </Field>
          </div>
          <Field label="Empaque en buen estado">
            <YesNo value={form.empaque_ok} onChange={(v) => set('empaque_ok', v)} />
          </Field>
          <Field label="Aceptado">
            <YesNo value={form.aceptado} onChange={(v) => set('aceptado', v)} />
          </Field>
          {form.aceptado === false && (
            <Note icon={Thermometer} tone="warn">
              Si se rechazó, anota el motivo en observaciones (empaque roto, vencido, temperatura alta).
            </Note>
          )}
          <Field label="Recibido por">
            <input
              className={inputClass}
              value={form.recibido_por}
              onChange={(e) => set('recibido_por', e.target.value)}
            />
          </Field>
          {!completa && (
            <Note>
              Queda como revisada cuando marcas el empaque, si se aceptó y quién la recibió. Si falta algo, se guarda
              como borrador y sigue saliendo sin revisar.
            </Note>
          )}
          {guardar.error && (
            <Note tone="bad">{errorMessage(guardar.error)}</Note>
          )}
          <Field label="Observaciones">
            <textarea
              className={cn(inputClass, 'min-h-[72px] resize-y')}
              value={form.observaciones}
              onChange={(e) => set('observaciones', e.target.value)}
            />
          </Field>
        </>
      )}
    </Sheet>
  );
};

export default RecepcionSheet;
