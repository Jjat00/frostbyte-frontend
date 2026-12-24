import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ConciergeBell, Loader2, X } from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { tableCallsService } from '@/services/tableCalls.service';

// Cuánto se queda en pantalla "Laura ya va" antes de volver a ofrecer el botón.
const TAKEN_VISIBLE_MS = 3 * 60 * 1000;
const FLOATING =
  'fixed left-4 z-40 bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-6';

const statusText = (call) => {
  if (call.status === 'taken') {
    return { title: `${call.taken_by} ya va`, detail: 'En un momento está en tu mesa.' };
  }
  if (call.unanswered || call.status === 'closed') {
    return {
      title: 'Estamos a tope',
      detail: 'Nadie ha podido responder. Si puedes, acércate a la barra.',
    };
  }
  return { title: 'Ya avisamos al equipo', detail: 'Alguien va en un momento.' };
};

/**
 * Botón "Pedir atención" de la mesa. Solo aparece si está activado en el panel,
 * el local está abierto y hay alguien en turno a quien le suene: así nunca
 * promete algo que no pasa. Apagado, lo sigue viendo el equipo para practicar.
 */
const PedirAtencion = ({ tableNumber, floor, tableLabel }) => {
  const queryClient = useQueryClient();
  const storageKey = `frostbyte_call_${floor}_${tableNumber}`;
  // "id|llave": la llave para cancelar solo la tiene quien lo pidió.
  const [stored, setStored] = useState(() => sessionStorage.getItem(storageKey) || '');
  const [callId, cancelKey] = stored.split('|');
  const restored = useRef(Boolean(stored));
  const [confirming, setConfirming] = useState(false);

  const { data: available } = useQuery({
    queryKey: ['table-calls', 'availability'],
    queryFn: tableCallsService.isAvailable,
    staleTime: 30000,
    refetchInterval: 60000,
    refetchOnWindowFocus: true,
  });

  const { data: call, error } = useQuery({
    queryKey: ['table-calls', callId],
    queryFn: () => tableCallsService.get(callId),
    enabled: Boolean(callId),
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: (query) => (query.state.data?.status === 'waiting' ? 5000 : false),
  });

  const forget = () => {
    sessionStorage.removeItem(storageKey);
    setStored('');
  };

  const create = useMutation({
    mutationFn: () => tableCallsService.create(tableNumber, floor),
    onSuccess: (created) => {
      queryClient.setQueryData(['table-calls', created.id], created);
      const value = `${created.id}|${created.cancel_key || ''}`;
      sessionStorage.setItem(storageKey, value);
      restored.current = false;
      setStored(value);
      setConfirming(false);
    },
  });

  const cancel = useMutation({
    mutationFn: () => tableCallsService.cancel(callId, cancelKey),
    // Si alguien ya iba en camino, se muestra eso en vez de esconderlo.
    onSuccess: (updated) => {
      if (updated.status === 'taken') {
        queryClient.setQueryData(['table-calls', callId], updated);
      } else {
        forget();
      }
    },
  });

  const status = call?.status;
  useEffect(() => {
    // Un llamado viejo que ya se cerró no le dice nada a quien vuelve a la carta.
    if (status === 'closed' && restored.current) forget();
    if (status !== 'taken') return undefined;
    const elapsed = (call.taken_seconds_ago || 0) * 1000;
    const timeout = setTimeout(forget, Math.max(0, TAKEN_VISIBLE_MS - elapsed));
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, callId, call?.taken_seconds_ago]);

  useEffect(() => {
    if (error?.status === 404) forget();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  if (callId && call) {
    const { title, detail } = statusText(call);
    const waiting = status === 'waiting';
    return (
      <div className={`${FLOATING} right-20 max-w-sm`}>
        <div className="fb-sheet flex items-start gap-3 rounded-[18px] p-4">
          <div className="min-w-0 flex-1" role="status">
            <p className="text-[0.95rem] font-semibold text-light">{title}</p>
            <p className="mt-0.5 text-[0.8rem] leading-relaxed text-light/65">{detail}</p>
            {waiting && cancelKey && (
              <button
                type="button"
                onClick={() => cancel.mutate()}
                disabled={cancel.isPending}
                className="-mb-2 min-h-11 text-[0.8rem] text-light/60 underline underline-offset-4 hover:text-light disabled:opacity-50"
              >
                Ya no lo necesito
              </button>
            )}
            {cancel.isError && (
              <p className="text-[0.8rem] text-red-400">No se pudo cancelar. Intenta otra vez.</p>
            )}
          </div>
          {!waiting && (
            <button
              type="button"
              onClick={forget}
              aria-label="Cerrar"
              className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center text-light/60 hover:text-light"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!available && !confirming) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          create.reset();
          setConfirming(true);
        }}
        className={`${FLOATING} fb-btn fb-btn--solid min-h-12 rounded-full px-5`}
      >
        {create.isPending ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <ConciergeBell className="h-5 w-5" />
        )}
        Pedir atención
      </button>
      <ConfirmDialog
        open={confirming}
        icon={ConciergeBell}
        title="Pedir atención"
        message={`Le avisamos al equipo que vaya a ${tableLabel}, piso ${floor}.`}
        confirmLabel="Avisar"
        loading={create.isPending}
        onConfirm={() => create.mutate()}
        onCancel={() => setConfirming(false)}
      >
        {create.isError && (
          <p role="alert" className="text-[0.85rem] text-red-400">
            {create.error.status ? create.error.message : 'Sin conexión. Intenta otra vez.'}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
};

export default PedirAtencion;
