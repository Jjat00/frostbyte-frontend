import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Bell, BellOff, Loader2, Send, Share, Timer } from 'lucide-react';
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
 * Avisos al celular del equipo, en fase de prueba (solo admin).
 *
 * Activa los avisos en este celular y le manda pruebas, con espera para
 * comprobar si llegan con la pantalla bloqueada.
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
      <li>Vuelve a «Avisos al celular» desde el inicio.</li>
    </ol>
  </section>
);

const AvisosPage = () => {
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
        <h2 className="mb-1 text-[0.95rem] font-medium text-light">Avisos activos</h2>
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
        <h1 className="mb-5 text-[1.4rem] font-semibold text-light">Avisos al celular</h1>
        {renderBody()}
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
