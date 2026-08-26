import type {
  DistribucionMacros,
  NivelActividad,
  Objetivo,
  Paciente,
  Patologia,
  RecomendacionNutricional,
  Sexo,
} from "../types";

/**
 * Factores de actividad física para estimar el Gasto Energético Total (GET)
 * a partir de la Tasa Metabólica Basal (TMB), esquema clásico usado junto
 * con la ecuación de Mifflin-St Jeor.
 */
export const FACTORES_ACTIVIDAD: Record<NivelActividad, number> = {
  sedentario: 1.2,
  ligera: 1.375,
  moderada: 1.55,
  intensa: 1.725,
  muy_intensa: 1.9,
};

export const ETIQUETAS_ACTIVIDAD: Record<NivelActividad, string> = {
  sedentario: "Sedentario (poco o nulo ejercicio)",
  ligera: "Actividad ligera (ejercicio 1-3 días/semana)",
  moderada: "Actividad moderada (ejercicio 3-5 días/semana)",
  intensa: "Actividad intensa (ejercicio 6-7 días/semana)",
  muy_intensa: "Muy intensa (atleta / trabajo físico exigente)",
};

export const ETIQUETAS_OBJETIVO: Record<Objetivo, string> = {
  perder_peso: "Pérdida de peso moderada (~0.5 kg/semana)",
  perder_peso_agresivo: "Pérdida de peso acelerada (~0.75-1 kg/semana)",
  mantener: "Mantenimiento de peso",
  ganar_masa: "Ganancia de masa muscular",
};

export const ETIQUETAS_PATOLOGIA: Record<Patologia, string> = {
  ninguna: "Sin patología / población general",
  diabetes_t2: "Diabetes mellitus tipo 2",
  hipertension: "Hipertensión arterial",
  dislipidemia: "Dislipidemia",
  cardiopatia_isquemica: "Cardiopatía isquémica",
  insuficiencia_cardiaca: "Insuficiencia cardíaca",
  erc_sin_dialisis: "Enfermedad renal crónica (sin diálisis)",
  obesidad: "Obesidad",
  embarazo: "Embarazo / lactancia",
};

/** Edad en años completos a partir de la fecha de nacimiento ISO. */
export function calcularEdad(fechaNacimientoIso: string, hoy: Date = new Date()): number {
  const nacimiento = new Date(fechaNacimientoIso);
  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const m = hoy.getMonth() - nacimiento.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) edad--;
  return Math.max(0, edad);
}

export function calcularIMC(pesoKg: number, tallaCm: number): number {
  const tallaM = tallaCm / 100;
  if (tallaM <= 0) return 0;
  return pesoKg / (tallaM * tallaM);
}

export function clasificarIMC(imc: number): string {
  if (imc < 18.5) return "Bajo peso";
  if (imc < 25) return "Peso normal";
  if (imc < 30) return "Sobrepeso";
  if (imc < 35) return "Obesidad grado I";
  if (imc < 40) return "Obesidad grado II";
  return "Obesidad grado III";
}

/**
 * Tasa Metabólica Basal por la ecuación de Mifflin-St Jeor (1990),
 * recomendada por la Academy of Nutrition and Dietetics como la más
 * precisa para adultos en la práctica clínica.
 */
export function calcularTMB(sexo: Sexo, pesoKg: number, tallaCm: number, edad: number): number {
  const base = 10 * pesoKg + 6.25 * tallaCm - 5 * edad;
  return sexo === "masculino" ? base + 5 : base - 161;
}

export function calcularGET(tmb: number, nivelActividad: NivelActividad): number {
  return tmb * FACTORES_ACTIVIDAD[nivelActividad];
}

/** Piso calórico de seguridad para evitar prescripciones hipocalóricas riesgosas. */
const PISO_KCAL: Record<Sexo, number> = { masculino: 1500, femenino: 1200 };

