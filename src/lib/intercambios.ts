import { ORDEN_GRUPOS } from "../data/smae";
import type {
  DistribucionMacros,
  EquivalenteSMAE,
  GrupoSMAE,
  IntercambiosPorGrupo,
  NombreComida,
  PlanComida,
} from "../types";
import { gramosDesdeMacros } from "./nutrition";

export const NOMBRES_COMIDA: NombreComida[] = [
  "desayuno",
  "colacion_matutina",
  "comida",
  "colacion_vespertina",
  "cena",
];

export const ETIQUETAS_COMIDA: Record<NombreComida, string> = {
  desayuno: "Desayuno",
  colacion_matutina: "Colación matutina",
  comida: "Comida",
  colacion_vespertina: "Colación vespertina",
  cena: "Cena",
};

export function comidasVacias(): PlanComida[] {
  return NOMBRES_COMIDA.map((comida) => ({ comida, intercambios: {} }));
}

export interface TotalesNutrimentales {
  kcal: number;
  choG: number;
  protG: number;
  lipG: number;
}

function mapaEquivalentes(tabla: EquivalenteSMAE[]): Record<string, EquivalenteSMAE> {
  const mapa: Record<string, EquivalenteSMAE> = {};
  for (const eq of tabla) mapa[eq.grupo] = eq;
  return mapa;
}

export function sumarIntercambios(
  intercambios: IntercambiosPorGrupo,
  tabla: EquivalenteSMAE[],
): TotalesNutrimentales {
  const mapa = mapaEquivalentes(tabla);
  const totales: TotalesNutrimentales = { kcal: 0, choG: 0, protG: 0, lipG: 0 };
  for (const grupo of Object.keys(intercambios) as GrupoSMAE[]) {
    const cantidad = intercambios[grupo] ?? 0;
    const eq = mapa[grupo];
    if (!eq || !cantidad) continue;
    totales.kcal += eq.kcal * cantidad;
    totales.choG += eq.choG * cantidad;
    totales.protG += eq.protG * cantidad;
    totales.lipG += eq.lipG * cantidad;
  }
  return totales;
}

export function sumarPlan(comidas: PlanComida[], tabla: EquivalenteSMAE[]): TotalesNutrimentales {
  const totales: TotalesNutrimentales = { kcal: 0, choG: 0, protG: 0, lipG: 0 };
  for (const c of comidas) {
    const t = sumarIntercambios(c.intercambios, tabla);
    totales.kcal += t.kcal;
    totales.choG += t.choG;
    totales.protG += t.protG;
    totales.lipG += t.lipG;
  }
  return totales;
}

function sumarTotalGrupo(comidas: PlanComida[], grupo: GrupoSMAE): number {
  return comidas.reduce((acc, c) => acc + (c.intercambios[grupo] ?? 0), 0);
}

/**
 * Distribución sugerida de comidas (proporción del total de intercambios
 * de cada grupo que se asigna a cada tiempo de comida). Es solo un punto
 * de partida: el médico puede reasignar libremente cada intercambio.
 */
const PROPORCION_COMIDA: Record<NombreComida, number> = {
  desayuno: 0.25,
  colacion_matutina: 0.1,
  comida: 0.35,
  colacion_vespertina: 0.1,
  cena: 0.2,
};

function repartirEntreComidas(total: number): Record<NombreComida, number> {
  const enteros: Record<NombreComida, number> = {
    desayuno: 0,
    colacion_matutina: 0,
    comida: 0,
    colacion_vespertina: 0,
    cena: 0,
  };
  if (total <= 0) return enteros;
  const crudos = NOMBRES_COMIDA.map((c) => ({ comida: c, valor: total * PROPORCION_COMIDA[c] }));
  let asignado = 0;
  for (const { comida, valor } of crudos) {
    const piso = Math.floor(valor);
    enteros[comida] = piso;
    asignado += piso;
  }
  let restante = total - asignado;
  const residuos = crudos
    .map(({ comida, valor }) => ({ comida, residuo: valor - Math.floor(valor) }))
    .sort((a, b) => b.residuo - a.residuo);
  for (const { comida } of residuos) {
    if (restante <= 0) break;
    enteros[comida] += 1;
    restante -= 1;
  }
  return enteros;
}

