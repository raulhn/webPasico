const gestor = require("../logica/reservasAuditorio.js");
const servletComun = require("./servlet_comun.js");
const constantes = require("../constantes.js");
const entradas = require("../logica/entradasAuditorio.js");
const parametros = require("../logica/parametros.js");

const TIPOS_ASIENTO = ["PATIO", "PLATEA", "PLATEA_LAT_IZQ", "PLATEA_LAT_DER"];
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_ASIENTOS = 10;
const FECHA_EVENTO_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/;

function normalizarFechaEvento(fecha) {
  const valor = typeof fecha === "string" ? fecha.trim() : "";
  const coincidencia = FECHA_EVENTO_REGEX.exec(valor);
  if (!coincidencia) return null;

  const [, anio, mes, dia, horas, minutos, segundos = "00"] = coincidencia;
  const fechaUtc = new Date(
    Date.UTC(
      Number(anio),
      Number(mes) - 1,
      Number(dia),
      Number(horas),
      Number(minutos),
      Number(segundos),
    ),
  );

  if (
    fechaUtc.getUTCFullYear() !== Number(anio) ||
    fechaUtc.getUTCMonth() !== Number(mes) - 1 ||
    fechaUtc.getUTCDate() !== Number(dia) ||
    Number(horas) > 23 ||
    Number(minutos) > 59 ||
    Number(segundos) > 59
  ) {
    return null;
  }

  // datetime-local representa la hora civil de España; no debe convertirse
  // usando la zona horaria del servidor antes de guardarse en MySQL.
  return `${anio}-${mes}-${dia} ${horas}:${minutos}:${segundos}`;
}

function validarReserva(body) {
  const { id_evento, nombre, primer_apellido, email, asientos, telefono } =
    body;
  if (!id_evento || !nombre || !primer_apellido || !email) {
    return "Datos de reserva incompletos";
  }
  if (nombre.length > 50 || primer_apellido.length > 50) {
    return "Nombre o apellido demasiado largo";
  }
  if (email.length > 300 || !REGEX_EMAIL.test(email)) return "Email no válido";
  if (telefono && String(telefono).length > 15) return "Teléfono no válido";
  if (!Array.isArray(asientos) || asientos.length === 0) {
    return "Debe seleccionar al menos un asiento";
  }
  if (asientos.length > MAX_ASIENTOS) {
    return `No se pueden reservar más de ${MAX_ASIENTOS} asientos`;
  }
  const vistos = new Set();
  for (const asiento of asientos) {
    if (
      !TIPOS_ASIENTO.includes(asiento.tipo) ||
      !Number.isInteger(asiento.num_asiento) ||
      asiento.num_asiento <= 0
    ) {
      return "Asiento no válido";
    }
    const clave = `${asiento.tipo}-${asiento.num_asiento}`;
    if (vistos.has(clave)) return "Asiento duplicado en la reserva";
    vistos.add(clave);
  }
  return null;
}

async function notificar(envio, reserva) {
  try {
    const resultado = await envio(reserva);
    if (resultado && resultado.error) console.error(resultado.message);
  } catch (error) {
    console.error("Reservas auditorio: error al notificar", error);
  }
}

function responderError(res, error) {
  res.status(400).send({ error: true, mensaje: error.message });
}

async function obtenerEventos(req, res) {
  try {
    res.send({ error: false, eventos: await gestor.obtenerEventos(false) });
  } catch (error) {
    responderError(res, error);
  }
}

async function obtenerEvento(req, res) {
  try {
    res.send({
      error: false,
      evento: await gestor.obtenerEvento(req.params.id_evento),
    });
  } catch (error) {
    responderError(res, error);
  }
}

async function registrarReserva(req, res) {
  try {
    const errorValidacion = validarReserva(req.body);
    if (errorValidacion) {
      res.status(422).send({ error: true, mensaje: errorValidacion });
      return;
    }

    const respuesta = await gestor.crearReserva(
      req.body,
      req.body.asientos,
      req.get("Idempotency-Key"),
    );
    if (!respuesta.repetida) {
      const reserva = await gestor.obtenerReserva(respuesta.id_reserva, null);
      notificar(entradas.enviarConfirmacionPendiente, reserva);
      notificar(entradas.enviarAvisoReservaAdministrador, reserva);
    }
    res.status(201).send({
      error: false,
      reserva: { id_reserva: respuesta.id_reserva, estado: respuesta.estado },
    });
  } catch (error) {
    responderError(res, error);
  }
}

async function registrarReservaPresencial(req, res) {
  try {
    if (!(await comprobarAdministrador(req, res))) return;
    const errorValidacion = validarReservaPresencial(req.body);
    if (errorValidacion) {
      res.status(422).send({ error: true, mensaje: errorValidacion });
      return;
    }
    const emailAdministrador = await parametros.obtener_valor(
      "EMAIL_ADMINISTRADOR_CAES",
    );
    if (!emailAdministrador || !emailAdministrador.valor) {
      throw new Error("No se ha configurado el email del administrador");
    }
    const respuesta = await gestor.crearReserva(
      {
        ...req.body,
        email: emailAdministrador.valor,
        tipo: "PRESENCIAL",
        estado: "CONFIRMADA",
      },
      req.body.asientos,
      null,
    );
    res.status(201).send({ error: false, reserva: respuesta });
  } catch (error) {
    responderError(res, error);
  }
}

