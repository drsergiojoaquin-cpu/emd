import type { FechaISO } from "../types";

function dosDigitos(n: number): string {
  return String(n).padStart(2, "0");
}

export function aFechaISO(d: Date): FechaISO {
  return `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}`;
}

export function hoy(): FechaISO {
  return aFechaISO(new Date());
}

/** Interpreta "AAAA-MM-DD" como fecha local (sin desfase por zona horaria). */
export function desdeFechaISO(fecha: FechaISO): Date {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Date(a, m - 1, d);
}

export function sumarDias(fecha: FechaISO, dias: number): FechaISO {
  const d = desdeFechaISO(fecha);
  d.setDate(d.getDate() + dias);
  return aFechaISO(d);
}

/** Días transcurridos de `desde` a `hasta` (positivo si `hasta` es posterior). */
export function diferenciaDias(desde: FechaISO, hasta: FechaISO): number {
  const ms = desdeFechaISO(hasta).getTime() - desdeFechaISO(desde).getTime();
  return Math.round(ms / 86_400_000);
}

export function inicioDeMes(fecha: FechaISO): FechaISO {
  return `${fecha.slice(0, 7)}-01`;
}

export function finDeMes(fecha: FechaISO): FechaISO {
  const d = desdeFechaISO(inicioDeMes(fecha));
  d.setMonth(d.getMonth() + 1, 0);
  return aFechaISO(d);
}

export function formatearFecha(fecha: FechaISO): string {
  return desdeFechaISO(fecha).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatearFechaLarga(fecha: FechaISO): string {
  return desdeFechaISO(fecha).toLocaleDateString("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
