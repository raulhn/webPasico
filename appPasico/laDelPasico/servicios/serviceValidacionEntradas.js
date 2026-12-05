import Constantes from "../config/constantes.js";
import ServiceComun from "./serviceComun.js";

function validarEntrada(idReserva, idEvento, cerrarSesion) {
  return ServiceComun.peticionSesion(
    "POST",
    Constantes.URL_SERVICIO_MOVIL + "validar_entrada_auditorio",
    { id_reserva: idReserva, id_evento: idEvento },
    cerrarSesion
  );
}

module.exports.validarEntrada = validarEntrada;
