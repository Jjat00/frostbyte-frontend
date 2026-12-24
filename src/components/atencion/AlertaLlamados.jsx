import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useTeamCalls } from '@/hooks/useTableCalls';
import { playFrostbyteSound, unlockSoundOnTouch } from '@/lib/frostbyteSound';
import LlamadoMesa from './LlamadoMesa';

const REPEAT_MS = 30000;

/**
 * Respaldo de las notificaciones: con Frostbyte abierto en cualquier pantalla
 * del equipo, quien está en turno ve y oye los llamados. Fuera de turno no
 * aparece nada.
 */
const AlertaLlamados = () => {
  const { pathname } = useLocation();
  const { data } = useTeamCalls();
  const heard = useRef(new Set());
  const waiting = data?.on_duty ? data.waiting : [];
  const ids = waiting.map((call) => call.id).join(',');

  useEffect(() => unlockSoundOnTouch(), []);

  useEffect(() => {
    if (!ids) return undefined;
    const current = ids.split(',');
    if (current.some((id) => !heard.current.has(id))) playFrostbyteSound();
    heard.current = new Set(current);
    const interval = setInterval(playFrostbyteSound, REPEAT_MS);
    return () => clearInterval(interval);
  }, [ids]);

  // En /avisos los llamados ya son el contenido de la página.
  if (!waiting.length || pathname === '/avisos') return null;

  return (
    <section
      aria-label="Mesas que piden atención"
      aria-live="assertive"
      className="fixed inset-x-0 top-0 z-[65] mx-auto max-w-md px-3"
      style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
    >
      <div className="fb-sheet max-h-[60dvh] space-y-4 overflow-y-auto rounded-[18px] p-4">
        {waiting.map((call) => (
          <LlamadoMesa key={call.id} call={call} />
        ))}
      </div>
    </section>
  );
};

export default AlertaLlamados;
