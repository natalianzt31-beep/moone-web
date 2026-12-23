export type Categoria = "vestido" | "mono" | "sandalias" | "cartera" | "tapado" | "accesorio";

export type EstadoProducto =
  | "disponible"
  | "reservado"
  | "alquilado"
  | "en_reparacion"
  | "baja_definitiva";

export type Condicion = "nuevo" | "usado";

export type Product = {
  id: string;
  sku: string;
  nombre: string;
  categoria: Categoria;
  talle: string | null;
  color: string | null;
  largo_tipo: string | null;
  descripcion_web: string | null;
  grupo_producto: string | null;
  precio_alquiler: number;
  valor_reposicion: number | null;
  estado: EstadoProducto;
  slug: string;
  foto_url: string | null;
  fotos: string[] | null;
  precio_venta: number | null;
  precio_venta_original: number | null;
  condicion: Condicion | null;
  marca: string | null;
  coleccion: string | null;
  stock: number | null;
  disponible: boolean | null;
  visible_web: boolean | null;
  created_at: string;
  /** Costo real por unidad que Séfora le cobra a Natalia — ver /admin/sefora-costos. */
  costo_sefora: number | null;
  /** Precio real de venta si difirió del precio_venta de catálogo (ej. vendido por otro canal). */
  venta_real: number | null;
  /** Costo de envío real pagado por esa venta puntual (ej. DAC, cadete). */
  costo_envio_real: number | null;
  /** Dónde se vendió realmente si no fue por moone.com.uy (ej. sefora-web, local, whatsapp). */
  canal_venta_real: string | null;
};

export type Client = {
  id: string;
  auth_user_id: string | null;
  nombre: string;
  celular: string | null;
  email: string | null;
  documento: string | null;
  consiente_promos: boolean;
  notas: string | null;
  created_at: string;
  alquileres_completados: number;
  terminos_aceptados: boolean;
  terminos_aceptados_fecha: string | null;
  fotos_autorizadas: boolean;
};

export type EstadoReserva =
  | "reservado"
  | "confirmado_retiro"
  | "retirado"
  | "en_limpieza"
  | "devuelto"
  | "vencido"
  | "cancelado";

export type Reservation = {
  id: string;
  product_id: string;
  client_id: string;
  fecha_retiro: string;
  fecha_devolucion: string;
  estado: EstadoReserva;
  precio_total: number;
  senia: number;
  senia_confirmada: boolean;
  senia_avisada: boolean;
  senia_avisada_fecha: string | null;
  saldo_pagado: boolean;
  saldo_pagado_fecha: string | null;
  recordatorio_retiro_enviado_at: string | null;
  pedido_id: string | null;
  numero_pedido: number | null;
  tipo: "alquiler" | "venta";
  deposito_garantia: number | null;
  contrato_aceptado: boolean;
  medio_pago: string | null;
  created_at: string;
  eticket_generado: boolean;
  eticket_url: string | null;
  eticket_numero: string | null;
  facturada_at: string | null;
  products: Product | null;
};

export type MedioPago =
  | "efectivo"
  | "transferencia"
  | "mercado_pago"
  | "tarjeta"
  | "otro"
  | "pendiente";
export type TipoPago = "seña" | "saldo" | "venta";

export type Payment = {
  id: string;
  reservation_id: string | null;
  product_id: string | null;
  client_id: string | null;
  medio: MedioPago;
  tipo: TipoPago;
  monto: number;
  mp_payment_id: string | null;
  confirmado: boolean;
  eticket_generado: boolean;
  eticket_url: string | null;
  eticket_numero: string | null;
  created_at: string;
};

export type Cart = {
  id: string;
  client_id: string;
  created_at: string;
};

export type TipoCarrito = "alquiler" | "venta";

export type CartItem = {
  id: string;
  cart_id: string;
  product_id: string;
  tipo: TipoCarrito;
  created_at: string;
  recordatorio_enviado_at: string | null;
  products: Product | null;
};

export type PageView = {
  id: string;
  session_id: string;
  path: string;
  created_at: string;
};

export type PromoCode = {
  id: string;
  codigo: string;
  descripcion: string | null;
  porcentaje: number;
  activo: boolean;
  requiere_combo: boolean;
  categorias_requeridas: Categoria[];
  fecha_inicio: string | null;
  fecha_fin: string | null;
  usos_maximos: number | null;
  usos_actuales: number;
  created_at: string;
};

export type ClosedDate = {
  id: string;
  fecha: string;
  motivo: string | null;
  /** Si es true, ese día solo afecta los turnos de modista (confección a medida); el alquiler abre normal. */
  solo_modista: boolean;
  created_at: string;
};

export type EgresadaSubmission = {
  id: string;
  nombre: string;
  liceo: string;
  graduacion: string;
  talle: string;
  color: string;
  imagen_path: string;
  gusta: string | null;
  cambiaria: string | null;
  instagram: string;
  whatsapp: string;
  revisado: boolean;
  created_at: string;
};

export type CitaModista = {
  id: string;
  fecha: string;
  hora: string;
  nombre: string;
  email: string;
  celular: string;
  fecha_fiesta: string;
  imagen_path: string | null;
  estado: "confirmada" | "cancelada";
  token: string;
  cancelado_at: string | null;
  created_at: string;
};

export type StaffRol = "admin" | "caja" | "modista";

export type EstadoPedidoMedida =
  | "pendiente_senia"
  | "en_confeccion"
  | "terminado"
  | "pagado"
  | "entregado"
  | "cancelado";

export type PedidoMedida = {
  id: string;
  numero: number;
  client_id: string;
  descripcion: string | null;
  monto_presupuestado: number;
  senia_porcentaje: number;
  senia_requerida: number;
  estado: EstadoPedidoMedida;
  fecha_fiesta: string | null;
  fechas_entregas: string[] | null;
  fechas_pruebas: string[] | null;
  fecha_retiro: string | null;
  factura_numero: string | null;
  factura_fecha: string | null;
  entregado_at: string | null;
  motivo_cancelacion: string | null;
  created_at: string;
  clients: { nombre: string; celular: string | null; email: string | null } | null;
};

export type PedidoMedidaCobro = {
  id: string;
  numero: number;
  estado: EstadoPedidoMedida;
  descripcion: string | null;
  fecha_fiesta: string | null;
  fechas_entregas: string[] | null;
  fechas_pruebas: string[] | null;
  fecha_retiro: string | null;
  monto_presupuestado: number;
  senia_requerida: number;
  pagado: number;
  saldo: number;
  senia_pendiente: number;
  factura_numero: string | null;
  factura_fecha: string | null;
  created_at: string;
  client_id: string;
  nombre: string;
  ci: string | null;
  email: string | null;
  celular: string | null;
};

export type EstadoArreglo = "pendiente" | "pronto" | "cancelado";

export type ArregloBandeja = {
  id: string;
  numero: number;
  estado: EstadoArreglo;
  detalle: string;
  nota_modista: string | null;
  fecha_retiro_clienta: string;
  dias_restantes: number;
  pronto_at: string | null;
  created_at: string;
  reservation_id: string | null;
  product_id: string;
  sku: string;
  nombre: string;
  talle: string | null;
  foto_url: string | null;
};

export type LeadPronovias = {
  id: string;
  nombre: string;
  fecha_casamiento_estimada: string | null;
  celular: string;
  email: string;
  created_at: string;
};
