const fs = require("fs").promises;
const path = require("path");
const QRCode = require("qrcode");
const libreOffice = require("libreoffice-convert");
const nodemail = require("./nodemail.js");
const parametros = require("./parametros.js");

libreOffice.convertAsync = require("util").promisify(libreOffice.convert);

const RUTA_PLANTILLA = path.join(
  __dirname,
  "..",
  "Plantilla",
  "ENTRADA_AUDITORIO.rtf",
);

function escaparRtf(texto) {
  return String(texto ?? "")
    .replace(/[\\{}]/g, (c) => "\\" + c)
    .replace(/[^\x00-\x7f]/g, (c) => "\\'" + c.charCodeAt(0).toString(16));
}

function formatearFecha(fecha) {
  return new Date(fecha).toLocaleString("es-ES", {
    dateStyle: "full",
    timeStyle: "short",
  });
}

function describirAsientos(asientos) {
  return asientos.map((a) => {
    const fila = Math.floor(a.num_asiento / 100);
    const asiento = a.num_asiento % 100;
    return `${a.tipo} - Fila ${fila} - Asiento ${asiento}`;
  });
}

function formatearAsientosHtml(asientos) {
  return (
    "<ul>" +
    describirAsientos(asientos)
      .map((asiento) => `<li>${asiento}</li>`)
      .join("") +
    "</ul>"
  );
}

function formatearAsientosRtf(asientos) {
  return describirAsientos(asientos)
    .map((a) => {
      return escaparRtf(a);
    })
    .join("\\line ");
}

async function generarQrRtf(reserva) {
  const png = await QRCode.toBuffer(
    JSON.stringify({
      id_reserva: reserva.id_reserva,
      id_evento: reserva.id_evento,
    }),
    { width: 300, margin: 1 },
  );
  return `{\\pict\\pngblip\\picwgoal2400\\pichgoal2400 ${png.toString("hex")}}`;
}

async function generarEntradaPdf(reserva) {
  let texto = (await fs.readFile(RUTA_PLANTILLA)).toString();
  const nombre = [
    reserva.nombre,
    reserva.primer_apellido,
    reserva.segundo_apellido,
  ]
    .filter(Boolean)
    .join(" ");
  const valores = {
    "||NOMBRE_EVENTO||": escaparRtf(reserva.evento),
    "||FECHA_EVENTO||": escaparRtf(formatearFecha(reserva.fecha)),
    "||ID_RESERVA||": escaparRtf(reserva.id_reserva),
    "||NOMBRE_PERSONA||": escaparRtf(nombre),
    "||ASIENTOS||": formatearAsientosRtf(reserva.asientos),
  };
  for (const [clave, valor] of Object.entries(valores)) {
    texto = texto.split(clave).join(valor);
  }
  texto = texto.split("||QR||").join(await generarQrRtf(reserva));
  return libreOffice.convertAsync(Buffer.from(texto), ".pdf", undefined);
}

function cuerpo(reserva, mensaje) {
  return (
    `<p>Hola ${reserva.nombre},</p><p>${mensaje}</p>` +
    `<p>Evento: <b>${reserva.evento}</b><br>Fecha: ${formatearFecha(reserva.fecha)}<br>` +
    `Reserva nº ${reserva.id_reserva}<br>Asientos:</p>${formatearAsientosHtml(reserva.asientos)}`
  );
}

function enviarConfirmacionPendiente(reserva) {
  return nodemail.enviarEmail(
    reserva.email,
    "Reserva recibida",
    cuerpo(
      reserva,
      "Hemos registrado tu reserva, que se encuentra en estado PENDIENTE de confirmación.",
    ),
  );
}

function cuerpoAdministrador(reserva, mensaje) {
  return (
    `<p>${mensaje}</p>` +
    `<p>Evento: <b>${reserva.evento}</b><br>Fecha: ${formatearFecha(reserva.fecha)}<br>` +
    `Reserva nº ${reserva.id_reserva}<br>Asientos:</p>${formatearAsientosHtml(reserva.asientos)}`
  );
}

async function enviarAvisoReservaAdministrador(reserva) {
  try {
    const email = await parametros.obtener_valor("EMAIL_ADMINISTRADOR_CAES");

    return nodemail.enviarEmail(
      email.valor,
      "Nueva reserva de auditorio",
      cuerpoAdministrador(
        reserva,
        "Se ha realizado una nueva reserva en el auditorio. Por favor, revisa y confirma la reserva.",
      ),
    );
  } catch (error) {
    console.error("Error al enviar aviso al administrador:", error);
    throw new Error("Error al enviar aviso al administrador");
  }
}

async function enviarConfirmacionConfirmada(reserva) {
  const pdf = await generarEntradaPdf(reserva);
  return nodemail.enviarEmail(
    reserva.email,
    "Reserva confirmada",
    cuerpo(
      reserva,
      "Tu reserva ha sido CONFIRMADA. Adjuntamos tu entrada con el código QR.",
    ),
    [{ filename: `entrada_${reserva.id_reserva}.pdf`, content: pdf }],
  );
}

function enviarConfirmacionCancelada(reserva) {
  return nodemail.enviarEmail(
    reserva.email,
    "Reserva cancelada",
    cuerpo(reserva, "Tu reserva ha sido CANCELADA."),
  );
}

module.exports = {
  generarEntradaPdf,
  enviarConfirmacionPendiente,
  enviarConfirmacionConfirmada,
  enviarConfirmacionCancelada,
  enviarAvisoReservaAdministrador,
};
