const gestor = require("../logica/cursos_inscripciones.js");
const servletComun = require("./servlet_comun.js");
const constantes = require("../constantes.js");

async function comprobarAdministrador(req, res) {
  const permitido = await servletComun.comprobarRol(req, res, [
    constantes.ADMINISTRADOR,
  ]);
  if (!permitido) {
    res.status(403).send({
      error: true,
      mensaje: "No tienes permisos de administrador",
    });
  }
  return permitido;
}

async function registrarCurso(req, res) {
  try {
    if (!(await comprobarAdministrador(req, res))) return;
    res.status(201).send({
      error: false,
      curso: await gestor.registrarCurso(req.body),
    });
  } catch (error) {
    console.error("Error al registrar el curso de inscripción:", error);
    res.status(error.message === "Datos de curso no válidos" ? 422 : 500).send({
      error: true,
      mensaje: error.message,
    });
  }
}

async function obtenerCursos(req, res) {
  try {
    res.send({
      error: false,
      cursos: await gestor.obtenerCursos(req.query.disponibles === "true"),
    });
  } catch (error) {
    console.error("Error al obtener los cursos de inscripción:", error);
    res.status(500).send({ error: true, mensaje: "Error al obtener los cursos" });
  }
}

async function registrarInscripcion(req, res) {
  try {
    const idempotencyKey =
      req.get("Idempotency-Key") || req.body.idempotency_key;
    const resultado = await gestor.registrarInscripcion(
      req.body,
      idempotencyKey,
    );
    res.status(resultado.repetida ? 200 : 201).send({
      error: false,
      repetida: resultado.repetida,
      inscripcion: resultado.inscripcion,
    });
  } catch (error) {
    console.error("Error al registrar la inscripción:", error);
    const codigo =
      error.message.includes("no válidos") ||
      error.message.includes("no existe") ||
      error.message.includes("finalizado")
        ? 422
        : 500;
    res.status(codigo).send({ error: true, mensaje: error.message });
  }
}

async function obtenerInscripciones(req, res) {
  try {
    if (!(await comprobarAdministrador(req, res))) return;
    res.send({
      error: false,
      inscripciones: await gestor.obtenerInscripciones(),
    });
  } catch (error) {
    console.error("Error al obtener las inscripciones:", error);
    res.status(500).send({
      error: true,
      mensaje: "Error al obtener las inscripciones",
    });
  }
}

module.exports.registrarCurso = registrarCurso;
module.exports.obtenerCursos = obtenerCursos;
module.exports.registrarInscripcion = registrarInscripcion;
module.exports.obtenerInscripciones = obtenerInscripciones;
