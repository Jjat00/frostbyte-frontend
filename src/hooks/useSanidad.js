import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sanidadService } from '@/services/sanidad.service';

/**
 * Hooks de React Query del módulo Sanidad.
 *
 * Todas las claves cuelgan de ['sanidad']: cualquier escritura invalida el
 * módulo entero, porque casi todo alimenta el resumen de "Hoy" y es más
 * barato recargar unas listas chicas que dejar un pendiente viejo en pantalla.
 * Los datos sanitarios cambian durante el turno: staleTime corto.
 */
export const sanidadKeys = {
  all: ['sanidad'],
  resumen: () => ['sanidad', 'resumen'],
  list: (resource, params) => ['sanidad', resource, params || {}],
  recepcion: (mes) => ['sanidad', 'recepcion', mes],
};

const STALE = 30 * 1000;

export const useSanidadResumen = () =>
  useQuery({
    queryKey: sanidadKeys.resumen(),
    queryFn: sanidadService.getResumen,
    staleTime: STALE,
  });

/** Lista de un recurso CRUD: 'equipos', 'temperaturas', 'tareas'... */
export const useSanidadList = (resource, params, options = {}) => {
  const service =
    resource === 'mantenimientos'
      ? sanidadService.mantenimientos
      : resource === 'mantenimientos-registros'
        ? sanidadService.registrosMantenimiento
        : sanidadService[resource];
  return useQuery({
    queryKey: sanidadKeys.list(resource, params),
    queryFn: () => service.list(params),
    staleTime: STALE,
    ...options,
  });
};

/** Un registro por id: useSanidadItem('capacitaciones', 3). */
export const useSanidadItem = (resource, id) =>
  useQuery({
    queryKey: ['sanidad', resource, 'item', String(id)],
    queryFn: () => sanidadService[resource].get(id),
    enabled: !!id,
    staleTime: STALE,
  });

export const usePlanillaRecepcion = (mes) =>
  useQuery({
    queryKey: sanidadKeys.recepcion(mes),
    queryFn: () => sanidadService.getPlanillaRecepcion(mes),
    enabled: !!mes,
    staleTime: STALE,
  });

/** Mutación que, al terminar bien, invalida todo Sanidad (y las órdenes de compra). */
export const useSanidadMutation = (mutationFn) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: sanidadKeys.all });
    },
  });
};

export const useUpdateRecepcion = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ ordenId, itemId, data }) => sanidadService.updateRecepcion(ordenId, itemId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: sanidadKeys.all });
      qc.invalidateQueries({ queryKey: ['purchaseOrders'] });
      qc.invalidateQueries({ queryKey: ['purchase-orders'] });
    },
  });
};
