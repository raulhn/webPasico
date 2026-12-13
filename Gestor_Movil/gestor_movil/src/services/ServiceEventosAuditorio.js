import { peticionServicio } from "./ServiceComun";
import * as Constantes from "../config/Constantes.js";

export function obtenerTodosEventos() {
  return peticionServicio(
    "GET",
    Constantes.URL_SERVICIO_MOVIL + "obtener_todos_eventos_auditorio",
    null,
  );
}

export function obtenerEvento(idEvento) {
  return peticionServicio(
    "GET",
    Constantes.URL_SERVICIO_MOVIL +
      "obtener_evento_auditorio/" +
      encodeURIComponent(idEvento),
    null,
  );
}

export function registrarEvento(nombre, fecha) {
  return peticionServicio(
    "POST",
    Constantes.URL_SERVICIO_MOVIL + "registrar_evento_auditorio",
    { nombre, fecha },
  );
}