/**
 * Sugiere una distribución inicial de intercambios por grupo y por comida
 * para acercarse a las kilocalorías y macronutrientes objetivo. Es una
 * heurística de arranque: el resultado queda totalmente editable después.
 */
export function sugerirIntercambios(
  caloriasObjetivo: number,
  macros: DistribucionMacros,
  tabla: EquivalenteSMAE[],
  opciones?: { grupoAoaPreferido?: GrupoSMAE; leche?: GrupoSMAE | null },
): PlanComida[] {
  const mapa = mapaEquivalentes(tabla);
  const objetivo = gramosDesdeMacros(caloriasObjetivo, macros);
  const grupoAoa = opciones?.grupoAoaPreferido ?? "aoa_bajo_grasa";
  const grupoLeche = opciones?.leche === undefined ? "leche_descremada" : opciones.leche;

  const totalesGrupo: Partial<Record<GrupoSMAE, number>> = {};
  const restante = { choG: objetivo.choG, protG: objetivo.protG, lipG: objetivo.lipG };

  // 1) Raciones fijas de verduras y frutas (recomendación general de guías alimentarias).
  const verduras = 4;
  const frutas = 4;
  totalesGrupo.verduras = verduras;
  totalesGrupo.frutas = frutas;
  restarConsumo(restante, mapa.verduras, verduras);
  restarConsumo(restante, mapa.frutas, frutas);

  // 2) Lácteos (si aplica) — 2 raciones por defecto.
  if (grupoLeche) {
    const racionesLeche = 2;
    totalesGrupo[grupoLeche] = racionesLeche;
    restarConsumo(restante, mapa[grupoLeche], racionesLeche);
  }

  // 3) Proteína (AOA) según grupo preferido para cubrir el resto de proteína.
  const eqAoa = mapa[grupoAoa];
  const racionesAoa = Math.max(0, Math.round(restante.protG / Math.max(eqAoa.protG, 1)));
  totalesGrupo[grupoAoa] = racionesAoa;
  restarConsumo(restante, eqAoa, racionesAoa);

  // 4) Leguminosas: 1 ración fija (aporta CHO + PROT + fibra).
  const leguminosas = 1;
  totalesGrupo.leguminosas = leguminosas;
  restarConsumo(restante, mapa.leguminosas, leguminosas);

  // 5) Cereales para cubrir el resto de carbohidratos.
  const racionesCereal = Math.max(0, Math.round(restante.choG / Math.max(mapa.cereales_sin_grasa.choG, 1)));
  totalesGrupo.cereales_sin_grasa = racionesCereal;
  restarConsumo(restante, mapa.cereales_sin_grasa, racionesCereal);

  // 6) Aceites para cubrir el resto de lípidos.
  const racionesAceite = Math.max(
    0,
    Math.round(restante.lipG / Math.max(mapa.aceites_sin_proteina.lipG, 1)),
  );
  totalesGrupo.aceites_sin_proteina = racionesAceite;

  const comidas = comidasVacias();
  for (const [grupo, total] of Object.entries(totalesGrupo) as [GrupoSMAE, number][]) {
    if (!total) continue;
    const reparto = repartirEntreComidas(total);
    for (const comida of comidas) {
      const cantidad = reparto[comida.comida];
      if (cantidad > 0) comida.intercambios[grupo] = cantidad;
    }
  }
  return comidas;
}

function restarConsumo(
  restante: { choG: number; protG: number; lipG: number },
  eq: EquivalenteSMAE,
  raciones: number,
): void {
  restante.choG -= eq.choG * raciones;
  restante.protG -= eq.protG * raciones;
  restante.lipG -= eq.lipG * raciones;
}

export { sumarTotalGrupo };