async function consultarReserva(req, res) {
  try {
    if (!req.query.email) {
      res.status(422).send({
        error: true,
        mensaje: "El email es obligatorio para consultar la reserva",
      });
      return;
    }
    res.send({
      error: false,
      reserva: await gestor.obtenerReserva(
        req.params.id_reserva,
        req.query.email,
      ),
    });
  } catch (error) {
    responderError(res, error);
  }
}

async function comprobarAdministrador(req, res) {
  const permitido = await servletComun.comprobarRol(req, res, [
    constantes.ADMINISTRADOR,
  ]);
  if (!permitido) {
    res
      .status(403)
      .send({ error: true, mensaje: "No tienes permisos de administrador" });
  }
  return permitido;
}

async function registrarEvento(req, res) {
  try {
    if (!(await comprobarAdministrador(req, res))) return;
    const { nombre, fecha } = req.body;
    const fechaEvento = normalizarFechaEvento(fecha);
    if (!nombre || nombre.length > 100 || !fechaEvento) {
      res
        .status(422)
        .send({ error: true, mensaje: "Datos de evento no válidos" });
      return;
    }
    const idEvento = await gestor.crearEvento(nombre, fechaEvento);
    res.status(201).send({ error: false, id_evento: idEvento });
  } catch (error) {
    responderError(res, error);
  }
}

async function obtenerTodosLosEventos(req, res) {
  try {
    if (!(await comprobarAdministrador(req, res))) return;
    res.send({ error: false, eventos: await gestor.obtenerEventos(true) });
  } catch (error) {
    responderError(res, error);
  }
}

async function obtenerReservas(req, res) {
  try {
    if (!(await comprobarAdministrador(req, res))) return;
    const reservas = await gestor.obtenerReservas(req.params.id_evento);
    res.send({ error: false, reservas });
  } catch (error) {
    responderError(res, error);
  }
}

async function cambiarEstado(req, res, estado, envio) {
  try {
    if (!(await comprobarAdministrador(req, res))) return;
    const reserva = await gestor.cambiarEstado(req.body.id_reserva, estado);
    notificar(envio, reserva);
    res.send({ error: false, reserva });
  } catch (error) {
    responderError(res, error);
  }
}

async function confirmarReserva(req, res) {
  return cambiarEstado(
    req,
    res,
    "CONFIRMADA",
    entradas.enviarConfirmacionConfirmada,
  );
}

async function cancelarReserva(req, res) {
  return cambiarEstado(
    req,
    res,
    "CANCELADA",
    entradas.enviarConfirmacionCancelada,
  );
}

async function validarEntrada(req, res) {
  try {
    if (!(await comprobarAdministrador(req, res))) return;
    if (!req.body.id_reserva || !req.body.id_evento) {
      res
        .status(422)
        .send({ error: true, mensaje: "Datos de entrada incompletos" });
      return;
    }

    res.send({
      error: false,
      validacion: await gestor.validarEntrada(
        req.body.id_reserva,
        req.body.id_evento,
      ),
    });
  } catch (error) {
    responderError(res, error);
  }
}

async function descargarEntrada(req, res) {
  try {
    if (!(await comprobarAdministrador(req, res))) return;
    const reserva = await gestor.obtenerReserva(req.params.id_reserva, null);
    if (reserva.estado !== "CONFIRMADA") {
      res.status(422).send({
        error: true,
        mensaje: "Solo se pueden descargar entradas confirmadas",
      });
      return;
    }
    const pdf = await entradas.generarEntradaPdf(reserva);
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="entrada_${reserva.id_reserva}.pdf"`,
    });
    res.send(pdf);
  } catch (error) {
    responderError(res, error);
  }
}

function validarReservaPresencial(body) {
  const { id_evento, nombre, primer_apellido, asientos, telefono } = body;
  if (!id_evento || !nombre || !primer_apellido) {
    return "Datos de reserva incompletos";
  }
  if (nombre.length > 50 || primer_apellido.length > 50) {
    return "Nombre o apellido demasiado largo";
  }
  if (telefono && String(telefono).length > 15) return "Teléfono no válido";
  if (!Array.isArray(asientos) || asientos.length === 0) {
    return "Debe seleccionar al menos un asiento";
  }
  if (asientos.length > MAX_ASIENTOS) {
    return `No se pueden reservar más de ${MAX_ASIENTOS} asientos`;
  }
  const vistos = new Set();
  for (const asiento of asientos) {
    if (
      !TIPOS_ASIENTO.includes(asiento.tipo) ||
      !Number.isInteger(asiento.num_asiento) ||
      asiento.num_asiento <= 0
    ) {
      return "Asiento no válido";
    }
    const clave = `${asiento.tipo}-${asiento.num_asiento}`;
    if (vistos.has(clave)) return "Asiento duplicado en la reserva";
    vistos.add(clave);
  }
  return null;
}

module.exports = {
  obtenerEventos,
  obtenerEvento,
  registrarReserva,
  registrarReservaPresencial,
  consultarReserva,
  registrarEvento,
  obtenerTodosLosEventos,
  obtenerReservas,
  confirmarReserva,
  cancelarReserva,
  validarEntrada,
  descargarEntrada,
};
