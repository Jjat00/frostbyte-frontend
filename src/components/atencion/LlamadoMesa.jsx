import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useTakeCall } from '@/hooks/useTableCalls';

const waitingText = (since) => {
  const minutes = Math.floor((Date.now() - new Date(since)) / 60000);
  return minutes < 1 ? 'Acaba de llamar' : `Espera hace ${minutes} min`;
};

/** Una mesa que espera, con su botón "Voy". */
const LlamadoMesa = ({ call }) => {
  const take = useTakeCall();
  const [, tick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => tick((n) => n + 1), 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[1.05rem] font-semibold text-light">
            {call.table}, piso {call.floor}
          </p>
          <p className="text-[0.8rem] text-light/60">{waitingText(call.created_at)}</p>
        </div>
        <button
          type="button"
          onClick={() => take.mutate(call)}
          disabled={take.isPending}
          aria-label={`Voy a ${call.table}, piso ${call.floor}`}
          className="fb-btn fb-btn--lg fb-btn--solid min-w-24 shrink-0 disabled:opacity-50"
        >
          {take.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Voy'}
        </button>
      </div>
      {take.isError && (
        <p role="alert" className="mt-2 text-[0.8rem] text-red-400">
          {take.error?.response?.data?.detail || 'No se pudo confirmar. Intenta otra vez.'}
        </p>
      )}
    </div>
  );
};

export default LlamadoMesa;
