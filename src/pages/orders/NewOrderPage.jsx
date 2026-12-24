import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  User,
  Phone,
  MessageSquare,
  Loader2,
  X,
  ChevronRight,
  Check,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { productsService, categoriesService } from '@/services';
import { ordersService } from '@/services/orders.service';
import { businessService } from '@/services/business.service';
import DeliveryFields from '@/components/orders/DeliveryFields';
import { storeSettingsService } from '@/services/storeSettings.service';
import { useTeclado } from "@/hooks/useTeclado";
import { matchesSearch } from "@/lib/search";

// Punto de color por negocio (alineado con BusinessSelector)
const businessDot = (color) => {
  const map = { blue: 'bg-secondary', orange: 'bg-orange-400' };
  return map[color] || 'bg-primary';
};

const NewOrderPage = () => {
  const navigate = useNavigate();
  const teclado = useTeclado(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [selectedTable, setSelectedTable] = useState('');
  // Domicilio encargado en el local: el cliente está aquí pero quiere que se
  // lo lleven. Pasa poco, así que vive detrás de un checkbox y no estorba al
  // pedido de mesa, que es el de todos los días.
  const [isDelivery, setIsDelivery] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryReference, setDeliveryReference] = useState('');
  // null = nadie lo ha tocado, así que vale la tarifa del local.
  const [deliveryFee, setDeliveryFee] = useState(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [itemNotes, setItemNotes] = useState({});
  const [showAccessCode, setShowAccessCode] = useState(null);

  // Obtener mesas activas
  const { data: tablesData } = useQuery({
    queryKey: ['tables'],
    queryFn: () => ordersService.getTables(),
  });

  // Tarifa de envío vigente del local, para no obligar a escribirla en cada
  // domicilio. El staff la puede cambiar en el pedido (un viaje más lejos, o
  // un envío que se regala) sin tocar la configuración.
  const { data: storeSettings } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => storeSettingsService.get(),
    staleTime: 10 * 60 * 1000,
  });

  // Obtener categorías. Solo activas: el endpoint por defecto devuelve TODAS
  // (incluidas inactivas), y una categoría inactiva duplicada (ej. "Mango
  // Biche" vacía) aparece como chip sin productos al tomar pedidos.
  const { data: categoriesData } = useQuery({
    queryKey: ['categories', 'active'],
    queryFn: () => categoriesService.getAll({ active_only: true }),
  });

  // Negocios (para etiquetar cada producto cuando hay más de uno)
  const { data: businessesData } = useQuery({
    queryKey: ['businesses'],
    queryFn: () => businessService.getAll(),
    staleTime: 10 * 60 * 1000,
  });
  const businesses = Array.isArray(businessesData)
    ? businessesData
    : businessesData?.results || [];
  const multiBusiness = businesses.length > 1;
  const colorBySlug = useMemo(
    () => Object.fromEntries(businesses.map((b) => [b.slug, b.color])),
    [businesses]
  );

  // Obtener productos: cargamos TODOS los activos (de los dos negocios) en una
  // sola página, para que la vista "Todos" y el buscador incluyan también lo de
  // Frostbyte Food sin importar el negocio activo. Un pedido cruza negocios.
  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['products', 'order-taking', selectedCategory],
    queryFn: () => productsService.getAll({
      ...(selectedCategory ? { category: selectedCategory } : {}),
      active_only: true,
      page_size: 1000,
    }),
  });

  const categories = categoriesData?.results || [];
  const products = productsData?.results || [];

  // Filtrar productos por búsqueda
  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return products;
    return products.filter((p) =>
      matchesSearch(searchQuery, p.name, p.category?.name)
    );
  }, [products, searchQuery]);

  // Mutación para crear pedido
  const queryClient = useQueryClient();
  const createOrderMutation = useMutation({
    mutationFn: (data) => ordersService.createOrder(data),
    onSuccess: (data) => {
      // Invalidar queries para actualizar las listas
      queryClient.invalidateQueries({ queryKey: ['active-orders'] });
      queryClient.invalidateQueries({ queryKey: ['orders-stats'] });
      // Mostrar modal con el código de acceso antes de navegar
      if (data.access_code) {
        setShowAccessCode({ code: data.access_code, id: data.id });
      } else {
        navigate(`/pedidos/${data.id}`);
      }
    },
  });

  // Funciones del carrito
  const addToCart = (product, variant) => {
    const existingIndex = cart.findIndex(
      (item) => item.variantId === variant.id
    );

    if (existingIndex >= 0) {
      const newCart = [...cart];
      newCart[existingIndex].quantity += 1;
      setCart(newCart);
    } else {
      setCart([
        ...cart,
        {
          variantId: variant.id,
          productName: product.name,
          variantName: variant.name,
          price: parseFloat(variant.price),
          quantity: 1,
        },
      ]);
    }
  };

  const updateQuantity = (variantId, delta) => {
    const newCart = cart
      .map((item) => {
        if (item.variantId === variantId) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      })
      .filter(Boolean);
    setCart(newCart);
  };

  const removeFromCart = (variantId) => {
    setCart(cart.filter((item) => item.variantId !== variantId));
    const newNotes = { ...itemNotes };
    delete newNotes[variantId];
    setItemNotes(newNotes);
  };

  const updateItemNotes = (variantId, notes) => {
    setItemNotes({ ...itemNotes, [variantId]: notes });
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Lo que se muestra en el input del envío: la tarifa del local hasta que
  // alguien escriba otra cosa (incluido un 0, que es regalarlo).
  const deliveryFeeValue =
    deliveryFee ?? (storeSettings?.delivery_fee ?? '');
  const deliveryFeeAmount = isDelivery
    ? parseFloat(deliveryFeeValue) || 0
    : 0;
  const orderTotal = cartTotal + deliveryFeeAmount;

  // Un domicilio no lleva mesa, pero sin dirección ni celular no sale: el
  // backend lo rechaza igual (OrderCreateSerializer).
  const deliveryReady =
    deliveryAddress.trim().length > 0 && customerPhone.trim().length > 0;
  const canSubmit =
    cart.length > 0 && (isDelivery ? deliveryReady : Boolean(selectedTable));

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const handleSubmitOrder = () => {
    if (!canSubmit) return;

    const orderData = {
      customer_name: customerName || 'Cliente',
      customer_phone: customerPhone,
      customer_notes: customerNotes,
      items: cart.map((item) => ({
        product_variant_id: item.variantId,
        quantity: item.quantity,
        notes: itemNotes[item.variantId] || '',
      })),
    };

    if (isDelivery) {
      orderData.order_type = 'delivery';
      orderData.delivery_address = deliveryAddress.trim();
      orderData.delivery_reference = deliveryReference.trim();
      // Sin valor escrito manda la tarifa del local, que la pone el backend.
      if (deliveryFeeValue !== '') {
        orderData.delivery_fee = deliveryFeeValue;
      }
    } else {
      orderData.table_id = parseInt(selectedTable);
    }

    createOrderMutation.mutate(orderData);
  };

  // Mensaje del backend cuando rechaza el pedido (dirección o celular que
  // faltan, mesa inactiva); si no lo entiende, el aviso genérico de siempre.
  const submitError = createOrderMutation.error?.response?.data;
  const submitErrorText = (() => {
    if (!createOrderMutation.isError) return null;
    const first = submitError && Object.values(submitError)[0];
    if (typeof first === 'string') return first;
    if (Array.isArray(first) && typeof first[0] === 'string') return first[0];
    return 'Error al crear el pedido. Intenta de nuevo.';
  })();

  return (
    <div className={`flex h-full flex-col ${teclado ? '' : 'min-h-[20rem]'}`}>
      {/* Header. Con el teclado abierto se esconde, igual que "Ver pedido",
          para que quepan más resultados de la búsqueda. */}
      <div className={`items-center justify-between mb-2 lg:mb-3 ${teclado ? 'hidden' : 'flex'}`}>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/pedidos')}
            className="p-2 text-gray hover:text-light hover:bg-white/[0.06] rounded-lg transition-colors lg:hidden"
            aria-label="Volver a pedidos"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-light">Nuevo Pedido</h1>
            <p className="text-sm text-gray lg:hidden">Selecciona productos de la carta</p>
          </div>
        </div>
        {/* Indicador de items en carrito para desktop pequeño/mediano */}
        {cart.length > 0 && (
          <button
            onClick={() => setShowCheckout(true)}
            className="lg:hidden flex items-center gap-2 px-3 py-2 bg-secondary/20 text-secondary rounded-lg border border-secondary/30"
          >
            <ShoppingCart className="w-5 h-5" />
            <span className="font-bold">{cartCount}</span>
          </button>
        )}
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 lg:flex-row">
        {/* Panel de Productos */}
        <div className={`flex min-h-0 min-w-0 flex-1 flex-col ${showCheckout ? 'hidden lg:flex' : ''}`}>
          {/* Búsqueda */}
          <div className="relative mb-2 lg:mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray" />
            <input
              type="text"
              placeholder="Buscar producto..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 fb-card text-light placeholder:text-light/25 focus:border-white/30 focus:outline-none transition-colors"
            />
          </div>

          {/* Categorías */}
          <div className="flex gap-2 overflow-x-auto pb-2 mb-2 lg:mb-3 -mx-4 px-4 shrink-0 md:mx-0 md:px-0 no-scrollbar">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                !selectedCategory
                  ? 'bg-secondary/20 text-secondary border border-secondary/30'
                  : 'bg-white/[0.09] text-gray hover:text-light border border-transparent'
              }`}
            >
              Todos
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                  selectedCategory === cat.slug
                    ? 'bg-secondary/20 text-secondary border border-secondary/30'
                    : 'bg-white/[0.09] text-gray hover:text-light border border-transparent'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Lista de productos */}
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1">
            {productsLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="w-8 h-8 animate-spin text-secondary" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray">No se encontraron productos</p>
              </div>
            ) : (
              filteredProducts.map((product) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="fb-card p-4"
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="min-w-0">
                      <h3 className="font-bold text-light">{product.name}</h3>
                      <p className="text-xs text-gray">{product.category?.name}</p>
                    </div>
                    {multiBusiness && product.business_name && (
                      <span
                        className="flex items-center gap-1.5 px-2 py-1 rounded-full text-[11px] font-medium bg-white/[0.06] text-gray border border-white/[0.1] shrink-0"
                        title={`Negocio: ${product.business_name}`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${businessDot(
                            colorBySlug[product.business_slug]
                          )}`}
                        />
                        {product.business_name}
                      </span>
                    )}
                  </div>

                  {/* Variantes */}
                  <div className="flex flex-wrap gap-2">
                    {product.variants?.map((variant) => {
                      const inCart = cart.find((item) => item.variantId === variant.id);
                      return (
                        <button
                          key={variant.id}
                          onClick={() => addToCart(product, variant)}
                          className={`group relative flex items-center gap-2 px-3 py-2.5 lg:py-2 rounded-lg text-left text-sm transition-all ${
                            inCart
                              ? 'bg-secondary/20 border border-secondary/50 text-secondary'
                              : 'bg-white/[0.09] border border-white/[0.1] text-gray hover:text-light hover:border-white/[0.2]'
                          }`}
                        >
                          <span className="font-medium">{variant.name}</span>
                          <span className={inCart ? 'text-secondary' : 'text-light'}>
                            {formatCurrency(variant.price)}
                          </span>
                          {inCart && (
                            <span className="absolute -top-2 -right-2 w-5 h-5 bg-secondary text-dark rounded-full text-xs font-bold flex items-center justify-center">
                              {inCart.quantity}
                            </span>
                          )}
                          <Plus className={`w-4 h-4 ${inCart ? 'text-secondary' : 'text-gray group-hover:text-secondary'}`} />
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Panel del Carrito (Desktop) */}
        <div className="hidden min-h-0 lg:flex lg:w-80 xl:w-96 flex-shrink-0 flex-col fb-card">
          {/* Header del carrito */}
          <div className="p-4 border-b border-white/[0.1] flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-secondary" />
              <span className="font-bold text-light">Pedido</span>
              {cartCount > 0 && (
                <span className="px-2 py-0.5 bg-secondary/20 text-secondary rounded-full text-xs font-bold">
                  {cartCount}
                </span>
              )}
            </div>
            {cart.length > 0 && (
              <button
                onClick={() => setCart([])}
                className="text-xs text-red-400 hover:text-red-300"
              >
                Vaciar
              </button>
            )}
          </div>

          {/* Productos, entrega y cliente se desplazan juntos: en pantallas
              bajas el total y el botón de confirmar siguen a la vista. */}
          <div className="min-h-0 flex-1 overflow-y-auto">
          {/* Items del carrito */}
          <div className="p-4 space-y-3">
            {cart.length === 0 ? (
              <div className="text-center py-8">
                <ShoppingCart className="w-12 h-12 text-gray/30 mx-auto mb-3" />
                <p className="text-gray text-sm">El carrito está vacío</p>
                <p className="text-gray/60 text-xs">Agrega productos de la carta</p>
              </div>
            ) : (
              <AnimatePresence>
                {cart.map((item) => (
                  <motion.div
                    key={item.variantId}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="fb-inset p-3"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-light text-sm break-words">
                          {item.productName}
                        </p>
                        <p className="text-xs text-gray break-words">{item.variantName}</p>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.variantId)}
                        className="p-1 text-red-400 hover:bg-red-400/10 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.variantId, -1)}
                          className="w-7 h-7 flex items-center justify-center bg-white/[0.08] rounded-lg text-gray hover:text-light hover:bg-white/[0.12]"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-8 text-center text-light font-bold">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.variantId, 1)}
                          className="w-7 h-7 flex items-center justify-center bg-white/[0.08] rounded-lg text-gray hover:text-light hover:bg-white/[0.12]"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <span className="text-light font-bold">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </div>

                    {/* Notas del item */}
                    <input
                      type="text"
                      placeholder="Notas (ej: sin azúcar)"
                      value={itemNotes[item.variantId] || ''}
                      onChange={(e) => updateItemNotes(item.variantId, e.target.value)}
                      className="mt-2 w-full px-2 py-1.5 bg-white/[0.09] border border-white/[0.12] rounded text-base md:text-sm text-light placeholder:text-light/25/50 focus:border-white/30 focus:outline-none"
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>

          {/* Dónde se entrega: mesa o domicilio */}
          {cart.length > 0 && (
            <div className="p-4 border-t border-white/[0.1] flex-shrink-0">
              <DeliveryFields
                isDelivery={isDelivery}
                onToggleDelivery={setIsDelivery}
                tables={tablesData}
                selectedTable={selectedTable}
                onTableChange={(e) => setSelectedTable(e.target.value)}
                address={deliveryAddress}
                onAddressChange={setDeliveryAddress}
                phone={customerPhone}
                onPhoneChange={setCustomerPhone}
                reference={deliveryReference}
                onReferenceChange={setDeliveryReference}
                fee={deliveryFeeValue}
                onFeeChange={setDeliveryFee}
                idPrefix="escritorio"
                padY="py-2.5"
              />
            </div>
          )}

          {/* Datos del cliente */}
          {cart.length > 0 && (
            <div className="p-4 border-t border-gray/20 space-y-3 flex-shrink-0">
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray" />
                <input
                  type="text"
                  placeholder="Nombre del cliente"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/[0.1] bg-white/[0.03] text-base md:text-sm text-light placeholder:text-light/25 focus:border-white/30 focus:outline-none"
                />
              </div>
              {/* En domicilio el celular se pide arriba, con la dirección */}
              {!isDelivery && (
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray" />
                  <input
                    type="tel"
                    placeholder="Teléfono (opcional)"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/[0.1] bg-white/[0.03] text-base md:text-sm text-light placeholder:text-light/25 focus:border-white/30 focus:outline-none"
                  />
                </div>
              )}
              <div className="relative">
                <MessageSquare className="absolute left-3 top-3 w-4 h-4 text-gray" />
                <textarea
                  placeholder="Notas especiales / alergias"
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  rows={2}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/[0.1] bg-white/[0.03] text-base md:text-sm text-light placeholder:text-light/25 focus:border-white/30 focus:outline-none resize-none"
                />
              </div>
            </div>
          )}
          </div>

          {/* Total y botón de confirmar */}
          <div className="p-4 border-t border-gray/20 flex-shrink-0">
            {isDelivery && (
              <div className="space-y-1 mb-3 text-sm">
                <div className="flex items-center justify-between text-gray">
                  <span>Productos</span>
                  <span>{formatCurrency(cartTotal)}</span>
                </div>
                <div className="flex items-center justify-between text-gray">
                  <span>Envío</span>
                  <span>{formatCurrency(deliveryFeeAmount)}</span>
                </div>
              </div>
            )}
            <div className="flex items-center justify-between mb-4">
              <span className="text-gray font-medium">Total</span>
              <span className="font-display text-[1.05rem] font-semibold uppercase tracking-[0.12em] text-light">
                {formatCurrency(orderTotal)}
              </span>
            </div>
            <button
              onClick={handleSubmitOrder}
              disabled={!canSubmit || createOrderMutation.isPending}
              className="w-full py-3.5 border border-secondary/35 bg-secondary/[0.1] text-light rounded-xl hover:shadow-lg hover:shadow-secondary/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {createOrderMutation.isPending ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Creando pedido...
                </>
              ) : (
                <>
                  <Check className="w-5 h-5" />
                  Confirmar Pedido
                </>
              )}
            </button>
            {createOrderMutation.isError && (
              <p className="text-red-400 text-xs mt-2 text-center">
                {submitErrorText}
              </p>
            )}
          </div>
        </div>

        {/* Panel del Carrito - MOBILE (fullscreen overlay) */}
        <AnimatePresence>
          {showCheckout && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 z-50 bg-dark"
              style={teclado ? { paddingBottom: teclado.tapado } : undefined}
            >
              <div className="flex flex-col h-full">
                {/* Header del carrito mobile */}
                <div className="p-4 border-b border-white/[0.1] flex items-center justify-between flex-shrink-0 bg-white/[0.08]">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowCheckout(false)}
                      className="p-2.5 text-gray hover:text-light rounded-lg"
                      aria-label="Seguir agregando productos"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <ShoppingCart className="w-5 h-5 text-secondary" />
                    <span className="font-bold text-light">Pedido</span>
                    {cartCount > 0 && (
                      <span className="px-2 py-0.5 bg-secondary/20 text-secondary rounded-full text-xs font-bold">
                        {cartCount}
                      </span>
                    )}
                  </div>
                  {cart.length > 0 && (
                    <button
                      onClick={() => setCart([])}
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Vaciar
                    </button>
                  )}
                </div>

                {/* Contenido scrolleable */}
                <div className="min-h-0 flex-1 overflow-y-auto">
                  {/* Items del carrito */}
                  <div className="p-4 space-y-3">
                    {cart.length === 0 ? (
                      <div className="text-center py-8">
                        <ShoppingCart className="w-12 h-12 text-gray/30 mx-auto mb-3" />
                        <p className="text-gray text-sm">El carrito está vacío</p>
                        <p className="text-gray/60 text-xs">Agrega productos de la carta</p>
                      </div>
                    ) : (
                      <>
                        {cart.map((item) => (
                          <motion.div
                            key={item.variantId}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="bg-white/[0.08] border border-white/[0.1] rounded-lg p-3"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-light text-sm break-words">
                                  {item.productName}
                                </p>
                                <p className="text-xs text-gray">{item.variantName}</p>
                              </div>
                              <button
                                onClick={() => removeFromCart(item.variantId)}
                                className="p-2.5 -m-1 text-red-400 hover:bg-red-400/10 rounded"
                                aria-label={`Quitar ${item.productName}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => updateQuantity(item.variantId, -1)}
                                  className="w-10 h-10 flex items-center justify-center bg-white/[0.08] rounded-lg text-gray hover:text-light hover:bg-white/[0.12]"
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                                <span className="w-8 text-center text-light font-bold">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() => updateQuantity(item.variantId, 1)}
                                  className="w-10 h-10 flex items-center justify-center bg-white/[0.08] rounded-lg text-gray hover:text-light hover:bg-white/[0.12]"
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>
                              <span className="text-light font-bold">
                                {formatCurrency(item.price * item.quantity)}
                              </span>
                            </div>

                            {/* Notas del item */}
                            <input
                              type="text"
                              placeholder="Notas (ej: sin azúcar)"
                              value={itemNotes[item.variantId] || ''}
                              onChange={(e) => updateItemNotes(item.variantId, e.target.value)}
                              className="mt-2 w-full px-3 py-2 rounded-xl border border-white/[0.1] bg-white/[0.03] text-base md:text-sm text-light placeholder:text-light/25/50 focus:border-white/30 focus:outline-none"
                            />
                          </motion.div>
                        ))}
                      </>
                    )}
                  </div>

                  {/* Dónde se entrega - Mobile */}
                  {cart.length > 0 && (
                    <div className="p-4 border-t border-white/[0.1] bg-white/[0.02]">
                      <DeliveryFields
                isDelivery={isDelivery}
                onToggleDelivery={setIsDelivery}
                tables={tablesData}
                selectedTable={selectedTable}
                onTableChange={(e) => setSelectedTable(e.target.value)}
                address={deliveryAddress}
                onAddressChange={setDeliveryAddress}
                phone={customerPhone}
                onPhoneChange={setCustomerPhone}
                reference={deliveryReference}
                onReferenceChange={setDeliveryReference}
                fee={deliveryFeeValue}
                onFeeChange={setDeliveryFee}
                idPrefix="movil"
                padY="py-3"
              />
                    </div>
                  )}

                  {/* Datos del cliente - Mobile */}
                  {cart.length > 0 && (
                    <div className="p-4 border-t border-white/[0.1] space-y-3 bg-white/[0.02]">
                      <p className="text-sm font-medium text-gray mb-2">Datos del cliente</p>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray" />
                        <input
                          type="text"
                          placeholder="Nombre del cliente"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 rounded-xl border border-white/[0.1] bg-white/[0.03] text-base md:text-sm text-light placeholder:text-light/25 focus:border-white/30 focus:outline-none"
                        />
                      </div>
                      {/* En domicilio el celular se pide arriba, con la dirección */}
                      {!isDelivery && (
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray" />
                          <input
                            type="tel"
                            placeholder="Teléfono (opcional)"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 rounded-xl border border-white/[0.1] bg-white/[0.03] text-base md:text-sm text-light placeholder:text-light/25 focus:border-white/30 focus:outline-none"
                          />
                        </div>
                      )}
                      <div className="relative">
                        <MessageSquare className="absolute left-3 top-3 w-4 h-4 text-gray" />
                        <textarea
                          placeholder="Notas especiales / alergias"
                          value={customerNotes}
                          onChange={(e) => setCustomerNotes(e.target.value)}
                          rows={2}
                          className="w-full pl-10 pr-4 py-3 rounded-xl border border-white/[0.1] bg-white/[0.03] text-base md:text-sm text-light placeholder:text-light/25 focus:border-white/30 focus:outline-none resize-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer fijo con Total y botón - Mobile */}
                {cart.length > 0 && (
                  <div className="px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-white/[0.1] bg-white/[0.08] flex-shrink-0">
                    {isDelivery && !teclado && (
                      <div className="space-y-1 mb-2 text-sm">
                        <div className="flex items-center justify-between text-gray">
                          <span>Productos</span>
                          <span>{formatCurrency(cartTotal)}</span>
                        </div>
                        <div className="flex items-center justify-between text-gray">
                          <span>Envío</span>
                          <span>{formatCurrency(deliveryFeeAmount)}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-gray font-medium">Total</span>
                      <span className="text-2xl font-bold text-secondary">
                        {formatCurrency(orderTotal)}
                      </span>
                    </div>
                    <button
                      onClick={handleSubmitOrder}
                      disabled={!canSubmit || createOrderMutation.isPending}
                      className="w-full py-4 border border-secondary/35 bg-secondary/[0.1] text-light rounded-xl hover:shadow-lg hover:shadow-secondary/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-lg"
                    >
                      {createOrderMutation.isPending ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Creando pedido...
                        </>
                      ) : (
                        <>
                          <Check className="w-5 h-5" />
                          Confirmar Pedido
                        </>
                      )}
                    </button>
                    {createOrderMutation.isError && (
                      <p className="text-red-400 text-xs mt-2 text-center">
                        {submitErrorText}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* Botón del carrito - SIEMPRE visible cuando hay items y NO está en checkout.
          Va debajo de la lista y no flotando: así no tapa los últimos productos.
          Se oculta en lg+, donde el panel lateral es visible. */}
      <AnimatePresence>
        {cart.length > 0 && !showCheckout && !teclado && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCheckout(true)}
            className="mt-3 flex w-full shrink-0 items-center justify-between rounded-xl border border-secondary/35 bg-secondary/[0.1] px-6 py-3.5 text-light lg:hidden"
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <ShoppingCart className="w-6 h-6" />
                <span className="absolute -top-2 -right-2 w-5 h-5 bg-dark text-secondary rounded-full text-xs font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              </div>
              <span>Ver pedido</span>
            </div>
            <span className="text-lg font-bold">{formatCurrency(orderTotal)}</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Modal de código de acceso */}
      <AnimatePresence>
        {showAccessCode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex overflow-y-auto bg-black/60 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-dark-secondary border border-secondary/30 rounded-2xl m-auto p-6 w-full max-w-sm text-center"
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-secondary/20 flex items-center justify-center">
                <Check className="w-8 h-8 text-secondary" />
              </div>
              <h3 className="text-xl font-bold text-light mb-2">
                ¡Pedido creado!
              </h3>
              <p className="text-sm text-gray mb-4">
                Código para el cliente:
              </p>
              <div className="flex justify-center gap-2 mb-6">
                {showAccessCode.code.split('').map((char, idx) => (
                  <div
                    key={idx}
                    className="w-14 h-16 flex items-center justify-center bg-dark border-2 border-secondary/50 rounded-xl text-2xl font-bold text-secondary"
                  >
                    {char}
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray mb-6">
                El cliente puede usar este código para ver el estado de su pedido
              </p>
              <button
                onClick={() => navigate(`/pedidos/${showAccessCode.id}`)}
                className="w-full py-3 border border-secondary/35 bg-secondary/[0.1] text-light rounded-xl hover:shadow-lg hover:shadow-secondary/30 transition-all"
              >
                Ver Pedido
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NewOrderPage;

