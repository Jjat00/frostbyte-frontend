import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  FileText,
  FolderOpen,
  Pencil,
  Plus,
  Printer,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAuthStore } from '@/stores/useAuthStore';
import { sanidadService } from '@/services/sanidad.service';
import { useSanidadList, useSanidadMutation } from '@/hooks/useSanidad';
import { cn } from '@/lib/utils';
import {
  Badge,
  Button,
  Card,
  Choice,
  DateInput,
  Empty,
  ErrorBox,
  Field,
  Note,
  PageHeader,
  Sheet,
  Spinner,
  Switch,
  inputClass,
} from './ui';
import { useNotify } from './shared';
import { ESTADO_DOC, TIPOS_DOC, docEstado, formatDate, todayISO } from './utils';

const VIGENCIA = { certificado_medico: 365, curso_manipulacion: 365, dotacion: 120 };

const DETALLE_PLACEHOLDER = {
  certificado_medico: 'Exámenes: KOH de uñas, frotis de garganta, coprológico',
  curso_manipulacion: 'Curso de 10 horas, certificado n.º 1234',
  dotacion: '2 camisas, 1 delantal, 1 gorro, 1 par de zapatos antideslizantes',
};

const ENTIDAD_PLACEHOLDER = {
  certificado_medico: 'IPS que lo expide',
  curso_manipulacion: 'Entidad que dictó el curso',
  dotacion: 'Quién entrega (Frostbyte)',
};

/** Último documento de cada tipo (el más reciente por fecha). */
const ultimosPorTipo = (docs = []) => {
  const out = {};
  for (const d of docs) {
    if (!out[d.tipo] || d.fecha > out[d.tipo].fecha) out[d.tipo] = d;
  }
  return out;
};

const ManipuladorSheet = ({ persona, onClose }) => {
  const notify = useNotify();
  const [form, setForm] = useState({ nombre: '', cedula: '', cargo: '', activo: true });
  const esNuevo = persona && !persona.id;

  useEffect(() => {
    if (persona) {
      setForm({
        nombre: persona.nombre || '',
        cedula: persona.cedula || '',
        cargo: persona.cargo ?? 'Auxiliar de barra, cocina y servicio',
        activo: persona.activo ?? true,
      });
    }
  }, [persona]);

  const guardar = useSanidadMutation((data) =>
    esNuevo ? sanidadService.manipuladores.create(data) : sanidadService.manipuladores.update(persona.id, data)
  );
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const enviar = () =>
    guardar.mutate(
      { nombre: form.nombre.trim(), cedula: form.cedula.trim(), cargo: form.cargo.trim(), activo: form.activo },
      {
        onSuccess: () => {
          notify.ok(esNuevo ? 'Persona agregada' : 'Datos guardados');
          onClose();
        },
        onError: (err) => notify.fail(err),
      }
    );

  return (
    <Sheet
      open={!!persona}
      onClose={onClose}
      title={esNuevo ? 'Nuevo manipulador' : 'Editar manipulador'}
      footer={
        <>
          <Button variant="ghost" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            loading={guardar.isPending}
            disabled={!form.nombre.trim()}
            onClick={enviar}
          >
            Guardar
          </Button>
        </>
      }
    >
      <Field label="Nombre completo">
        <input className={inputClass} value={form.nombre} onChange={(e) => set('nombre', e.target.value)} />
      </Field>
      <Field label="Cédula">
        <input
          className={inputClass}
          inputMode="numeric"
          value={form.cedula}
          onChange={(e) => set('cedula', e.target.value)}
        />
      </Field>
      <Field label="Cargo">
        <input className={inputClass} value={form.cargo} onChange={(e) => set('cargo', e.target.value)} />
      </Field>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[0.85rem] text-light">Activo</p>
          <p className="text-[0.72rem] text-light/40">
            Si ya no trabaja aquí, desactívalo: su historial se conserva para la visita.
          </p>
        </div>
        <Switch checked={form.activo} onChange={(v) => set('activo', v)} label="Activo" />
      </div>
    </Sheet>
  );
};

