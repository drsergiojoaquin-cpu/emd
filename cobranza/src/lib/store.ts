import { CONFIG_DEFECTO, SERVICIOS_DEFECTO } from "../data/servicios";
import type { Cargo, Configuracion, Pago, Paciente, Servicio } from "../types";
import { redondear } from "./dinero";
import { ahoraIso, escribirColeccion, generarId, leerColeccion } from "./storage";

const CLAVES = {
  pacientes: "pacientes",
  servicios: "servicios",
  cargos: "cargos",
  pagos: "pagos",
  configuracion: "configuracion",
} as const;

export async function inicializarDatos(): Promise<void> {
  if ((await leerColeccion<Paciente[]>(CLAVES.pacientes)) === null) await escribirColeccion(CLAVES.pacientes, []);
  if ((await leerColeccion<Servicio[]>(CLAVES.servicios)) === null)
    await escribirColeccion(CLAVES.servicios, SERVICIOS_DEFECTO);
  if ((await leerColeccion<Cargo[]>(CLAVES.cargos)) === null) await escribirColeccion(CLAVES.cargos, []);
  if ((await leerColeccion<Pago[]>(CLAVES.pagos)) === null) await escribirColeccion(CLAVES.pagos, []);
  if ((await leerColeccion<Configuracion>(CLAVES.configuracion)) === null)
    await escribirColeccion(CLAVES.configuracion, CONFIG_DEFECTO);
}

// --- Pacientes ---

export async function listarPacientes(): Promise<Paciente[]> {
  return (await leerColeccion<Paciente[]>(CLAVES.pacientes)) ?? [];
}

export async function obtenerPaciente(id: string): Promise<Paciente | null> {
  return (await listarPacientes()).find((p) => p.id === id) ?? null;
}

export async function guardarPaciente(
  datos: Omit<Paciente, "id" | "creadoEl" | "actualizadoEl"> & { id?: string },
): Promise<Paciente> {
  const pacientes = await listarPacientes();
  const ahora = ahoraIso();
  if (datos.id) {
    const idx = pacientes.findIndex((p) => p.id === datos.id);
    if (idx >= 0) {
      const actualizado: Paciente = { ...pacientes[idx], ...datos, actualizadoEl: ahora };
      pacientes[idx] = actualizado;
      await escribirColeccion(CLAVES.pacientes, pacientes);
      return actualizado;
    }
  }
  const nuevo: Paciente = { ...datos, id: generarId("pac"), creadoEl: ahora, actualizadoEl: ahora };
  pacientes.push(nuevo);
  await escribirColeccion(CLAVES.pacientes, pacientes);
  return nuevo;
}

/** Solo se permite eliminar pacientes sin movimientos, para no perder el historial de cobranza. */
export async function eliminarPaciente(id: string): Promise<void> {
  const [cargos, pagos] = await Promise.all([listarCargos(), listarPagos()]);
  if (cargos.some((c) => c.pacienteId === id) || pagos.some((p) => p.pacienteId === id)) {
    throw new Error("El paciente tiene cargos o pagos registrados y no puede eliminarse.");
  }
  await escribirColeccion(
    CLAVES.pacientes,
    (await listarPacientes()).filter((p) => p.id !== id),
  );
}

// --- Servicios (catálogo editable) ---

export async function listarServicios(): Promise<Servicio[]> {
  return (await leerColeccion<Servicio[]>(CLAVES.servicios)) ?? SERVICIOS_DEFECTO;
}

export async function guardarServicios(lista: Servicio[]): Promise<void> {
  await escribirColeccion(CLAVES.servicios, lista);
}

// --- Cargos ---

export async function listarCargos(): Promise<Cargo[]> {
  return (await leerColeccion<Cargo[]>(CLAVES.cargos)) ?? [];
}

export async function crearCargo(
  datos: Omit<Cargo, "id" | "creadoEl" | "estado" | "motivoCancelacion">,
): Promise<Cargo> {
  const cargos = await listarCargos();
  const nuevo: Cargo = {
    ...datos,
    precioUnitario: redondear(datos.precioUnitario),
    descuento: redondear(datos.descuento || 0),
    id: generarId("car"),
    estado: "activo",
    creadoEl: ahoraIso(),
  };
  cargos.push(nuevo);
  await escribirColeccion(CLAVES.cargos, cargos);
  return nuevo;
}

