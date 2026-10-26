import type { Cargo, CategoriaServicio, Configuracion, FechaISO, MetodoPago, Pago, Paciente } from "../types";
import { redondear, sumar, formatearMoneda } from "./dinero";
import { diferenciaDias } from "./fechas";

export type EstadoCargo = "pagado" | "parcial" | "pendiente" | "vencido";

export interface CargoConSaldo {
  cargo: Cargo;
  total: number;
  pagado: number;
  saldo: number;
  estado: EstadoCargo;
  /** Días que lleva vencido (0 si no está vencido). */
  diasVencido: number;
}

export interface EstadoCuenta {
  totalCargos: number;
  totalPagos: number;
  /** Positivo: el paciente debe. Negativo: saldo a favor del paciente. */
  saldo: number;
  saldoVencido: number;
  diasMaxVencido: number;
  cargos: CargoConSaldo[];
}

export interface Antiguedad {
  corriente: number;
  d1a30: number;
  d31a60: number;
  d61a90: number;
  mas90: number;
}

export function totalCargo(c: Pick<Cargo, "cantidad" | "precioUnitario" | "descuento">): number {
  return redondear(Math.max(0, c.cantidad * c.precioUnitario - (c.descuento || 0)));
}

function ordenAplicacion(a: Cargo, b: Cargo): number {
  return (
    a.fechaVencimiento.localeCompare(b.fechaVencimiento) ||
    a.fecha.localeCompare(b.fecha) ||
    a.creadoEl.localeCompare(b.creadoEl)
  );
}

/**
 * Calcula el estado de cuenta de un paciente. Los pagos no se asignan a un
 * cargo en particular: se aplican al cargo más antiguo primero (por fecha de
 * vencimiento), que es la regla habitual de cobranza y evita que el usuario
 * tenga que repartir cada pago a mano. Cargos y pagos cancelados se ignoran.
 */
export function calcularEstadoCuenta(cargos: Cargo[], pagos: Pago[], fechaRef: FechaISO): EstadoCuenta {
  const activos = cargos.filter((c) => c.estado === "activo").sort(ordenAplicacion);
  const pagosActivos = pagos.filter((p) => p.estado === "activo");
  const totalPagos = sumar(pagosActivos.map((p) => p.monto));

  let disponible = totalPagos;
  const conSaldo: CargoConSaldo[] = activos.map((cargo) => {
    const total = totalCargo(cargo);
    const pagado = redondear(Math.min(total, disponible));
    disponible = redondear(disponible - pagado);
    const saldo = redondear(total - pagado);
    const diasVencido = saldo > 0 ? Math.max(0, diferenciaDias(cargo.fechaVencimiento, fechaRef)) : 0;
    let estado: EstadoCargo;
    if (saldo <= 0) estado = "pagado";
    else if (diasVencido > 0) estado = "vencido";
    else if (pagado > 0) estado = "parcial";
    else estado = "pendiente";
    return { cargo, total, pagado, saldo, estado, diasVencido };
  });

  const totalCargos = sumar(conSaldo.map((c) => c.total));
  const vencidos = conSaldo.filter((c) => c.estado === "vencido");
  return {
    totalCargos,
    totalPagos,
    saldo: redondear(totalCargos - totalPagos),
    saldoVencido: sumar(vencidos.map((c) => c.saldo)),
    diasMaxVencido: vencidos.reduce((max, c) => Math.max(max, c.diasVencido), 0),
    cargos: conSaldo,
  };
}

export function calcularAntiguedad(cuenta: EstadoCuenta): Antiguedad {
  const a: Antiguedad = { corriente: 0, d1a30: 0, d31a60: 0, d61a90: 0, mas90: 0 };
  for (const c of cuenta.cargos) {
    if (c.saldo <= 0) continue;
    if (c.diasVencido === 0) a.corriente += c.saldo;
    else if (c.diasVencido <= 30) a.d1a30 += c.saldo;
    else if (c.diasVencido <= 60) a.d31a60 += c.saldo;
    else if (c.diasVencido <= 90) a.d61a90 += c.saldo;
    else a.mas90 += c.saldo;
  }
  return {
    corriente: redondear(a.corriente),
    d1a30: redondear(a.d1a30),
    d31a60: redondear(a.d31a60),
    d61a90: redondear(a.d61a90),
    mas90: redondear(a.mas90),
  };
}

export interface Movimiento {
  fecha: FechaISO;
  tipo: "cargo" | "pago";
  descripcion: string;
  cargo: number;
  abono: number;
  saldo: number;
  /** Para desempatar movimientos del mismo día. */
  creadoEl: string;
}

/** Lista cronológica de cargos y pagos activos con saldo acumulado. */
export function movimientosCuenta(cargos: Cargo[], pagos: Pago[]): Movimiento[] {
  const lista: Omit<Movimiento, "saldo">[] = [
    ...cargos
      .filter((c) => c.estado === "activo")
      .map((c) => ({
        fecha: c.fecha,
        tipo: "cargo" as const,
        descripcion: c.cantidad > 1 ? `${c.concepto} (×${c.cantidad})` : c.concepto,
        cargo: totalCargo(c),
        abono: 0,
        creadoEl: c.creadoEl,
      })),
    ...pagos
      .filter((p) => p.estado === "activo")
      .map((p) => ({
        fecha: p.fecha,
        tipo: "pago" as const,
        descripcion: `Pago — recibo ${formatearFolio(p.folio)} (${ETIQUETAS_METODO[p.metodo]})`,
        cargo: 0,
        abono: p.monto,
        creadoEl: p.creadoEl,
      })),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creadoEl.localeCompare(b.creadoEl));

  let saldo = 0;
  return lista.map((m) => {
    saldo = redondear(saldo + m.cargo - m.abono);
    return { ...m, saldo };
  });
}