const DocumentoSheet = ({ doc, onClose }) => {
  const notify = useNotify();
  const [form, setForm] = useState(null);
  const esNuevo = doc && !doc.id;

  useEffect(() => {
    if (doc) {
      setForm({
        tipo: doc.tipo || 'certificado_medico',
        fecha: doc.fecha || todayISO(),
        vence: doc.vence || '',
        entidad: doc.entidad || '',
        detalle: doc.detalle || '',
      });
    }
  }, [doc]);

  const guardar = useSanidadMutation((data) =>
    esNuevo ? sanidadService.documentos.create(data) : sanidadService.documentos.update(doc.id, data)
  );
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const enviar = () =>
    guardar.mutate(
      {
        manipulador: doc.manipulador,
        tipo: form.tipo,
        fecha: form.fecha,
        vence: form.vence || null,
        entidad: form.entidad.trim(),
        detalle: form.detalle.trim(),
      },
      {
        onSuccess: () => {
          notify.ok(esNuevo ? 'Documento anotado' : 'Documento guardado');
          onClose();
        },
        onError: (err) => notify.fail(err),
      }
    );

  const tipoLabel = TIPOS_DOC.find((t) => t.value === form?.tipo)?.label || '';

  return (
    <Sheet
      open={!!doc}
      onClose={onClose}
      title={esNuevo ? 'Anotar documento' : 'Editar documento'}
      description={doc?.manipulador_nombre}
      footer={
        <>
          <Button variant="ghost" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            loading={guardar.isPending}
            disabled={!form?.fecha}
            onClick={enviar}
          >
            Guardar
          </Button>
        </>
      }
    >
      {form && (
        <>
          <Field label="Tipo">
            <Choice
              options={TIPOS_DOC.map((t) => ({ value: t.value, label: t.label }))}
              value={form.tipo}
              onChange={(v) => set('tipo', v)}
              disabled={!esNuevo}
            />
          </Field>
          <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
            <Field label={form.tipo === 'dotacion' ? 'Fecha de entrega' : 'Fecha de expedición'}>
              <DateInput value={form.fecha} onChange={(v) => set('fecha', v)} max={todayISO()} />
            </Field>
            <Field
              label="Vence"
              hint={`Si lo dejas vacío se calcula solo: ${VIGENCIA[form.tipo]} días después de la fecha.`}
            >
              <DateInput value={form.vence} onChange={(v) => set('vence', v)} min={form.fecha || undefined} />
            </Field>
          </div>
          <Field label={form.tipo === 'dotacion' ? 'Quién entrega' : 'Entidad'}>
            <input
              className={inputClass}
              value={form.entidad}
              onChange={(e) => set('entidad', e.target.value)}
              placeholder={ENTIDAD_PLACEHOLDER[form.tipo]}
            />
          </Field>
          <Field label={form.tipo === 'dotacion' ? 'Qué se entregó' : 'Detalle'}>
            <textarea
              className={cn(inputClass, 'min-h-[84px] resize-y')}
              value={form.detalle}
              onChange={(e) => set('detalle', e.target.value)}
              placeholder={DETALLE_PLACEHOLDER[form.tipo]}
            />
          </Field>
          <Note icon={FolderOpen}>
            Guarda el papel original de {tipoLabel.toLowerCase()} en la carpeta física de Sanidad. Aquí solo
            quedan las fechas para avisar antes de que venza.
          </Note>
        </>
      )}
    </Sheet>
  );
};

