import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Bell, BellOff, Download, Loader2, Play, Send, Share, Timer } from 'lucide-react';
import LlamadoMesa from '@/components/atencion/LlamadoMesa';
import { useSetOnDuty, useTeamCalls } from '@/hooks/useTableCalls';
import { playFrostbyteSound, SOUND_URL } from '@/lib/frostbyteSound';
import { pushService } from '@/services/push.service';
import {
  addManifest,
  getSubscription,
  isInstalled,
  isIOS,
  isPushSupported,
  subscribe,
} from '@/lib/push';

/**
 * Atención en mesas, para el equipo: empezar turno, ver y tomar los llamados,
 * y activar en este celular los avisos que suenan con la pantalla bloqueada.
 */

const TESTS = [
  { minutes: 0, label: 'Enviar ahora', icon: Send },
  { minutes: 1, label: 'Enviar en 1 minuto', icon: Timer },
  { minutes: 20, label: 'Enviar en 20 minutos', icon: Timer },
];

const errorText = (error, fallback) => error?.response?.data?.detail || fallback;

const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });

const InstallSteps = () => (
  <section className="fb-card p-5">
    <h2 className="mb-3 text-[0.95rem] font-medium text-light">Primero, instala Frostbyte</h2>
    <p className="mb-4 text-[0.85rem] leading-relaxed text-light/60">
      En iPhone los avisos solo funcionan desde el ícono de la pantalla de inicio.
    </p>
    <ol className="list-decimal space-y-2 pl-5 text-[0.85rem] leading-relaxed text-light/80">
      <li>
        Toca Compartir <Share className="inline h-4 w-4 align-text-bottom" aria-hidden="true" /> en
        Safari.
      </li>
      <li>Elige «Añadir a pantalla de inicio» y deja activo «Abrir como app web» si aparece.</li>
      <li>Abre Frostbyte desde el ícono nuevo e inicia sesión otra vez.</li>
      <li>Entra a «Atención en mesas» desde el inicio y activa los avisos.</li>
    </ol>
  </section>
);

