export type Sexo = "masculino" | "femenino";

export type NivelActividad =
  | "sedentario"
  | "ligera"
  | "moderada"
  | "intensa"
  | "muy_intensa";

export type Objetivo = "perder_peso" | "perder_peso_agresivo" | "mantener" | "ganar_masa";

export type Patologia =
  | "ninguna"
  | "diabetes_t2"
  | "hipertension"
  | "dislipidemia"
  | "cardiopatia_isquemica"
  | "insuficiencia_cardiaca"
  | "erc_sin_dialisis"
  | "obesidad"
  | "embarazo";

export interface Paciente {
  id: string;
  nombre: string;
  fechaNacimiento: string; // ISO date
  sexo: Sexo;
  pesoKg: number;
  tallaCm: number;
  nivelActividad: NivelActividad;
  objetivo: Objetivo;
  patologias: Patologia[];
  telefono?: string;
  notas?: string;
  creadoEl: string;
  actualizadoEl: string;
}

export interface DistribucionMacros {
  choPct: number; // % carbohidratos
  protPct: number; // % proteína
  lipPct: number; // % lípidos
}

export type GrupoSMAE =
  | "cereales_sin_grasa"
  | "leguminosas"
  | "verduras"
  | "frutas"
  | "aoa_muy_bajo_grasa"
  | "aoa_bajo_grasa"
  | "aoa_moderado_grasa"
  | "aoa_alto_grasa"
  | "leche_descremada"
  | "leche_semidescremada"
  | "leche_entera"
  | "aceites_sin_proteina"
  | "aceites_con_proteina"
  | "azucares_sin_grasa"
  | "azucares_con_grasa";

export interface EquivalenteSMAE {
  grupo: GrupoSMAE;
  nombre: string;
  kcal: number;
  choG: number;
  protG: number;
  lipG: number;
  notas?: string;
}

export interface AlimentoEjemplo {
  id: string;
  grupo: GrupoSMAE;
  nombre: string;
  porcionCasera: string;
  pesoG?: number;
}

export type NombreComida =
  | "desayuno"
  | "colacion_matutina"
  | "comida"
  | "colacion_vespertina"
  | "cena";

export type IntercambiosPorGrupo = Partial<Record<GrupoSMAE, number>>;

export interface PlanComida {
  comida: NombreComida;
  intercambios: IntercambiosPorGrupo;
}

export interface PlanDieta {
  id: string;
  pacienteId: string;
  nombre: string;
  fecha: string;
  caloriasObjetivo: number;
  distribucionMacros: DistribucionMacros;
  restriccionSodioMg?: number;
  restriccionPotasioMg?: number;
  restriccionProteinaGKg?: number;
  comidas: PlanComida[];
  indicaciones: string;
  creadoEl: string;
  actualizadoEl: string;
}

export interface PlantillaDieta {
  id: string;
  nombre: string;
  descripcion: string;
  patologiaObjetivo: Patologia;
  caloriasSugeridas: number;
  distribucionMacros: DistribucionMacros;
  comidas: PlanComida[];
  indicaciones: string;
  editable: boolean;
}

export interface RecomendacionNutricional {
  patologia: Patologia;
  etiqueta: string;
  fuente: string;
  distribucionMacros: DistribucionMacros;
  sodioMgMax?: number;
  proteinaGKgRango?: [number, number];
  fibraGMin?: number;
  notas: string;
}

export interface ConfiguracionClinica {
  nombreMedico: string;
  cedulaProfesional?: string;
  especialidad?: string;
  telefonoConsultorio?: string;
  logoDataUrl?: string;
}
