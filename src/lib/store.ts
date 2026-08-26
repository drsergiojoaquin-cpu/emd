import { ALIMENTOS_EJEMPLO_DEFECTO, EQUIVALENTES_SMAE_DEFECTO } from "../data/smae";
import { PLANTILLAS_DEFECTO } from "../data/plantillas";
import { RECOMENDACIONES_DEFECTO } from "./nutrition";
import type {
  AlimentoEjemplo,
  ConfiguracionClinica,
  EquivalenteSMAE,
  Paciente,
  PlanDieta,
  PlantillaDieta,
  RecomendacionNutricional,
} from "../types";
import { ahoraIso, escribirColeccion, generarId, leerColeccion } from "./storage";

const CLAVES = {
  pacientes: "pacientes",
  planes: "planes",
  equivalentes: "equivalentes_smae",
  alimentos: "alimentos_ejemplo",
  plantillas: "plantillas",
  recomendaciones: "recomendaciones",
  configuracion: "configuracion",
} as const;

const CONFIG_DEFECTO: ConfiguracionClinica = {
  nombreMedico: "",
  cedulaProfesional: "",
  especialidad: "",
  telefonoConsultorio: "",
};

export async function inicializarDatos(): Promise<void> {
  const pacientes = await leerColeccion<Paciente[]>(CLAVES.pacientes);
  if (pacientes === null) await escribirColeccion(CLAVES.pacientes, []);

  const planes = await leerColeccion<PlanDieta[]>(CLAVES.planes);
  if (planes === null) await escribirColeccion(CLAVES.planes, []);

  const equivalentes = await leerColeccion<EquivalenteSMAE[]>(CLAVES.equivalentes);
  if (equivalentes === null) await escribirColeccion(CLAVES.equivalentes, EQUIVALENTES_SMAE_DEFECTO);

  const alimentos = await leerColeccion<AlimentoEjemplo[]>(CLAVES.alimentos);
  if (alimentos === null) await escribirColeccion(CLAVES.alimentos, ALIMENTOS_EJEMPLO_DEFECTO);

  const plantillas = await leerColeccion<PlantillaDieta[]>(CLAVES.plantillas);
  if (plantillas === null) await escribirColeccion(CLAVES.plantillas, PLANTILLAS_DEFECTO);

  const recomendaciones = await leerColeccion<RecomendacionNutricional[]>(CLAVES.recomendaciones);
  if (recomendaciones === null)
    await escribirColeccion(CLAVES.recomendaciones, RECOMENDACIONES_DEFECTO);

  const configuracion = await leerColeccion<ConfiguracionClinica>(CLAVES.configuracion);
  if (configuracion === null) await escribirColeccion(CLAVES.configuracion, CONFIG_DEFECTO);
}

// --- Pacientes ---

