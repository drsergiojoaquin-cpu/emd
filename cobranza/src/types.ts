/** Fecha local en formato ISO corto: "AAAA-MM-DD". */
export type FechaISO = string;

export type EstadoRegistro = "activo" | "cancelado";

export interface Paciente {
  id: string;
  nombre: string;
  telefono?: string;
  correo?: string;
  /** Datos fiscales opcionales por si el paciente solicita factura. */
  rfc?: string;
  notas?: string;
  /** Fecha del último recordatorio de adeudo enviado. */
  ultimoRecordatorio?: FechaISO;
  creadoEl: string;
  actualizadoEl: string;
}

export type CategoriaServicio = "consulta" | "estudio" | "procedimiento" | "otro";

/** Catálogo de servicios con precio de lista (editable). */
export interface Servicio {
  id: string;
  nombre: string;
  categoria: CategoriaServicio;
  precio: number;
  activo: boolean;
}

/** Un cargo es lo que se le cobra al paciente (consulta, estudio, etc.). */
export interface Cargo {
  id: string;
  pacienteId: string;
  fecha: FechaISO;
  /** Fecha límite de pago; si pasa y hay saldo, el cargo está vencido. */
  fechaVencimiento: FechaISO;
  servicioId?: string;
  concepto: string;
  categoria: CategoriaServicio;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
  notas?: string;
  estado: EstadoRegistro;
  motivoCancelacion?: string;
  creadoEl: string;
}

export type MetodoPago =
  | "efectivo"
  | "tarjeta_debito"
  | "tarjeta_credito"
  | "transferencia"
  | "cheque"
  | "otro";

export interface Pago {
  id: string;
  /** Número consecutivo del recibo. */
  folio: number;
  pacienteId: string;
  fecha: FechaISO;
  monto: number;
  metodo: MetodoPago;
  referencia?: string;
  notas?: string;
  estado: EstadoRegistro;
  motivoCancelacion?: string;
  creadoEl: string;
}

export interface Configuracion {
  nombreConsultorio: string;
  nombreMedico: string;
  especialidad: string;
  cedulaProfesional: string;
  rfc: string;
  direccion: string;
  telefono: string;
  correo: string;
  /** Días de plazo por defecto para pagar un cargo (0 = se paga el mismo día). */
  diasCredito: number;
  /** Siguiente folio de recibo. */
  siguienteFolio: number;
  /**
   * Texto del recordatorio de adeudo. Variables disponibles:
   * {paciente} {saldo} {vencido} {consultorio} {medico} {telefono}
   */
  plantillaRecordatorio: string;
}
