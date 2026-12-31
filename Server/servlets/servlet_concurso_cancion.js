const jwt = require('jsonwebtoken')
const logica = require('../logica/concurso_cancion.js')
const usuarios = require('../logica/usuario.js')

function secreto () {
  if (!process.env.CONCURSO_JWT_SECRET) {
    throw new logica.ErrorConcurso(503, 'La votación no está configurada')
  }
  return process.env.CONCURSO_JWT_SECRET
}

function cookieNombre (pase) {
  return `voto_concurso_${pase}`
}

function leerCookie (req, nombre) {
  const cookies = (req.headers.cookie || '').split(';')
  const entrada = cookies.map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(`${nombre}=`))
  if (!entrada) return null
  try {
    return decodeURIComponent(entrada.slice(nombre.length + 1))
  } catch {
    return null
  }
}

async function votoPrevio (req, pase) {
  const clave = secreto()
  const token = leerCookie(req, cookieNombre(pase))
  if (!token) return false
  let datos
  try {
    datos = jwt.verify(token, clave, { algorithms: ['HS256'] })
  } catch {
    return false
  }
  if (!Number.isFinite(datos.exp) || !Number.isSafeInteger(datos.nid_papeleta) || datos.nid_papeleta <= 0 ||
      datos.nid_pase !== pase || !Array.isArray(datos.canciones) ||
      datos.canciones.length !== 3 || !datos.canciones.every(Number.isSafeInteger)) return false
  const papeleta = await logica.obtenerPapeleta(pase, datos.nid_papeleta)
  return Boolean(logica.coincidePapeleta(papeleta, { pase, canciones: datos.canciones }))
}

function guardarCookie (res, papeleta) {
  const token = jwt.sign({
    nid_papeleta: papeleta.nid_papeleta,
    nid_pase: papeleta.nid_pase,
    canciones: [papeleta.nid_cancion_1, papeleta.nid_cancion_2, papeleta.nid_cancion_3]
  }, secreto(), { algorithm: 'HS256', expiresIn: '1d' })
  res.cookie(cookieNombre(papeleta.nid_pase), token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000
  })
}

function endpoint (fn, administrador = false) {
  return async (req, res) => {
    try {
      if (administrador && (!req.session || !req.session.nombre ||
          !(await usuarios.esAdministrador(req.session.nombre)))) {
        return res.status(403).send({ error: true, message: 'No autorizado' })
      }
      const resultado = await fn(req, res)
      return res.status(200).send({ error: false, ...resultado })
    } catch (error) {
      if (!error.status) console.error('Error en el concurso de la canción', error)
      return res.status(error.status || 500).send({
        error: true,
        message: error.status ? error.message : 'No se ha podido completar la operación'
      })
    }
  }
}

const obtenerConcursos = endpoint(async () => ({ concursos: await logica.obtenerConcursos() }))
const obtenerPases = endpoint(async (req) => ({ pases: await logica.obtenerPases(req.params.concurso) }))
const obtenerCanciones = endpoint(async (req) => ({ canciones: await logica.obtenerCanciones(logica.id(req.params.concurso)) }))
const catalogoCanciones = endpoint(async () => ({ canciones: await logica.obtenerCanciones() }), true)
const crearConcurso = endpoint(async (req) => ({ nid_concurso: await logica.crearConcurso(req.body.nombre) }), true)
const crearPase = endpoint(async (req) => ({ nid_pase: await logica.crearPase(req.params.concurso, req.body.nombre) }), true)
const crearCancion = endpoint(async (req) => ({ nid_cancion: await logica.crearCancion(req.params.concurso, req.body.titulo) }), true)
const asociarCancion = endpoint(async (req) => { await logica.asociarCancion(req.params.concurso, req.params.cancion, true); return {} }, true)
const desasociarCancion = endpoint(async (req) => { await logica.asociarCancion(req.params.concurso, req.params.cancion, false); return {} }, true)
const eliminarCancion = endpoint(async (req) => { await logica.eliminarCancion(req.params.cancion); return {} }, true)
const abrirPase = endpoint(async (req) => { await logica.cambiarEstado(req.params.pase, true); return {} }, true)
const cerrarPase = endpoint(async (req) => { await logica.cambiarEstado(req.params.pase, false); return {} }, true)

const comprobarVoto = endpoint(async (req) => {
  const pase = logica.id(req.params.pase)
  return { ya_voto: await votoPrevio(req, pase) }
})

const registrarVoto = endpoint(async (req, res) => {
  secreto()
  const voto = logica.validarPapeleta(req.params.pase, req.body.canciones, req.body.clave_idempotencia)
  let papeleta = await logica.buscarReintento(voto)
  if (!papeleta) {
    if (await votoPrevio(req, voto.pase)) throw new logica.ErrorConcurso(409, 'Ya existe un voto previo para este pase')
    papeleta = await logica.registrarVoto(voto)
  }
  guardarCookie(res, papeleta)
  return { message: 'Voto registrado correctamente' }
})

const obtenerResultados = endpoint(async (req) => {
  const resultados = await logica.obtenerResultados(req.params.pase)
  const maximo = resultados.length ? Number(resultados[0].puntos) : null
  return {
    resultados: resultados.map((resultado) => ({
      ...resultado,
      puntos: Number(resultado.puntos),
      ganadora: Number(resultado.puntos) === maximo
    }))
  }
})

module.exports = {
  obtenerConcursos,
  obtenerPases,
  obtenerCanciones,
  catalogoCanciones,
  crearConcurso,
  crearPase,
  crearCancion,
  asociarCancion,
  desasociarCancion,
  eliminarCancion,
  abrirPase,
  cerrarPase,
  comprobarVoto,
  registrarVoto,
  obtenerResultados
}