const PersonaCard = ({ persona, admin, onEdit, onAddDoc, onEditDoc, onDeleteDoc }) => {
  const [abierta, setAbierta] = useState(false);
  const ultimos = ultimosPorTipo(persona.documentos);
  const docs = [...(persona.documentos || [])].sort((a, b) => (a.fecha < b.fecha ? 1 : -1));

  return (
    <div className={cn('fb-card p-4', !persona.activo && 'opacity-60')}>
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.04] text-[0.85rem] font-medium text-light">
          {persona.nombre.charAt(0)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[0.9rem] font-medium text-light">{persona.nombre}</p>
          <p className="text-[0.72rem] text-light/45">
            {[persona.cedula && `C.C. ${persona.cedula}`, persona.cargo].filter(Boolean).join(' · ')}
          </p>
        </div>
        {!persona.activo && <Badge>Inactivo</Badge>}
        {admin && (
          <button
            type="button"
            onClick={onEdit}
            className="rounded-lg p-2 text-light/40 hover:bg-white/[0.06] hover:text-light"
            aria-label={`Editar ${persona.nombre}`}
          >
            <Pencil className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Tres columnas solo si la tarjeta da el ancho; si no, una fila por documento */}
      <div className="@container mt-3">
        <div className="grid grid-cols-1 gap-1.5 @min-[20rem]:grid-cols-3">
          {TIPOS_DOC.map((t) => {
            const doc = ultimos[t.value];
            const est = ESTADO_DOC[docEstado(doc)];
            return (
              <div key={t.value} className="fb-inset flex flex-wrap items-center gap-x-2 px-2.5 py-2 @min-[20rem]:block">
                <p className="flex-1 text-[0.68rem] text-light/50">{t.short}</p>
                <Badge tone={est.tone} className="@min-[20rem]:mt-1">
                  {est.label}
                </Badge>
                {doc?.vence && <p className="w-full text-[0.66rem] text-light/40 @min-[20rem]:mt-1">vence {formatDate(doc.vence)}</p>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setAbierta((v) => !v)}
          className="flex flex-1 items-center gap-1.5 py-2.5 text-[0.75rem] text-light/55 hover:text-light"
        >
          <ChevronDown className={cn('h-4 w-4 transition-transform', abierta && 'rotate-180')} />
          {docs.length === 0 ? 'Sin documentos' : `${docs.length} ${docs.length === 1 ? 'documento' : 'documentos'}`}
        </button>
        {admin && (
          <Button icon={Plus} className="px-3 py-2" onClick={onAddDoc}>
            Documento
          </Button>
        )}
      </div>

      {abierta && docs.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {docs.map((d) => {
            const est = ESTADO_DOC[docEstado(d)];
            const vigente = ultimos[d.tipo]?.id === d.id;
            return (
              <li key={d.id} className="fb-inset px-3 py-2.5">
                <div className="flex items-start gap-2">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-light/40" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.8rem] text-light">{d.tipo_display}</p>
                    <p className="text-[0.7rem] text-light/45">
                      {formatDate(d.fecha)}
                      {d.vence && ` · vence ${formatDate(d.vence)}`}
                      {d.entidad && ` · ${d.entidad}`}
                    </p>
                    {d.detalle && <p className="mt-1 text-[0.72rem] text-light/60">{d.detalle}</p>}
                  </div>
                  {vigente ? <Badge tone={est.tone}>{est.label}</Badge> : <Badge>Anterior</Badge>}
                </div>
                {(admin || d.tipo === 'dotacion') && (
                  <div className="mt-1.5 flex items-center justify-end gap-1">
                    {d.tipo === 'dotacion' && (
                      <Link
                        to={`/sanidad/planillas/dotacion/${d.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[0.72rem] text-secondary hover:bg-white/[0.06]"
                      >
                        <Printer className="h-3.5 w-3.5" /> Acta
                      </Link>
                    )}
                    {admin && (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditDoc(d)}
                          className="rounded-lg p-1.5 text-light/40 hover:bg-white/[0.06] hover:text-light"
                          aria-label="Editar documento"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteDoc(d)}
                          className="rounded-lg p-1.5 text-light/40 hover:bg-red-500/10 hover:text-red-300"
                          aria-label="Borrar documento"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

const PersonalPage = () => {
  const { isAdmin } = useAuthStore();
  const admin = isAdmin();
  const notify = useNotify();
  const [editPersona, setEditPersona] = useState(null);
  const [editDoc, setEditDoc] = useState(null);
  const [borrarDoc, setBorrarDoc] = useState(null);
  const [verInactivos, setVerInactivos] = useState(false);

  const q = useSanidadList('manipuladores');
  const borrarMut = useSanidadMutation((id) => sanidadService.documentos.remove(id));
  const personas = q.data || [];
  const inactivos = personas.filter((p) => !p.activo).length;
  const visibles = useMemo(
    () => personas.filter((p) => verInactivos || p.activo),
    [personas, verInactivos]
  );

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PageHeader
        title="Personal"
        description="Manipuladores de alimentos con su certificado médico, curso de manipulación y entregas de dotación."
        actions={
          admin && (
            <Button icon={UserPlus} onClick={() => setEditPersona({})}>
              Agregar persona
            </Button>
          )
        }
      />

      <Note icon={FolderOpen} tone="info">
        La app no guarda archivos: el papel original de cada certificado, curso y acta firmada va en la carpeta
        física de Sanidad. Aquí se anotan las fechas para saber qué está vigente, qué vence en 30 días y qué falta.
        {!admin && ' Los documentos los anota el admin.'}
      </Note>

      {q.isLoading ? (
        <Spinner />
      ) : q.error ? (
        <ErrorBox error={q.error} onRetry={q.refetch} />
      ) : personas.length === 0 ? (
        <Card>
          <Empty icon={Users}>
            No hay manipuladores registrados.{' '}
            {admin ? 'Agrega a cada persona que prepara o sirve alimentos.' : 'Pídele al admin que los agregue.'}
          </Empty>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {visibles.map((p) => (
              <PersonaCard
                key={p.id}
                persona={p}
                admin={admin}
                onEdit={() => setEditPersona(p)}
                onAddDoc={() => setEditDoc({ manipulador: p.id, manipulador_nombre: p.nombre })}
                onEditDoc={(d) => setEditDoc(d)}
                onDeleteDoc={(d) => setBorrarDoc(d)}
              />
            ))}
          </div>
          {inactivos > 0 && (
            <button
              type="button"
              onClick={() => setVerInactivos((v) => !v)}
              className="py-2.5 text-[0.75rem] text-light/50 hover:text-light"
            >
              {verInactivos ? 'Ocultar inactivos' : `Ver ${inactivos} inactivo${inactivos === 1 ? '' : 's'}`}
            </button>
          )}
        </>
      )}

      {admin && (
        <>
          <ManipuladorSheet persona={editPersona} onClose={() => setEditPersona(null)} />
          <DocumentoSheet doc={editDoc} onClose={() => setEditDoc(null)} />
        </>
      )}
      <ConfirmDialog
        open={!!borrarDoc}
        tone="danger"
        icon={Trash2}
        title="Borrar documento"
        message={
          borrarDoc
            ? `Se borra ${borrarDoc.tipo_display?.toLowerCase()} de ${borrarDoc.manipulador_nombre} (${formatDate(
                borrarDoc.fecha
              )}). El papel de la carpeta no se toca.`
            : ''
        }
        confirmLabel="Borrar"
        loading={borrarMut.isPending}
        onCancel={() => setBorrarDoc(null)}
        onConfirm={() =>
          borrarMut.mutate(borrarDoc.id, {
            onSuccess: () => {
              notify.ok('Documento borrado');
              setBorrarDoc(null);
            },
            onError: (err) => notify.fail(err, 'No se pudo borrar'),
          })
        }
      />
    </div>
  );
};

export default PersonalPage;
