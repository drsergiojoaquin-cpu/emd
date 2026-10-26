/** Redondea a centavos para evitar errores de punto flotante en sumas de dinero. */
export function redondear(monto: number): number {
  return Math.round((monto + Number.EPSILON) * 100) / 100;
}

export function sumar(montos: number[]): number {
  return redondear(montos.reduce((acc, m) => acc + m, 0));
}

const FORMATO_MXN = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export function formatearMoneda(monto: number): string {
  return FORMATO_MXN.format(redondear(monto));
}

const UNIDADES = [
  "", "UN", "DOS", "TRES", "CUATRO", "CINCO", "SEIS", "SIETE", "OCHO", "NUEVE",
  "DIEZ", "ONCE", "DOCE", "TRECE", "CATORCE", "QUINCE", "DIECISÉIS", "DIECISIETE",
  "DIECIOCHO", "DIECINUEVE", "VEINTE", "VEINTIÚN", "VEINTIDÓS", "VEINTITRÉS",
  "VEINTICUATRO", "VEINTICINCO", "VEINTISÉIS", "VEINTISIETE", "VEINTIOCHO", "VEINTINUEVE",
];
const DECENAS = ["", "", "", "TREINTA", "CUARENTA", "CINCUENTA", "SESENTA", "SETENTA", "OCHENTA", "NOVENTA"];
const CENTENAS = [
  "", "CIENTO", "DOSCIENTOS", "TRESCIENTOS", "CUATROCIENTOS", "QUINIENTOS",
  "SEISCIENTOS", "SETECIENTOS", "OCHOCIENTOS", "NOVECIENTOS",
];

/** Convierte 0..999 a letras ("un" en apócope, como se usa antes de "mil" o "pesos"). */
function centenasALetras(n: number): string {
  if (n === 0) return "";
  if (n === 100) return "CIEN";
  const c = Math.floor(n / 100);
  const resto = n % 100;
  let texto = CENTENAS[c];
  if (resto > 0) {
    let parte: string;
    if (resto < 30) {
      parte = UNIDADES[resto];
    } else {
      const d = Math.floor(resto / 10);
      const u = resto % 10;
      parte = DECENAS[d] + (u > 0 ? ` Y ${UNIDADES[u]}` : "");
    }
    texto = texto ? `${texto} ${parte}` : parte;
  }
  return texto;
}

function enteroALetras(n: number): string {
  if (n === 0) return "CERO";
  const millones = Math.floor(n / 1_000_000);
  const miles = Math.floor((n % 1_000_000) / 1000);
  const resto = n % 1000;
  const partes: string[] = [];
  if (millones > 0) {
    partes.push(millones === 1 ? "UN MILLÓN" : `${enteroALetras(millones)} MILLONES`);
  }
  if (miles > 0) {
    partes.push(miles === 1 ? "MIL" : `${centenasALetras(miles)} MIL`);
  }
  if (resto > 0) partes.push(centenasALetras(resto));
  return partes.join(" ");
}

/**
 * Importe con letra al estilo de los recibos mexicanos:
 * 1250.5 → "MIL DOSCIENTOS CINCUENTA PESOS 50/100 M.N."
 */
export function importeConLetra(monto: number): string {
  const total = redondear(Math.abs(monto));
  const enteros = Math.floor(total);
  const centavos = Math.round((total - enteros) * 100);
  const letras = enteroALetras(enteros);
  // "UN MILLÓN DE PESOS", "DOS MILLONES DE PESOS"
  const de = enteros > 0 && enteros % 1_000_000 === 0 ? " DE" : "";
  const pesos = enteros === 1 ? "PESO" : "PESOS";
  return `${letras}${de} ${pesos} ${String(centavos).padStart(2, "0")}/100 M.N.`;
}