export function calcularCaloriasObjetivo(
  get: number,
  objetivo: Objetivo,
  sexo: Sexo,
): number {
  let kcal = get;
  if (objetivo === "perder_peso") kcal = get - 500;
  else if (objetivo === "perder_peso_agresivo") kcal = get - 750;
  else if (objetivo === "ganar_masa") kcal = get + 350;
  return Math.round(Math.max(kcal, PISO_KCAL[sexo]));
}

export interface ResultadoCalculoEnergetico {
  edad: number;
  imc: number;
  clasificacionIMC: string;
  tmb: number;
  get: number;
  caloriasObjetivo: number;
}

export function calcularRequerimientos(paciente: Paciente): ResultadoCalculoEnergetico {
  const edad = calcularEdad(paciente.fechaNacimiento);
  const imc = calcularIMC(paciente.pesoKg, paciente.tallaCm);
  const tmb = calcularTMB(paciente.sexo, paciente.pesoKg, paciente.tallaCm, edad);
  const get = calcularGET(tmb, paciente.nivelActividad);
  const caloriasObjetivo = calcularCaloriasObjetivo(get, paciente.objetivo, paciente.sexo);
  return {
    edad,
    imc,
    clasificacionIMC: clasificarIMC(imc),
    tmb: Math.round(tmb),
    get: Math.round(get),
    caloriasObjetivo,
  };
}

/**
 * Recomendaciones de distribución de macronutrientes por condición clínica.
 * Basadas en: AMDR (Acceptable Macronutrient Distribution Ranges, guías
 * alimentarias EE.UU./OMS), American Diabetes Association Standards of Care
 * (ADA), AHA/ACC (dieta DASH e hipolipemiante/mediterránea), y KDOQI Clinical
 * Practice Guideline for Nutrition in CKD (2020).
 *
 * Estos valores son el PUNTO DE PARTIDA editable: el médico puede
 * modificarlos en "Recomendaciones" a medida que se actualicen las guías.
 */
