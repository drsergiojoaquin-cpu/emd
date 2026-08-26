import type { PlantillaDieta } from "../types";

export const PLANTILLAS_DEFECTO: PlantillaDieta[] = [
  {
    id: "tpl-general-2000",
    nombre: "Plan general 2000 kcal",
    descripcion: "Punto de partida equilibrado para adultos sanos sin patología.",
    patologiaObjetivo: "ninguna",
    caloriasSugeridas: 2000,
    distribucionMacros: { choPct: 50, protPct: 20, lipPct: 30 },
    comidas: [
      { comida: "desayuno", intercambios: { cereales_sin_grasa: 2, aoa_muy_bajo_grasa: 2, frutas: 1, leche_descremada: 1 } },
      { comida: "colacion_matutina", intercambios: { frutas: 1, aceites_con_proteina: 1 } },
      { comida: "comida", intercambios: { cereales_sin_grasa: 2, leguminosas: 1, aoa_bajo_grasa: 3, verduras: 2, aceites_sin_proteina: 1 } },
      { comida: "colacion_vespertina", intercambios: { leche_descremada: 1, frutas: 1 } },
      { comida: "cena", intercambios: { cereales_sin_grasa: 1, aoa_muy_bajo_grasa: 2, verduras: 2, aceites_sin_proteina: 1 } },
    ],
    indicaciones:
      "Fraccionar en 5 tiempos de comida. Hidratación 2 L de agua natural al día. Actividad física " +
      "regular según tolerancia. Evitar azúcares añadidos y ultraprocesados.",
    editable: true,
  },
  {
    id: "tpl-dm2-1600",
    nombre: "Diabetes mellitus tipo 2 - 1600 kcal",
    descripcion: "Distribución con carbohidratos constantes por tiempo de comida y bajo índice glucémico.",
    patologiaObjetivo: "diabetes_t2",
    caloriasSugeridas: 1600,
    distribucionMacros: { choPct: 45, protPct: 20, lipPct: 35 },
    comidas: [
      { comida: "desayuno", intercambios: { cereales_sin_grasa: 2, aoa_muy_bajo_grasa: 2, leche_descremada: 1 } },
      { comida: "colacion_matutina", intercambios: { frutas: 1, aceites_con_proteina: 1 } },
      { comida: "comida", intercambios: { cereales_sin_grasa: 1, leguminosas: 1, aoa_bajo_grasa: 3, verduras: 3, aceites_sin_proteina: 1 } },
      { comida: "colacion_vespertina", intercambios: { leche_descremada: 1 } },
      { comida: "cena", intercambios: { cereales_sin_grasa: 1, aoa_muy_bajo_grasa: 2, verduras: 2, aceites_sin_proteina: 1 } },
    ],
    indicaciones:
      "Mantener horarios regulares de alimentación. Preferir carbohidratos integrales y de bajo índice " +
      "glucémico. Monitoreo de glucosa capilar según indicación médica. Evitar ayunos prolongados.",
    editable: true,
  },
  {
    id: "tpl-hta-dash-1800",
    nombre: "Hipertensión - patrón DASH 1800 kcal",
    descripcion: "Bajo en sodio, rico en potasio, calcio y magnesio.",
    patologiaObjetivo: "hipertension",
    caloriasSugeridas: 1800,
    distribucionMacros: { choPct: 55, protPct: 18, lipPct: 27 },
    comidas: [
      { comida: "desayuno", intercambios: { cereales_sin_grasa: 2, aoa_muy_bajo_grasa: 1, frutas: 1, leche_descremada: 1 } },
      { comida: "colacion_matutina", intercambios: { frutas: 1 } },
      { comida: "comida", intercambios: { cereales_sin_grasa: 2, leguminosas: 1, aoa_bajo_grasa: 2, verduras: 3, aceites_sin_proteina: 1 } },
      { comida: "colacion_vespertina", intercambios: { leche_descremada: 1, frutas: 1 } },
      { comida: "cena", intercambios: { cereales_sin_grasa: 1, aoa_muy_bajo_grasa: 2, verduras: 2, aceites_con_proteina: 1 } },
    ],
    indicaciones:
      "Sodio ideal ≤1500 mg/día: no agregar sal de mesa, evitar embutidos, enlatados, consomés y " +
      "productos ultraprocesados. Usar hierbas y especias para sazonar. Priorizar frutas, verduras y lácteos bajos en grasa.",
    editable: true,
  },
  {
    id: "tpl-cardio-mediterraneo-1800",
    nombre: "Cardiopatía isquémica / dislipidemia - patrón mediterráneo 1800 kcal",
    descripcion: "Enfoque cardioprotector con énfasis en grasas insaturadas y pescado.",
    patologiaObjetivo: "cardiopatia_isquemica",
    caloriasSugeridas: 1800,
    distribucionMacros: { choPct: 45, protPct: 20, lipPct: 35 },
    comidas: [
      { comida: "desayuno", intercambios: { cereales_sin_grasa: 1, aoa_muy_bajo_grasa: 2, frutas: 1, aceites_con_proteina: 1 } },
      { comida: "colacion_matutina", intercambios: { frutas: 1, aceites_con_proteina: 1 } },
      { comida: "comida", intercambios: { cereales_sin_grasa: 2, leguminosas: 1, aoa_muy_bajo_grasa: 3, verduras: 3, aceites_sin_proteina: 1 } },
      { comida: "colacion_vespertina", intercambios: { leche_descremada: 1 } },
      { comida: "cena", intercambios: { cereales_sin_grasa: 1, aoa_muy_bajo_grasa: 2, verduras: 2, aceites_sin_proteina: 1 } },
    ],
    indicaciones:
      "Pescado 2-3 veces por semana, aceite de oliva como grasa principal, oleaginosas sin sal. Evitar " +
      "grasas trans, carnes procesadas y sodio excesivo (<2000 mg/día). Fibra ≥30 g/día.",
    editable: true,
  },
  {
    id: "tpl-erc-1800",
    nombre: "Enfermedad renal crónica (sin diálisis) - 1800 kcal",
    descripcion: "Proteína controlada, sodio restringido; ajustar potasio/fósforo según laboratorios.",
    patologiaObjetivo: "erc_sin_dialisis",
    caloriasSugeridas: 1800,
    distribucionMacros: { choPct: 55, protPct: 12, lipPct: 33 },
    comidas: [
      { comida: "desayuno", intercambios: { cereales_sin_grasa: 2, aoa_muy_bajo_grasa: 1, frutas: 1, aceites_sin_proteina: 1 } },
      { comida: "colacion_matutina", intercambios: { frutas: 1 } },
      { comida: "comida", intercambios: { cereales_sin_grasa: 3, aoa_muy_bajo_grasa: 2, verduras: 2, aceites_sin_proteina: 2 } },
      { comida: "colacion_vespertina", intercambios: { frutas: 1, aceites_sin_proteina: 1 } },
      { comida: "cena", intercambios: { cereales_sin_grasa: 2, aoa_muy_bajo_grasa: 1, verduras: 1, aceites_sin_proteina: 1 } },
    ],
    indicaciones:
      "Proteína objetivo 0.6-0.8 g/kg/día (ajustar con nefrología). Sodio <2000 mg/día. Vigilar potasio " +
      "y fósforo séricos: restringir leguminosas, lácteos y frutas/verduras altas en potasio si hay hiperkalemia.",
    editable: true,
  },
  {
    id: "tpl-obesidad-1400",
    nombre: "Obesidad / pérdida de peso - 1400 kcal",
    descripcion: "Mayor proporción proteica para saciedad y preservación de masa magra.",
    patologiaObjetivo: "obesidad",
    caloriasSugeridas: 1400,
    distribucionMacros: { choPct: 40, protPct: 30, lipPct: 30 },
    comidas: [
      { comida: "desayuno", intercambios: { cereales_sin_grasa: 1, aoa_muy_bajo_grasa: 2, frutas: 1 } },
      { comida: "colacion_matutina", intercambios: { frutas: 1 } },
      { comida: "comida", intercambios: { cereales_sin_grasa: 1, leguminosas: 1, aoa_bajo_grasa: 3, verduras: 3, aceites_sin_proteina: 1 } },
      { comida: "colacion_vespertina", intercambios: { leche_descremada: 1 } },
      { comida: "cena", intercambios: { aoa_muy_bajo_grasa: 2, verduras: 2, aceites_sin_proteina: 1 } },
    ],
    indicaciones:
      "Comer despacio y sin distracciones. Priorizar verduras y proteína magra en cada tiempo de comida. " +
      "Actividad física progresiva. Reevaluar peso y ajustar plan cada 2-4 semanas.",
    editable: true,
  },
];
