import { peticionServicio } from "./ServiceComun";
import { URL_SERVICIO_MOVIL } from "../config/Constantes";

export function obtenerCursos() {
  return peticionServicio(
    "GET",
    URL_SERVICIO_MOVIL + "obtener_cursos_inscripcion",
    null,
  );
}

export function registrarCurso(curso) {
  return peticionServicio(
    "POST",
    URL_SERVICIO_MOVIL + "registrar_curso_inscripcion",
    curso,
  );
}

export function obtenerInscripciones() {
  return peticionServicio(
    "GET",
    URL_SERVICIO_MOVIL + "obtener_inscripciones_curso",
    null,
  );
}
