const conexion = require("../conexion.js");
const constantes = require("../constantes.js");
const gestorBaseDatos = require("./base_datos.js");
const parametros = require("./parametros.js");

function fechaValida(fecha) {
  return (
    fecha === null || fecha === undefined || /^\d{4}-\d{2}-\d{2}$/.test(fecha)
  );
}

function validarCurso(datos) {
  return (
    datos &&
    typeof datos.nombre === "string" &&
    datos.nombre.trim().length > 0 &&
    datos.nombre.trim().length <= 100 &&
    typeof datos.descripcion === "string" &&
    datos.descripcion.trim().length > 0 &&
    datos.descripcion.trim().length <= 255 &&
    ["CURSO", "MASTERCLASS"].includes(datos.tipo) &&
    fechaValida(datos.fecha_inicio) &&
    fechaValida(datos.fecha_fin_inscripcion)
  );
}

function validarInscripcion(datos, idempotencyKey) {
  return (
    datos &&
    Number.isInteger(Number(datos.nid_curso)) &&
    typeof datos.nombre === "string" &&
    datos.nombre.trim().length > 0 &&
    datos.nombre.trim().length <= 100 &&
    typeof datos.primer_apellido === "string" &&
    datos.primer_apellido.trim().length > 0 &&
    datos.primer_apellido.trim().length <= 100 &&
    (!datos.segundo_apellido || datos.segundo_apellido.length <= 100) &&
    typeof datos.correo === "string" &&
    datos.correo.trim().length <= 100 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo.trim()) &&
    (!datos.telefono || datos.telefono.length <= 15) &&
    typeof idempotencyKey === "string" &&
    idempotencyKey.trim().length > 0 &&
    idempotencyKey.length <= 255
  );
}

