import { peticionServicio } from "./ServiceComun";
import * as Constantes from "../config/Constantes.js";

export function obtenerReservas(idEvento) {
  return peticionServicio(
    "GET",
    Constantes.URL_SERVICIO_MOVIL +
      "obtener_reservas_auditorio/" +
      encodeURIComponent(idEvento),
    null,
  );
}

export function confirmarReserva(idReserva) {
  return peticionServicio(
    "POST",
    Constantes.URL_SERVICIO_MOVIL + "confirmar_reserva_auditorio",
    { id_reserva: idReserva },
  );
}

export function cancelarReserva(idReserva) {
  return peticionServicio(
    "POST",
    Constantes.URL_SERVICIO_MOVIL + "cancelar_reserva_auditorio",
    { id_reserva: idReserva },
  );
}