/** Los cargos no se borran: se cancelan con un motivo para conservar el historial. */
export async function cancelarCargo(id: string, motivo: string): Promise<void> {
  const cargos = await listarCargos();
  await escribirColeccion(
    CLAVES.cargos,
    cargos.map((c) => (c.id === id ? { ...c, estado: "cancelado" as const, motivoCancelacion: motivo } : c)),
  );
}

// --- Pagos ---

export async function listarPagos(): Promise<Pago[]> {
  return (await leerColeccion<Pago[]>(CLAVES.pagos)) ?? [];
}

export async function registrarPago(
  datos: Omit<Pago, "id" | "folio" | "creadoEl" | "estado" | "motivoCancelacion">,
): Promise<Pago> {
  const [pagos, config] = await Promise.all([listarPagos(), obtenerConfiguracion()]);
  // El folio nunca se repite aunque la configuración se haya editado a un número menor.
  const maxFolio = pagos.reduce((max, p) => Math.max(max, p.folio), 0);
  const folio = Math.max(config.siguienteFolio, maxFolio + 1);
  const nuevo: Pago = {
    ...datos,
    monto: redondear(datos.monto),
    id: generarId("pag"),
    folio,
    estado: "activo",
    creadoEl: ahoraIso(),
  };
  pagos.push(nuevo);
  await escribirColeccion(CLAVES.pagos, pagos);
  await guardarConfiguracion({ ...config, siguienteFolio: folio + 1 });
  return nuevo;
}

/** Los pagos no se borran: se cancelan (el folio queda marcado como cancelado). */
export async function cancelarPago(id: string, motivo: string): Promise<void> {
  const pagos = await listarPagos();
  await escribirColeccion(
    CLAVES.pagos,
    pagos.map((p) => (p.id === id ? { ...p, estado: "cancelado" as const, motivoCancelacion: motivo } : p)),
  );
}

// --- Configuración ---

export async function obtenerConfiguracion(): Promise<Configuracion> {
  const guardada = await leerColeccion<Partial<Configuracion>>(CLAVES.configuracion);
  return { ...CONFIG_DEFECTO, ...(guardada ?? {}) };
}

export async function guardarConfiguracion(config: Configuracion): Promise<void> {
  await escribirColeccion(CLAVES.configuracion, config);
}

// --- Respaldo completo (exportar / importar) ---

export interface RespaldoCompleto {
  app: "CobraMed";
  version: 1;
  exportadoEl: string;
  pacientes: Paciente[];
  servicios: Servicio[];
  cargos: Cargo[];
  pagos: Pago[];
  configuracion: Configuracion;
}

export async function generarRespaldo(): Promise<RespaldoCompleto> {
  return {
    app: "CobraMed",
    version: 1,
    exportadoEl: ahoraIso(),
    pacientes: await listarPacientes(),
    servicios: await listarServicios(),
    cargos: await listarCargos(),
    pagos: await listarPagos(),
    configuracion: await obtenerConfiguracion(),
  };
}

export function esRespaldoValido(datos: unknown): datos is RespaldoCompleto {
  if (!datos || typeof datos !== "object") return false;
  const r = datos as Partial<RespaldoCompleto>;
  return r.app === "CobraMed" && Array.isArray(r.pacientes) && Array.isArray(r.cargos) && Array.isArray(r.pagos);
}

export async function restaurarRespaldo(respaldo: RespaldoCompleto): Promise<void> {
  await escribirColeccion(CLAVES.pacientes, respaldo.pacientes ?? []);
  await escribirColeccion(CLAVES.servicios, respaldo.servicios ?? SERVICIOS_DEFECTO);
  await escribirColeccion(CLAVES.cargos, respaldo.cargos ?? []);
  await escribirColeccion(CLAVES.pagos, respaldo.pagos ?? []);
  await escribirColeccion(CLAVES.configuracion, { ...CONFIG_DEFECTO, ...(respaldo.configuracion ?? {}) });
}