export const RECOMENDACIONES_DEFECTO: RecomendacionNutricional[] = [
  {
    patologia: "ninguna",
    etiqueta: "Población general (saludable)",
    fuente: "Dietary Guidelines for Americans 2020-2025 / AMDR",
    distribucionMacros: { choPct: 50, protPct: 20, lipPct: 30 },
    fibraGMin: 25,
    notas:
      "Rango aceptable: CHO 45-65%, PROT 10-35%, LIP 20-35%. Priorizar cereales integrales, " +
      "leguminosas, frutas y verduras; limitar azúcares añadidos (<10% kcal) y grasas saturadas (<10% kcal).",
  },
  {
    patologia: "diabetes_t2",
    etiqueta: "Diabetes mellitus tipo 2",
    fuente: "ADA Standards of Care in Diabetes 2024",
    distribucionMacros: { choPct: 45, protPct: 20, lipPct: 35 },
    fibraGMin: 25,
    notas:
      "Individualizar según preferencia y control glucémico; priorizar carbohidratos de bajo índice " +
      "glucémico y ricos en fibra. Distribuir CHO de forma constante entre comidas. Grasas saturadas <7% kcal.",
  },
  {
    patologia: "hipertension",
    etiqueta: "Hipertensión arterial (patrón DASH)",
    fuente: "AHA/ACC Hypertension Guideline 2017 · DASH Eating Plan",
    distribucionMacros: { choPct: 55, protPct: 18, lipPct: 27 },
    sodioMgMax: 1500,
    fibraGMin: 30,
    notas:
      "Sodio ideal ≤1500 mg/día (máx. 2300 mg/día). Rico en frutas, verduras, lácteos bajos en grasa, " +
      "potasio, calcio y magnesio. Limitar carnes procesadas y alimentos ultraprocesados.",
  },
  {
    patologia: "dislipidemia",
    etiqueta: "Dislipidemia",
    fuente: "AHA/ACC Guideline on Blood Cholesterol 2018-2019",
    distribucionMacros: { choPct: 50, protPct: 20, lipPct: 30 },
    fibraGMin: 30,
    notas:
      "Grasas saturadas <6% kcal, evitar grasas trans, priorizar monoinsaturadas/poliinsaturadas " +
      "(aceite de oliva, oleaginosas, pescado). Fibra soluble 10-25 g/día adicionales si es tolerada.",
  },
  {
    patologia: "cardiopatia_isquemica",
    etiqueta: "Cardiopatía isquémica (patrón mediterráneo)",
    fuente: "AHA/ACC Primary Prevention Guideline 2019 · PREDIMED",
    distribucionMacros: { choPct: 45, protPct: 20, lipPct: 35 },
    sodioMgMax: 2000,
    fibraGMin: 30,
    notas:
      "Patrón mediterráneo: aceite de oliva, pescado 2-3 veces/semana, oleaginosas, leguminosas, " +
      "cereales integrales. Sodio <2000 mg/día. Grasas saturadas <6% kcal, evitar trans.",
  },
  {
    patologia: "insuficiencia_cardiaca",
    etiqueta: "Insuficiencia cardíaca",
    fuente: "AHA/ACC/HFSA Heart Failure Guideline 2022",
    distribucionMacros: { choPct: 50, protPct: 20, lipPct: 30 },
    sodioMgMax: 2000,
    notas:
      "Restricción de sodio 2000-3000 mg/día (individualizar según clase funcional; considerar <2000 mg " +
      "en retención hídrica). Vigilar restricción hídrica si el médico la indica. Evitar déficits calóricos " +
      "agresivos en caquexia cardíaca.",
  },
  {
    patologia: "erc_sin_dialisis",
    etiqueta: "Enfermedad renal crónica (sin diálisis)",
    fuente: "KDOQI Clinical Practice Guideline for Nutrition in CKD 2020",
    distribucionMacros: { choPct: 55, protPct: 12, lipPct: 33 },
    sodioMgMax: 2000,
    proteinaGKgRango: [0.55, 0.8],
    notas:
      "Proteína 0.55-0.8 g/kg/día en ERC estadios 3-5 sin diálisis (individualizar y priorizar fuentes " +
      "de alto valor biológico). Ajustar potasio y fósforo según laboratorios y estadio. Sodio <2000 mg/día.",
  },
  {
    patologia: "obesidad",
    etiqueta: "Obesidad / pérdida de peso",
    fuente: "AHA/ACC/TOS Obesity Guideline · Guías Alimentarias 2020-2025",
    distribucionMacros: { choPct: 40, protPct: 30, lipPct: 30 },
    fibraGMin: 30,
    notas:
      "Mayor proporción proteica (25-30%) favorece saciedad y preserva masa magra durante el déficit " +
      "calórico. Priorizar alimentos de baja densidad energética y alta densidad nutricional.",
  },
  {
    patologia: "embarazo",
    etiqueta: "Embarazo / lactancia",
    fuente: "ACOG / Dietary Guidelines for Americans 2020-2025",
    distribucionMacros: { choPct: 50, protPct: 20, lipPct: 30 },
    fibraGMin: 28,
    notas:
      "Incrementar requerimiento calórico según trimestre (+340 kcal 2º trimestre, +450 kcal 3er " +
      "trimestre; +330-400 kcal en lactancia). Ácido fólico, hierro y calcio según guía obstétrica.",
  },
];

export function gramosDesdeMacros(caloriasObjetivo: number, macros: DistribucionMacros) {
  return {
    choG: Math.round((caloriasObjetivo * (macros.choPct / 100)) / 4),
    protG: Math.round((caloriasObjetivo * (macros.protPct / 100)) / 4),
    lipG: Math.round((caloriasObjetivo * (macros.lipPct / 100)) / 9),
  };
}

export function sumaPorcentajes(macros: DistribucionMacros): number {
  return macros.choPct + macros.protPct + macros.lipPct;
}