const Turno = ({ data }) => {
  const setOnDuty = useSetOnDuty();
  const onDuty = data.on_duty;
  return (
    <section className="fb-card p-5">
      <h2 className="flex items-center gap-2 text-[0.95rem] font-medium text-light">
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${onDuty ? 'bg-green-500' : 'bg-light/30'}`}
        />
        {onDuty ? 'Estás en turno' : 'No estás en turno'}
      </h2>
      <p className="mb-4 mt-1 text-[0.85rem] leading-relaxed text-light/60">
        {onDuty
          ? 'Te avisamos cuando una mesa llame. El turno termina solo al cerrar el local.'
          : 'Empieza tu turno para recibir los llamados de las mesas.'}
      </p>
      <button
        type="button"
        onClick={() => setOnDuty.mutate(!onDuty)}
        disabled={setOnDuty.isPending}
        className={`fb-btn fb-btn--lg w-full disabled:opacity-50 ${onDuty ? '' : 'fb-btn--solid'}`}
      >
        {setOnDuty.isPending && <Loader2 className="h-5 w-5 animate-spin" />}
        {onDuty ? 'Terminar turno' : 'Empezar turno'}
      </button>
      {setOnDuty.isError && (
        <p role="alert" className="mt-3 text-[0.85rem] text-red-400">
          No se pudo cambiar el turno. Intenta otra vez.
        </p>
      )}
      {data.team.length > 0 && (
        <p className="mt-4 text-[0.8rem] text-light/60">En turno: {data.team.join(', ')}</p>
      )}
      {onDuty && (
        <Link
          to="/mesa/2/1"
          className="mt-2 inline-flex min-h-11 items-center text-[0.8rem] text-light/60 underline underline-offset-4 hover:text-light"
        >
          Practicar desde la mesa 1, piso 2
        </Link>
      )}
    </section>
  );
};

const Llamados = ({ data }) => (
  <section className="fb-card p-5" aria-live="polite">
    <h2 className="mb-4 text-[0.95rem] font-medium text-light">Mesas que llaman</h2>
    {data.waiting.length ? (
      <div className="space-y-5">
        {data.waiting.map((call) => (
          <LlamadoMesa key={call.id} call={call} />
        ))}
      </div>
    ) : (
      <p className="text-[0.85rem] text-light/60">Ninguna mesa está esperando.</p>
    )}
    {data.taken.length > 0 && (
      <ul className="mt-5 space-y-2 text-[0.8rem] text-light/60">
        {data.taken.map((call) => (
          <li key={call.id} className="flex justify-between gap-3">
            <span>
              {call.table}, piso {call.floor}
            </span>
            <span>
              {call.mine ? 'Vas tú' : `Va ${call.taken_by}`} · {formatTime(call.taken_at)}
            </span>
          </li>
        ))}
      </ul>
    )}
  </section>
);

const Sonido = () => (
  <section className="fb-card p-5">
    <h2 className="mb-1 text-[0.95rem] font-medium text-light">Sonido de Frostbyte</h2>
    <p className="mb-4 text-[0.85rem] leading-relaxed text-light/60">
      {isIOS()
        ? 'Suena así cuando tienes Frostbyte abierto. Con el iPhone bloqueado suena el tono normal, porque Apple no deja cambiarlo.'
        : 'Suena así cuando tienes Frostbyte abierto. Para que también suene con el celular bloqueado, ponlo una vez en los ajustes:'}
    </p>
    {!isIOS() && (
      <ol className="mb-4 list-decimal space-y-2 pl-5 text-[0.85rem] leading-relaxed text-light/80">
        <li>Descarga el sonido.</li>
        <li>Envíate un aviso de prueba y mantenlo presionado.</li>
        <li>Entra a la configuración de ese aviso y toca «Sonido».</li>
        <li>Elige el archivo «frostbyte» de tus descargas.</li>
      </ol>
    )}
    <div className="flex flex-wrap gap-3">
      <button type="button" onClick={playFrostbyteSound} className="fb-btn min-h-11 flex-1">
        <Play className="h-4 w-4" />
        Escuchar
      </button>
      {!isIOS() && (
        <a href={SOUND_URL} download="frostbyte.mp3" className="fb-btn min-h-11 flex-1">
          <Download className="h-4 w-4" />
          Descargar
        </a>
      )}
    </div>
  </section>
);

const AvisosPage = () => {
  const { data: team, isError: teamFailed } = useTeamCalls();
  const [endpoint, setEndpoint] = useState(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(null);
  const [message, setMessage] = useState(null);

  const supported = isPushSupported();
  const needsInstall = isIOS() && !isInstalled();

  const { data: config, isError: configFailed } = useQuery({
    queryKey: ['push-config'],
    queryFn: pushService.getConfig,
  });

  useEffect(() => addManifest(), []);

  // Si el celular ya estaba suscrito se registra de nuevo: así el servidor se
  // entera aunque haya perdido la suscripción o haya entrado otra persona.
  useEffect(() => {
    if (!supported || needsInstall) {
      setChecking(false);
      return undefined;
    }
    let active = true;
    (async () => {
      try {
        const current = await getSubscription();
        if (current && Notification.permission === 'granted') {
          await pushService.subscribe(current.toJSON());
          if (active) setEndpoint(current.endpoint);
        }
      } catch {
        if (active) setMessage({ error: true, text: 'No se pudo revisar el estado de los avisos.' });
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [supported, needsInstall]);

  const run = useCallback(async (id, action, fallback) => {
    setBusy(id);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      if (error?.response?.data?.code === 'expired') setEndpoint(null);
      setMessage({ error: true, text: errorText(error, fallback) });
    } finally {
      setBusy(null);
    }
  }, []);

  const activate = () =>
    run(
      'activate',
      async () => {
        const subscription = await subscribe(config.public_key);
        if (!subscription) {
          setMessage({
            error: true,
            text: 'No diste permiso. Actívalo en los ajustes de notificaciones del celular.',
          });
          return;
        }
        await pushService.subscribe(subscription.toJSON());
        setEndpoint(subscription.endpoint);
        setMessage({ text: 'Listo, este celular ya recibe avisos.' });
      },
      'No se pudieron activar los avisos.',
    );

  const deactivate = () =>
    run(
      'deactivate',
      async () => {
        await pushService.unsubscribe(endpoint);
        const current = await getSubscription();
        await current?.unsubscribe();
        setEndpoint(null);
        setMessage({ text: 'Este celular ya no recibe avisos.' });
      },
      'No se pudieron desactivar los avisos.',
    );

  const sendTest = (minutes) =>
    run(
      `test-${minutes}`,
      async () => {
        const { send_at: sendAt } = await pushService.sendTest(endpoint, minutes);
        setMessage({
          text: minutes
            ? `Sale a las ${formatTime(sendAt)}. Cierra Frostbyte y bloquea el celular.`
            : 'Enviado. Debe aparecer en unos segundos.',
        });
      },
      'No se pudo enviar la prueba.',
    );

  const renderBody = () => {
    if (needsInstall) return <InstallSteps />;
    if (!supported) {
      return (
        <p className="fb-card p-5 text-[0.85rem] leading-relaxed text-light/70">
          Este navegador no admite avisos. Usa Chrome en Android, o Safari en un iPhone con iOS
          16.4 o posterior.
        </p>
      );
    }
    if (configFailed || (config && !config.enabled)) {
      return (
        <p className="fb-card p-5 text-[0.85rem] leading-relaxed text-light/70">
          {configFailed
            ? 'No se pudo cargar la configuración. Revisa la conexión y vuelve a entrar.'
            : 'Los avisos no están configurados en el servidor.'}
        </p>
      );
    }
    if (checking || !config) {
      return (
        <div className="flex justify-center py-10" role="status" aria-label="Cargando">
          <Loader2 className="h-6 w-6 animate-spin text-light/50" />
        </div>
      );
    }
    if (!endpoint) {
      return (
        <section className="fb-card p-5">
          <p className="mb-4 text-[0.85rem] leading-relaxed text-light/70">
            El celular te va a pedir permiso para mostrar notificaciones. Acéptalo.
          </p>
          <button
            type="button"
            onClick={activate}
            disabled={Boolean(busy)}
            className="fb-btn fb-btn--lg fb-btn--solid w-full disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Bell className="h-5 w-5" />}
            Activar avisos
          </button>
        </section>
      );
    }
    return (
      <section className="fb-card p-5">
        <h2 className="mb-1 text-[0.95rem] font-medium text-light">Avisos activos en este celular</h2>
        <p className="mb-4 text-[0.85rem] leading-relaxed text-light/60">
          Las pruebas llegan solo a este celular y dicen a qué hora salieron.
        </p>
        <div className="space-y-3">
          {TESTS.map(({ minutes, label, icon: Icon }) => (
            <button
              key={minutes}
              type="button"
              onClick={() => sendTest(minutes)}
              disabled={Boolean(busy)}
              className={`fb-btn fb-btn--lg w-full disabled:opacity-50 ${
                minutes === 0 ? 'fb-btn--solid' : ''
              }`}
            >
              {busy === `test-${minutes}` ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Icon className="h-5 w-5" />
              )}
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={deactivate}
          disabled={Boolean(busy)}
          className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 text-[0.8rem] text-light/50 transition-colors hover:text-light disabled:opacity-50"
        >
          <BellOff className="h-4 w-4" />
          Desactivar en este celular
        </button>
      </section>
    );
  };

  return (
    <div className="fb-screen fb-screen--plain min-h-screen">
      <main
        className="mx-auto w-full max-w-md px-4 pb-10"
        style={{ paddingTop: 'max(1.25rem, env(safe-area-inset-top))' }}
      >
        <Link
          to="/home"
          className="mb-4 inline-flex min-h-11 items-center gap-2 text-[0.85rem] text-light/60 hover:text-light"
        >
          <ArrowLeft className="h-4 w-4" />
          Inicio
        </Link>
        <h1 className="mb-5 text-[1.4rem] font-semibold text-light">Atención en mesas</h1>
        <div className="space-y-4">
          {teamFailed && !team && (
            <p role="alert" className="fb-card p-5 text-[0.85rem] text-light/70">
              No se pudieron cargar los llamados. Revisa la conexión.
            </p>
          )}
          {team && team.waiting.length > 0 && <Llamados data={team} />}
          {team && <Turno data={team} />}
          {renderBody()}
          {endpoint && <Sonido />}
          {team && team.waiting.length === 0 && <Llamados data={team} />}
        </div>
        <p
          role="status"
          className={`mt-4 min-h-6 text-[0.85rem] leading-relaxed ${
            message?.error ? 'text-red-400' : 'text-light/80'
          }`}
        >
          {message?.text}
        </p>
      </main>
    </div>
  );
};

export default AvisosPage;