export async function listarPacientes(): Promise<Paciente[]> {
  return (await leerColeccion<Paciente[]>(CLAVES.pacientes)) ?? [];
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

export async function eliminarPaciente(id: string): Promise<void> {
  const pacientes = (await listarPacientes()).filter((p) => p.id !== id);
  await escribirColeccion(CLAVES.pacientes, pacientes);
  const planes = (await listarPlanes()).filter((p) => p.pacienteId !== id);
  await escribirColeccion(CLAVES.planes, planes);
}

// --- Planes de dieta ---

export async function listarPlanes(): Promise<PlanDieta[]> {
  return (await leerColeccion<PlanDieta[]>(CLAVES.planes)) ?? [];
}

export async function listarPlanesDePaciente(pacienteId: string): Promise<PlanDieta[]> {
  return (await listarPlanes()).filter((p) => p.pacienteId === pacienteId);
}

export async function guardarPlan(
  datos: Omit<PlanDieta, "id" | "creadoEl" | "actualizadoEl"> & { id?: string },
): Promise<PlanDieta> {
  const planes = await listarPlanes();
  const ahora = ahoraIso();
  if (datos.id) {
    const idx = planes.findIndex((p) => p.id === datos.id);
    if (idx >= 0) {
      const actualizado: PlanDieta = { ...planes[idx], ...datos, actualizadoEl: ahora };
      planes[idx] = actualizado;
      await escribirColeccion(CLAVES.planes, planes);
      return actualizado;
    }
  }
  const nuevo: PlanDieta = { ...datos, id: generarId("plan"), creadoEl: ahora, actualizadoEl: ahora };
  planes.push(nuevo);
  await escribirColeccion(CLAVES.planes, planes);
  return nuevo;
}

export async function eliminarPlan(id: string): Promise<void> {
  const planes = (await listarPlanes()).filter((p) => p.id !== id);
  await escribirColeccion(CLAVES.planes, planes);
}

// --- Equivalentes SMAE (editable) ---

export async function listarEquivalentes(): Promise<EquivalenteSMAE[]> {
  return (await leerColeccion<EquivalenteSMAE[]>(CLAVES.equivalentes)) ?? EQUIVALENTES_SMAE_DEFECTO;
}

export async function guardarEquivalentes(tabla: EquivalenteSMAE[]): Promise<void> {
  await escribirColeccion(CLAVES.equivalentes, tabla);
}

export async function restaurarEquivalentesDefecto(): Promise<EquivalenteSMAE[]> {
  await escribirColeccion(CLAVES.equivalentes, EQUIVALENTES_SMAE_DEFECTO);
  return EQUIVALENTES_SMAE_DEFECTO;
}

// --- Alimentos ejemplo (editable) ---

export async function listarAlimentos(): Promise<AlimentoEjemplo[]> {
  return (await leerColeccion<AlimentoEjemplo[]>(CLAVES.alimentos)) ?? ALIMENTOS_EJEMPLO_DEFECTO;
}

export async function guardarAlimentos(lista: AlimentoEjemplo[]): Promise<void> {
  await escribirColeccion(CLAVES.alimentos, lista);
}

// --- Plantillas (editable) ---

export async function listarPlantillas(): Promise<PlantillaDieta[]> {
  return (await leerColeccion<PlantillaDieta[]>(CLAVES.plantillas)) ?? PLANTILLAS_DEFECTO;
}

export async function guardarPlantillas(lista: PlantillaDieta[]): Promise<void> {
  await escribirColeccion(CLAVES.plantillas, lista);
}

// --- Recomendaciones nutricionales (editable) ---

export async function listarRecomendaciones(): Promise<RecomendacionNutricional[]> {
  return (
    (await leerColeccion<RecomendacionNutricional[]>(CLAVES.recomendaciones)) ??
    RECOMENDACIONES_DEFECTO
  );
}

export async function guardarRecomendaciones(lista: RecomendacionNutricional[]): Promise<void> {
  await escribirColeccion(CLAVES.recomendaciones, lista);
}

export async function restaurarRecomendacionesDefecto(): Promise<RecomendacionNutricional[]> {
  await escribirColeccion(CLAVES.recomendaciones, RECOMENDACIONES_DEFECTO);
  return RECOMENDACIONES_DEFECTO;
}

// --- Configuración clínica ---

export async function obtenerConfiguracion(): Promise<ConfiguracionClinica> {
  return (await leerColeccion<ConfiguracionClinica>(CLAVES.configuracion)) ?? CONFIG_DEFECTO;
}

export async function guardarConfiguracion(config: ConfiguracionClinica): Promise<void> {
  await escribirColeccion(CLAVES.configuracion, config);
}

// --- Respaldo completo (exportar / importar) ---

export interface RespaldoCompleto {
  version: 1;
  exportadoEl: string;
  pacientes: Paciente[];
  planes: PlanDieta[];
  equivalentes: EquivalenteSMAE[];
  alimentos: AlimentoEjemplo[];
  plantillas: PlantillaDieta[];
  recomendaciones: RecomendacionNutricional[];
  configuracion: ConfiguracionClinica;
}

export async function generarRespaldo(): Promise<RespaldoCompleto> {
  return {
    version: 1,
    exportadoEl: ahoraIso(),
    pacientes: await listarPacientes(),
    planes: await listarPlanes(),
    equivalentes: await listarEquivalentes(),
    alimentos: await listarAlimentos(),
    plantillas: await listarPlantillas(),
    recomendaciones: await listarRecomendaciones(),
    configuracion: await obtenerConfiguracion(),
  };
}

export async function restaurarRespaldo(respaldo: RespaldoCompleto): Promise<void> {
  await escribirColeccion(CLAVES.pacientes, respaldo.pacientes ?? []);
  await escribirColeccion(CLAVES.planes, respaldo.planes ?? []);
  await escribirColeccion(CLAVES.equivalentes, respaldo.equivalentes ?? EQUIVALENTES_SMAE_DEFECTO);
  await escribirColeccion(CLAVES.alimentos, respaldo.alimentos ?? ALIMENTOS_EJEMPLO_DEFECTO);
  await escribirColeccion(CLAVES.plantillas, respaldo.plantillas ?? PLANTILLAS_DEFECTO);
  await escribirColeccion(CLAVES.recomendaciones, respaldo.recomendaciones ?? RECOMENDACIONES_DEFECTO);
  await escribirColeccion(CLAVES.configuracion, respaldo.configuracion ?? CONFIG_DEFECTO);
}
