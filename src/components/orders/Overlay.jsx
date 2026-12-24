import { useTeclado } from '@/hooks/useTeclado';
import { cn } from '@/lib/utils';

/**
 * Fondo de los modales de pedidos. Si el contenido no cabe se puede desplazar,
 * y con el teclado abierto se acomoda en lo que queda libre de pantalla.
 *
 * `sheet`: en el celular el contenido sale desde abajo y maneja su propio scroll.
 */
const Overlay = ({ children, sheet = false }) => {
  const teclado = useTeclado(true);
  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex justify-center bg-black/60',
        sheet ? 'items-end md:items-center' : 'overflow-y-auto p-4 [&>*]:m-auto'
      )}
      style={teclado ? { paddingBottom: teclado.tapado + (sheet ? 0 : 16) } : undefined}
    >
      {children}
    </div>
  );
};

export default Overlay;