function escaparHtml(valor) {
  return String(valor)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

async function obtenerCurso(nidCurso) {
  const sql =
    "SELECT * FROM " +
    constantes.ESQUEMA +
    ".curso_inscripcion WHERE nid_curso = " +
    conexion.dbConn.escape(nidCurso);
  const resultados = await gestorBaseDatos.consulta(sql);
  return resultados[0] || null;
}

async function obtenerCursos(disponibles = false) {
  let sql = "SELECT * FROM " + constantes.ESQUEMA + ".curso_inscripcion";
  if (disponibles) {
    sql +=
      " WHERE fecha_fin_inscripcion IS NULL OR fecha_fin_inscripcion >= CURRENT_DATE()";
  }
  sql += " ORDER BY fecha_inicio IS NULL, fecha_inicio, nid_curso DESC";
  return gestorBaseDatos.consulta(sql);
}

async function registrarCurso(datos) {
  if (!validarCurso(datos)) {
    throw new Error("Datos de curso no válidos");
  }
  const sql =
    "INSERT INTO " +
    constantes.ESQUEMA +
    ".curso_inscripcion (nombre, tipo, descripcion, fecha_inicio, fecha_fin_inscripcion) VALUES (" +
    [
      datos.nombre.trim(),
      datos.tipo,
      datos.descripcion.trim(),
      datos.fecha_inicio || null,
      datos.fecha_fin_inscripcion || null,
    ]
      .map((valor) => conexion.dbConn.escape(valor))
      .join(", ") +
    ")";
  const resultado = await gestorBaseDatos.actualiza(sql);
  return obtenerCurso(resultado.insertId);
}

async function obtenerInscripciones() {
  const sql =
    "SELECT i.*, c.nombre AS nombre_curso, c.tipo AS tipo_curso " +
    "FROM " +
    constantes.ESQUEMA +
    ".inscripcion_curso i INNER JOIN " +
    constantes.ESQUEMA +
    ".curso_inscripcion c ON c.nid_curso = i.nid_curso " +
    "ORDER BY i.fecha_creacion DESC";
  return gestorBaseDatos.consulta(sql);
}

function correoHtmlInscripcion(inscripcion, curso) {
  return (
    "<h2>Inscripción registrada</h2>" +
    "<p>Hola " +
    escaparHtml(inscripcion.nombre) +
    ",</p>" +
    "<p>Hemos registrado tu inscripción en <strong>" +
    escaparHtml(curso.nombre) +
    "</strong>.</p>" +
    "<p>Te informaremos de cualquier detalle adicional por correo.</p>"
  );
}

function correoHtmlInscripcionAdministrador(inscripcion, curso) {
  return (
    "<h2>Inscripción registrada</h2>" +
    "<p>Se ha registrado una nueva inscripción en el curso <strong>" +
    escaparHtml(curso.nombre) +
    "</strong>.</p>" +
    "<p> Inscripción recibida por parte del alumno " +
    inscripcion.nombre +
    " " +
    inscripcion.primer_apellido +
    " " +
    (inscripcion.segundo_apellido || "") +
    " con correo electrónico " +
    inscripcion.correo +
    " y teléfono " +
    (inscripcion.telefono || "no proporcionado") +
    ".</p>" +
    "<p>Puedes revisar las inscripciones en el portal de gestión</p>"
  );
}

async function registrarInscripcion(datos, idempotencyKey) {
  if (!validarInscripcion(datos, idempotencyKey)) {
    throw new Error("Datos de inscripción no válidos");
  }
  const curso = await obtenerCurso(datos.nid_curso);
  if (!curso) {
    throw new Error("El curso no existe");
  }
  if (
    curso.fecha_fin_inscripcion &&
    new Date(curso.fecha_fin_inscripcion) <
      new Date(new Date().toISOString().slice(0, 10))
  ) {
    throw new Error("El plazo de inscripción ha finalizado");
  }

  const existente = await gestorBaseDatos.consulta(
    "SELECT * FROM " +
      constantes.ESQUEMA +
      ".inscripcion_curso WHERE idempotency_key = " +
      conexion.dbConn.escape(idempotencyKey),
  );
  if (existente.length > 0) {
    return { inscripcion: existente[0], repetida: true };
  }

  const sql =
    "INSERT INTO " +
    constantes.ESQUEMA +
    ".inscripcion_curso (nid_curso, nombre, primer_apellido, segundo_apellido, correo, telefono, idempotency_key) VALUES (" +
    [
      datos.nid_curso,
      datos.nombre.trim(),
      datos.primer_apellido.trim(),
      datos.segundo_apellido ? datos.segundo_apellido.trim() : null,
      datos.correo.trim(),
      datos.telefono ? datos.telefono.trim() : null,
      idempotencyKey,
    ]
      .map((valor) => conexion.dbConn.escape(valor))
      .join(", ") +
    ")";
  let resultado;
  try {
    resultado = await gestorBaseDatos.actualiza(sql);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      const duplicada = await gestorBaseDatos.consulta(
        "SELECT * FROM " +
          constantes.ESQUEMA +
          ".inscripcion_curso WHERE idempotency_key = " +
          conexion.dbConn.escape(idempotencyKey),
      );
      if (duplicada.length > 0) {
        return { inscripcion: duplicada[0], repetida: true };
      }
    }
    throw error;
  }

  const inscripcion = (
    await gestorBaseDatos.consulta(
      "SELECT * FROM " +
        constantes.ESQUEMA +
        ".inscripcion_curso WHERE nid_inscripcion = " +
        conexion.dbConn.escape(resultado.insertId),
    )
  )[0];
  const administrador = await parametros.obtener_valor("CORREO_ADMINISTRADOR");
  const cuerpo = correoHtmlInscripcion(inscripcion, curso);
  const correos = [[inscripcion.correo, "Confirmación de inscripción", cuerpo]];
  if (administrador && administrador.valor) {
    const cuerpoAdministrador = correoHtmlInscripcionAdministrador(
      inscripcion,
      curso,
    );
    await gestorBaseDatos.actualiza(
      "INSERT INTO " +
        constantes.ESQUEMA +
        ".envio_correo (correo_electronico, asunto, cuerpo, estado) VALUES (" +
        conexion.dbConn.escape(administrador.valor) +
        ", 'Confirmación de inscripción', " +
        conexion.dbConn.escape(cuerpoAdministrador) +
        ", '0')",
    );
  }
  for (const correo of correos) {
    await gestorBaseDatos.actualiza(
      "INSERT INTO " +
        constantes.ESQUEMA +
        ".envio_correo (correo_electronico, asunto, cuerpo, estado) VALUES (" +
        correo.map((valor) => conexion.dbConn.escape(valor)).join(", ") +
        ", '0')",
    );
  }
  return { inscripcion, repetida: false };
}

module.exports.obtenerCursos = obtenerCursos;
module.exports.registrarCurso = registrarCurso;
module.exports.registrarInscripcion = registrarInscripcion;
module.exports.obtenerInscripciones = obtenerInscripciones;
