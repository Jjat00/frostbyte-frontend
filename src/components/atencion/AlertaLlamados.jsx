import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import { useTeamCalls } from '@/hooks/useTableCalls';
import { syncSubscription } from '@/services/push.service';
import { addManifest } from '@/lib/push';
import { playFrostbyteSound, unlockSoundOnTouch } from '@/lib/frostbyteSound';
import LlamadoMesa from './LlamadoMesa';

const REPEAT_MS = 30000;
// Con datos más viejos que esto, la mesa ya pudo ser atendida: no suena.
const FRESH_MS = 20000;

/**
 * Respaldo de las notificaciones: con Frostbyte abierto en cualquier pantalla
 * del equipo, quien está en turno ve y oye los llamados. Fuera de turno no
 * aparece nada.
 */
const AlertaLlamados = () => {
  const { pathname } = useLocation();
  const userId = useAuthStore((state) => state.user?.id);
  const { data, isError, dataUpdatedAt } = useTeamCalls();
  const heard = useRef(new Set());
  const updatedAt = useRef(0);
  updatedAt.current = dataUpdatedAt;
  // Con error no se insiste: los datos guardados pueden ser de un llamado ya
  // atendido o de una sesión vencida.
  const waiting = data?.on_duty && !isError ? data.waiting : [];
  const ids = waiting.map((call) => call.id).join(',');

  useEffect(() => unlockSoundOnTouch(), []);

  // Se puede instalar desde cualquier pantalla del equipo, nunca desde la carta.
  useEffect(() => addManifest(), []);

  // Si en este celular entró otra persona, los avisos pasan a ser suyos.
  useEffect(() => {
    if (userId) syncSubscription().catch(() => {});
  }, [userId]);

  useEffect(() => {
    if (!ids) return undefined;
    const current = ids.split(',');
    const ring = () => {
      if (Date.now() - updatedAt.current < FRESH_MS) playFrostbyteSound();
    };
    if (current.some((id) => !heard.current.has(id))) ring();
    heard.current = new Set(current);
    const interval = setInterval(ring, REPEAT_MS);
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
