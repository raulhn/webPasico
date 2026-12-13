const conexion = require("../conexion.js");
const constantes = require("../constantes.js");

const esquema = constantes.ESQUEMA;
const estadosActivos = "('PENDIENTE', 'CONFIRMADA')";

function query(connection, sql, values = []) {
  return new Promise((resolve, reject) => {
    connection.query(sql, values, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
  });
}

function withConnection(work) {
  return new Promise((resolve, reject) => {
    conexion.pool.getConnection(async (error, connection) => {
      if (error) {
        reject(error);
        return;
      }
      try {
        resolve(await work(connection));
      } catch (workError) {
        reject(workError);
      } finally {
        connection.release();
      }
    });
  });
}

async function obtenerEventos(incluirPasados = false) {
  const filtro = incluirPasados ? "" : "WHERE fecha >= NOW()";
  return query(
    conexion.pool,
    `SELECT e.id_evento, e.nombre,
            DATE_FORMAT(e.fecha, '%Y-%m-%d %H:%i:%s') AS fecha,
            COUNT(DISTINCT ar.id_asiento_reserva) AS asientos_reservados
       FROM ${esquema}.eventos e
       LEFT JOIN ${esquema}.reservas r
         ON r.id_evento = e.id_evento AND r.estado IN ${estadosActivos}
       LEFT JOIN ${esquema}.asiento_reserva ar ON ar.id_reserva = r.id_reserva
       ${filtro}
       GROUP BY e.id_evento
       ORDER BY e.fecha ASC`,
  );
}

async function obtenerEvento(idEvento) {
  const eventos = await query(
    conexion.pool,
    `SELECT id_evento, nombre,
            DATE_FORMAT(fecha, '%Y-%m-%d %H:%i:%s') AS fecha
       FROM ${esquema}.eventos WHERE id_evento = ?`,
    [idEvento],
  );
  if (eventos.length === 0) throw new Error("Evento no encontrado");
  const asientos = await query(
    conexion.pool,
    `SELECT ar.num_asiento, ar.tipo
       FROM ${esquema}.asiento_reserva ar
       INNER JOIN ${esquema}.reservas r ON r.id_reserva = ar.id_reserva
      WHERE r.id_evento = ? AND r.estado IN ${estadosActivos}`,
    [idEvento],
  );
  return { ...eventos[0], asientos_reservados: asientos };
}

async function crearEvento(nombre, fecha) {
  const result = await query(
    conexion.pool,
    `INSERT INTO ${esquema}.eventos (nombre, fecha) VALUES (?, ?)`,
    [nombre, fecha],
  );
  return result.insertId;
}

async function crearReserva(datos, asientos, idempotencyKey) {
  return withConnection(async (connection) => {
    await query(connection, "START TRANSACTION");
    try {
      if (idempotencyKey) {
        const solicitudes = await query(
          connection,
          `SELECT respuesta FROM ${esquema}.solicitudes_reserva WHERE idempotency_key = ? FOR UPDATE`,
          [idempotencyKey],
        );
        if (solicitudes.length > 0) {
          await query(connection, "COMMIT");
          const guardada = solicitudes[0].respuesta;
          return {
            ...(typeof guardada === "string" ? JSON.parse(guardada) : guardada),
            repetida: true,
          };
        }
      }

      const eventos = await query(
        connection,
        `SELECT id_evento FROM ${esquema}.eventos WHERE id_evento = ? AND fecha >= NOW() FOR UPDATE`,
        [datos.id_evento],
      );
      if (eventos.length === 0) throw new Error("Evento no encontrado o finalizado");

      const reservas = await query(
        connection,
        `SELECT ar.num_asiento, ar.tipo
           FROM ${esquema}.asiento_reserva ar
           INNER JOIN ${esquema}.reservas r ON r.id_reserva = ar.id_reserva
          WHERE r.id_evento = ? AND r.estado IN ${estadosActivos}
            AND (ar.num_asiento, ar.tipo) IN (?) FOR UPDATE`,
        [datos.id_evento, asientos.map((asiento) => [asiento.num_asiento, asiento.tipo])],
      );
      if (reservas.length > 0) throw new Error("Uno o más asientos ya están reservados");

      const reserva = await query(
        connection,
        `INSERT INTO ${esquema}.reservas
          (id_evento, nombre, primer_apellido, segundo_apellido, telefono, email, tipo, estado)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          datos.id_evento,
          datos.nombre,
          datos.primer_apellido,
          datos.segundo_apellido || null,
          datos.telefono || null,
          datos.email,
          datos.tipo || "ONLINE",
          datos.estado || "PENDIENTE",
        ],
      );
      for (const asiento of asientos) {
        await query(
          connection,
          `INSERT INTO ${esquema}.asiento_reserva (id_reserva, num_asiento, tipo) VALUES (?, ?, ?)`,
          [reserva.insertId, asiento.num_asiento, asiento.tipo],
        );
      }
      const respuesta = {
        id_reserva: reserva.insertId,
        estado: datos.estado || "PENDIENTE",
      };
      if (idempotencyKey) {
        await query(
          connection,
          `INSERT INTO ${esquema}.solicitudes_reserva (email, idempotency_key, respuesta) VALUES (?, ?, ?)`,
          [datos.email, idempotencyKey, JSON.stringify(respuesta)],
        );
      }
      await query(connection, "COMMIT");
      return respuesta;
    } catch (error) {
      await query(connection, "ROLLBACK");
      throw error;
    }
  });
}

async function obtenerReserva(idReserva, email) {
  const reservas = await query(
    conexion.pool,
    `SELECT r.*, e.nombre AS evento,
            DATE_FORMAT(e.fecha, '%Y-%m-%d %H:%i:%s') AS fecha
       FROM ${esquema}.reservas r
       INNER JOIN ${esquema}.eventos e ON e.id_evento = r.id_evento
      WHERE r.id_reserva = ? AND (? IS NULL OR LOWER(r.email) = LOWER(?))`,
    [idReserva, email || null, email || null],
  );
  if (reservas.length === 0) throw new Error("Reserva no encontrada");
  reservas[0].asientos = await query(
    conexion.pool,
    `SELECT num_asiento, tipo FROM ${esquema}.asiento_reserva WHERE id_reserva = ?`,
    [idReserva],
  );
  return reservas[0];
}

async function obtenerReservas(idEvento) {
  const reservas = await query(
    conexion.pool,
    `SELECT r.id_reserva, r.id_evento, r.nombre, r.primer_apellido,
            r.segundo_apellido, r.telefono, r.email, r.tipo, r.estado,
            r.fecha_creacion, r.fecha_actualizacion
       FROM ${esquema}.reservas r
      WHERE r.id_evento = ?
      ORDER BY r.fecha_creacion ASC`,
    [idEvento],
  );
  for (const reserva of reservas) {
    reserva.asientos = await query(
      conexion.pool,
      `SELECT num_asiento, tipo
         FROM ${esquema}.asiento_reserva
        WHERE id_reserva = ?
        ORDER BY tipo, num_asiento`,
      [reserva.id_reserva],
    );
  }
  return reservas;
}

const estadosOrigen = {
  CONFIRMADA: ["PENDIENTE"],
  CANCELADA: ["PENDIENTE", "CONFIRMADA"],
};

async function cambiarEstado(idReserva, estado) {
  const origenes = estadosOrigen[estado];
  if (!origenes) throw new Error("Estado de reserva no válido");
  const result = await query(
    conexion.pool,
    `UPDATE ${esquema}.reservas SET estado = ? WHERE id_reserva = ? AND estado IN (?)`,
    [estado, idReserva, origenes],
  );
  if (result.affectedRows === 0) {
    throw new Error(`La reserva no existe o no puede pasar a ${estado}`);
  }
  return obtenerReserva(idReserva, null);
}

async function validarEntrada(idReserva, idEvento) {
  const reservas = await query(
    conexion.pool,
    `SELECT id_evento, estado FROM ${esquema}.reservas WHERE id_reserva = ?`,
    [idReserva],
  );
  if (reservas.length === 0) {
    return { valida: false, estado: "INVALIDA", veces: 0 };
  }
  const esValida =
    reservas[0].estado === "CONFIRMADA" &&
    String(reservas[0].id_evento) === String(idEvento);
  const estado = esValida ? "VALIDA" : "INVALIDA";
  await query(
    conexion.pool,
    `INSERT INTO ${esquema}.validacion_entradas (fecha, id_reserva, estado) VALUES (CURDATE(), ?, ?)`,
    [idReserva, estado],
  );
  const conteo = await query(
    conexion.pool,
    `SELECT COUNT(*) AS veces FROM ${esquema}.validacion_entradas WHERE id_reserva = ? AND estado = 'VALIDA'`,
    [idReserva],
  );
  const reserva = await obtenerReserva(idReserva, null);
  return {
    valida: esValida,
    estado,
    veces: conteo[0].veces,
    evento: reserva.evento,
    asientos: reserva.asientos,
  };
}

module.exports = {
  obtenerEventos,
  obtenerEvento,
  crearEvento,
  crearReserva,
  obtenerReserva,
  obtenerReservas,
  cambiarEstado,
  validarEntrada,
};