export function enRango(fecha: FechaISO, desde: FechaISO, hasta: FechaISO): boolean {
  return fecha >= desde && fecha <= hasta;
}

export type TotalesPorMetodo = Record<MetodoPago, number>;

export function totalesPorMetodo(pagos: Pago[]): TotalesPorMetodo {
  const totales = Object.fromEntries(
    (Object.keys(ETIQUETAS_METODO) as MetodoPago[]).map((m) => [m, 0]),
  ) as TotalesPorMetodo;
  for (const p of pagos) {
    if (p.estado !== "activo") continue;
    totales[p.metodo] = redondear(totales[p.metodo] + p.monto);
  }
  return totales;
}

export interface IngresoPorConcepto {
  concepto: string;
  categoria: CategoriaServicio;
  cantidad: number;
  total: number;
}

/** Agrupa los cargos activos por concepto (lo facturado, no necesariamente cobrado). */
export function cargosPorConcepto(cargos: Cargo[]): IngresoPorConcepto[] {
  const mapa = new Map<string, IngresoPorConcepto>();
  for (const c of cargos) {
    if (c.estado !== "activo") continue;
    const clave = `${c.categoria}|${c.concepto.trim().toLowerCase()}`;
    const actual = mapa.get(clave) ?? { concepto: c.concepto.trim(), categoria: c.categoria, cantidad: 0, total: 0 };
    actual.cantidad += c.cantidad;
    actual.total = redondear(actual.total + totalCargo(c));
    mapa.set(clave, actual);
  }
  return [...mapa.values()].sort((a, b) => b.total - a.total);
}

export function generarRecordatorio(
  plantilla: string,
  paciente: Paciente,
  cuenta: EstadoCuenta,
  config: Configuracion,
): string {
  const valores: Record<string, string> = {
    paciente: paciente.nombre,
    saldo: formatearMoneda(cuenta.saldo),
    vencido: formatearMoneda(cuenta.saldoVencido),
    consultorio: config.nombreConsultorio || config.nombreMedico || "el consultorio",
    medico: config.nombreMedico,
    telefono: config.telefono,
  };
  return plantilla.replace(/\{(\w+)\}/g, (original, clave: string) => valores[clave] ?? original);
}

/** Normaliza un teléfono mexicano para un enlace de WhatsApp (wa.me/52XXXXXXXXXX). */
export function telefonoWhatsApp(telefono: string | undefined): string | null {
  if (!telefono) return null;
  const digitos = telefono.replace(/\D/g, "");
  if (digitos.length === 10) return `52${digitos}`;
  if (digitos.length === 12 && digitos.startsWith("52")) return digitos;
  if (digitos.length === 13 && digitos.startsWith("521")) return `52${digitos.slice(3)}`;
  return digitos.length >= 10 ? digitos : null;
}

export function formatearFolio(folio: number): string {
  return String(folio).padStart(5, "0");
}

export const ETIQUETAS_METODO: Record<MetodoPago, string> = {
  efectivo: "Efectivo",
  tarjeta_debito: "Tarjeta de débito",
  tarjeta_credito: "Tarjeta de crédito",
  transferencia: "Transferencia",
  cheque: "Cheque",
  otro: "Otro",
};

export const ETIQUETAS_CATEGORIA: Record<CategoriaServicio, string> = {
  consulta: "Consulta",
  estudio: "Estudio",
  procedimiento: "Procedimiento",
  otro: "Otro",
};

export const ETIQUETAS_ESTADO_CARGO: Record<EstadoCargo, { texto: string; clase: string }> = {
  pagado: { texto: "Pagado", clase: "badge-verde" },
  parcial: { texto: "Abonado", clase: "badge-azul" },
  pendiente: { texto: "Pendiente", clase: "badge-ambar" },
  vencido: { texto: "Vencido", clase: "badge-rojo" },
};

/** Estado de cuenta de cada paciente, indexado por id. */
export function cuentasPorPaciente(
  pacientes: Paciente[],
  cargos: Cargo[],
  pagos: Pago[],
  fechaRef: FechaISO,
): Map<string, EstadoCuenta> {
  const cargosDe = new Map<string, Cargo[]>();
  const pagosDe = new Map<string, Pago[]>();
  for (const c of cargos) cargosDe.set(c.pacienteId, [...(cargosDe.get(c.pacienteId) ?? []), c]);
  for (const p of pagos) pagosDe.set(p.pacienteId, [...(pagosDe.get(p.pacienteId) ?? []), p]);
  return new Map(
    pacientes.map((pac) => [
      pac.id,
      calcularEstadoCuenta(cargosDe.get(pac.id) ?? [], pagosDe.get(pac.id) ?? [], fechaRef),
    ]),
  );
}
