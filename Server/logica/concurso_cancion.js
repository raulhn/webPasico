const { promisify } = require('util')
const { pool } = require('../conexion.js')

class ErrorConcurso extends Error {
  constructor (status, message) {
    super(message)
    this.status = status
  }
}

function fallo (status, message) {
  throw new ErrorConcurso(status, message)
}

function id (valor) {
  if ((typeof valor !== 'number' && typeof valor !== 'string') ||
      (typeof valor === 'string' && !/^[1-9]\d*$/.test(valor))) {
    fallo(400, 'Identificador no válido')
  }
  const numero = Number(valor)
  if (!Number.isSafeInteger(numero) || numero <= 0 || numero > 2147483647) fallo(400, 'Identificador no válido')
  return numero
}

function texto (valor) {
  if (typeof valor !== 'string' || !valor.trim() || valor.trim().length > 300) {
    fallo(400, 'El nombre debe contener entre 1 y 300 caracteres')
  }
  return valor.trim()
}

function validarPapeleta (pase, canciones, clave) {
  pase = id(pase)
  if (!Array.isArray(canciones) || canciones.length !== 3) fallo(400, 'Seleccione tres canciones')
  canciones = canciones.map(id)
  if (new Set(canciones).size !== 3) fallo(400, 'Las canciones deben ser distintas')
  if (typeof clave !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(clave)) {
    fallo(400, 'Clave de idempotencia no válida')
  }
  return { pase, canciones, clave }
}

async function conexion () {
  const conn = await promisify(pool.getConnection).bind(pool)()
  return {
    conn,
    query: promisify(conn.query).bind(conn),
    begin: promisify(conn.beginTransaction).bind(conn),
    commit: promisify(conn.commit).bind(conn),
    rollback: promisify(conn.rollback).bind(conn)
  }
}

async function consulta (sql, valores = []) {
  const db = await conexion()
  try {
    return await db.query(sql, valores)
  } finally {
    db.conn.release()
  }
}

async function transaccion (fn) {
  const db = await conexion()
  try {
    await db.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED')
    await db.begin()
    const resultado = await fn(db)
    await db.commit()
    return resultado
  } catch (error) {
    await db.rollback()
    throw error
  } finally {
    db.conn.release()
  }
}

const tablas = {
  concursos: 'nid_concurso',
  canciones: 'nid_cancion',
  pases: 'nid_pase'
}

async function coordinar (db, tabla, identificador) {
  const clave = tablas[tabla]
  const filas = await db.query(
    `SELECT DATE_FORMAT(fecha_actualizacion, '%Y-%m-%d %H:%i:%s.%f') AS version FROM pasico.${tabla} WHERE ${clave} = ?`,
    [identificador]
  )
  if (!filas.length) fallo(404, 'Registro no encontrado')
  const resultado = await db.query(
    `UPDATE pasico.${tabla} SET fecha_actualizacion = GREATEST(UTC_TIMESTAMP(6), DATE_ADD(fecha_actualizacion, INTERVAL 1 MICROSECOND)) WHERE ${clave} = ? AND fecha_actualizacion = ?`,
    [identificador, filas[0].version]
  )
  if (resultado.affectedRows !== 1) fallo(409, 'El registro ha cambiado; vuelva a intentarlo')
}

async function concursoEditable (db, concurso) {
  const pases = await db.query(
    "SELECT nid_pase FROM pasico.pases WHERE nid_concurso = ? AND estado <> 'pendiente' LIMIT 1",
    [concurso]
  )
  if (pases.length) fallo(409, 'La votación de este concurso ya ha comenzado')
}

async function obtenerConcursos () {
  return consulta('SELECT nid_concurso, nombre FROM pasico.concursos ORDER BY nombre, nid_concurso')
}

async function obtenerPases (concurso) {
  return consulta('SELECT nid_pase, nid_concurso, nombre, estado FROM pasico.pases WHERE nid_concurso = ? ORDER BY nid_pase', [id(concurso)])
}

async function obtenerCanciones (concurso) {
  if (concurso) {
    return consulta(
      'SELECT c.nid_cancion, c.titulo FROM pasico.canciones c JOIN pasico.canciones_concurso cc ON cc.nid_cancion = c.nid_cancion WHERE cc.nid_concurso = ? AND c.borrado = 0 ORDER BY c.titulo, c.nid_cancion',
      [id(concurso)]
    )
  }
  return consulta('SELECT nid_cancion, titulo FROM pasico.canciones WHERE borrado = 0 ORDER BY titulo, nid_cancion')
}

async function crearConcurso (nombre) {
  const resultado = await consulta(
    'INSERT INTO pasico.concursos (nombre, fecha_creacion, fecha_actualizacion) VALUES (?, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))',
    [texto(nombre)]
  )
  return resultado.insertId
}

async function crearPase (concurso, nombre) {
  concurso = id(concurso)
  nombre = texto(nombre)
  return transaccion(async (db) => {
    await coordinar(db, 'concursos', concurso)
    const resultado = await db.query(
      "INSERT INTO pasico.pases (nid_concurso, nombre, estado, fecha_cambio_estado, fecha_creacion, fecha_actualizacion) VALUES (?, ?, 'pendiente', UTC_TIMESTAMP(6), UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))",
      [concurso, nombre]
    )
    return resultado.insertId
  })
}

async function crearCancion (concurso, titulo) {
  concurso = id(concurso)
  titulo = texto(titulo)
  return transaccion(async (db) => {
    await coordinar(db, 'concursos', concurso)
    await concursoEditable(db, concurso)
    const cancion = await db.query(
      'INSERT INTO pasico.canciones (titulo, fecha_creacion, fecha_actualizacion) VALUES (?, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))',
      [titulo]
    )
    await db.query(
      'INSERT INTO pasico.canciones_concurso (nid_concurso, nid_cancion, fecha_creacion, fecha_actualizacion) VALUES (?, ?, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))',
      [concurso, cancion.insertId]
    )
    return cancion.insertId
  })
}

async function asociarCancion (concurso, cancion, asociar) {
  concurso = id(concurso)
  cancion = id(cancion)
  return transaccion(async (db) => {
    await coordinar(db, 'concursos', concurso)
    await coordinar(db, 'canciones', cancion)
    await concursoEditable(db, concurso)
    const canciones = await db.query('SELECT borrado FROM pasico.canciones WHERE nid_cancion = ?', [cancion])
    if (!canciones.length || canciones[0].borrado) fallo(404, 'Canción no disponible')
    if (asociar) {
      try {
        await db.query(
          'INSERT INTO pasico.canciones_concurso (nid_concurso, nid_cancion, fecha_creacion, fecha_actualizacion) VALUES (?, ?, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))',
          [concurso, cancion]
        )
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') fallo(409, 'La canción ya está asociada')
        throw error
      }
    } else {
      const resultado = await db.query('DELETE FROM pasico.canciones_concurso WHERE nid_concurso = ? AND nid_cancion = ?', [concurso, cancion])
      if (!resultado.affectedRows) fallo(404, 'La canción no está asociada al concurso')
    }
  })
}

async function eliminarCancion (cancion) {
  cancion = id(cancion)
  return transaccion(async (db) => {
    await coordinar(db, 'canciones', cancion)
    const asociaciones = await db.query('SELECT nid_concurso FROM pasico.canciones_concurso WHERE nid_cancion = ? LIMIT 1', [cancion])
    if (asociaciones.length) fallo(409, 'La canción está asociada a un concurso')
    const resultado = await db.query('UPDATE pasico.canciones SET borrado = 1 WHERE nid_cancion = ? AND borrado = 0', [cancion])
    if (!resultado.affectedRows) fallo(404, 'Canción no disponible')
  })
}

async function cambiarEstado (pase, abrir) {
  pase = id(pase)
  return transaccion(async (db) => {
    const filas = await db.query('SELECT nid_concurso FROM pasico.pases WHERE nid_pase = ?', [pase])
    if (!filas.length) fallo(404, 'Pase no encontrado')
    const concurso = filas[0].nid_concurso
    if (abrir) await coordinar(db, 'concursos', concurso)
    await coordinar(db, 'pases', pase)
    const actual = await db.query('SELECT estado FROM pasico.pases WHERE nid_pase = ? FOR UPDATE', [pase])
    if (actual[0].estado !== (abrir ? 'pendiente' : 'abierta')) fallo(409, 'No se puede cambiar el estado del pase')
    if (abrir) {
      const canciones = await db.query(
        'SELECT COUNT(*) AS total FROM pasico.canciones_concurso cc JOIN pasico.canciones c ON c.nid_cancion = cc.nid_cancion WHERE cc.nid_concurso = ? AND c.borrado = 0',
        [concurso]
      )
      if (canciones[0].total < 3) fallo(409, 'Se necesitan al menos tres canciones')
    }
    await db.query('UPDATE pasico.pases SET estado = ?, fecha_cambio_estado = UTC_TIMESTAMP(6) WHERE nid_pase = ?', [abrir ? 'abierta' : 'cerrada', pase])
    if (!abrir) {
      const posteriores = await db.query(
        'SELECT p.nid_papeleta FROM pasico.papeletas p JOIN pasico.pases s ON s.nid_pase = p.nid_pase WHERE s.nid_pase = ? AND p.fecha_creacion > s.fecha_cambio_estado LIMIT 1',
        [pase]
      )
      if (posteriores.length) fallo(409, 'La fecha de cierre es anterior a una papeleta registrada')
    }
  })
}

async function obtenerPapeletaClave (clave) {
  const filas = await consulta(
    'SELECT nid_papeleta, nid_pase, nid_cancion_1, nid_cancion_2, nid_cancion_3 FROM pasico.papeletas WHERE clave_idempotencia = ?',
    [clave]
  )
  return filas[0]
}

function coincidePapeleta (papeleta, voto) {
  return papeleta && papeleta.nid_pase === voto.pase &&
    [papeleta.nid_cancion_1, papeleta.nid_cancion_2, papeleta.nid_cancion_3]
      .every((cancion, indice) => cancion === voto.canciones[indice])
}

async function buscarReintento (voto) {
  const papeleta = await obtenerPapeletaClave(voto.clave)
  if (papeleta && !coincidePapeleta(papeleta, voto)) fallo(409, 'La clave de idempotencia pertenece a otra papeleta')
  return papeleta
}

async function registrarVoto (voto) {
  try {
    return await transaccion(async (db) => {
      await coordinar(db, 'pases', voto.pase)
      const pases = await db.query('SELECT nid_concurso, estado FROM pasico.pases WHERE nid_pase = ? FOR UPDATE', [voto.pase])
      if (pases[0].estado !== 'abierta') fallo(409, 'La votación no está abierta')
      const canciones = await db.query(
        'SELECT c.nid_cancion FROM pasico.canciones c JOIN pasico.canciones_concurso cc ON cc.nid_cancion = c.nid_cancion WHERE cc.nid_concurso = ? AND c.borrado = 0 AND c.nid_cancion IN (?)',
        [pases[0].nid_concurso, voto.canciones]
      )
      if (canciones.length !== 3) fallo(400, 'Hay canciones no disponibles para este concurso')
      const resultado = await db.query(
        'INSERT INTO pasico.papeletas (nid_pase, nid_cancion_1, nid_cancion_2, nid_cancion_3, clave_idempotencia, fecha_creacion, fecha_actualizacion) VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))',
        [voto.pase, ...voto.canciones, voto.clave]
      )
      return { nid_papeleta: resultado.insertId, nid_pase: voto.pase, nid_cancion_1: voto.canciones[0], nid_cancion_2: voto.canciones[1], nid_cancion_3: voto.canciones[2] }
    })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY' || error.status === 409) {
      const papeleta = await buscarReintento(voto)
      if (papeleta) return papeleta
    }
    throw error
  }
}

async function obtenerPapeleta (pase, papeleta) {
  const filas = await consulta(
    'SELECT nid_papeleta, nid_pase, nid_cancion_1, nid_cancion_2, nid_cancion_3 FROM pasico.papeletas WHERE nid_pase = ? AND nid_papeleta = ?',
    [id(pase), id(papeleta)]
  )
  return filas[0]
}

async function obtenerResultados (pase) {
  pase = id(pase)
  const pases = await consulta('SELECT estado, nid_concurso FROM pasico.pases WHERE nid_pase = ?', [pase])
  if (!pases.length) fallo(404, 'Pase no encontrado')
  if (pases[0].estado !== 'cerrada') fallo(409, 'Los resultados solo están disponibles tras el cierre')
  const conteo = await consulta('SELECT COUNT(*) AS total FROM pasico.papeletas WHERE nid_pase = ?', [pase])
  if (!conteo[0].total) return []
  return consulta(
    'SELECT c.nid_cancion, c.titulo, COALESCE(SUM(v.puntos), 0) AS puntos ' +
    'FROM pasico.canciones c JOIN pasico.canciones_concurso cc ON cc.nid_cancion = c.nid_cancion ' +
    'LEFT JOIN (SELECT nid_cancion_1 AS cancion, 12 AS puntos FROM pasico.papeletas WHERE nid_pase = ? ' +
    'UNION ALL SELECT nid_cancion_2, 10 FROM pasico.papeletas WHERE nid_pase = ? ' +
    'UNION ALL SELECT nid_cancion_3, 8 FROM pasico.papeletas WHERE nid_pase = ?) v ON v.cancion = c.nid_cancion ' +
    'WHERE cc.nid_concurso = ? AND c.borrado = 0 GROUP BY c.nid_cancion, c.titulo ORDER BY puntos DESC, c.titulo, c.nid_cancion',
    [pase, pase, pase, pases[0].nid_concurso]
  )
}

module.exports = {
  ErrorConcurso,
  id,
  validarPapeleta,
  coincidePapeleta,
  buscarReintento,
  obtenerConcursos,
  obtenerPases,
  obtenerCanciones,
  crearConcurso,
  crearPase,
  crearCancion,
  asociarCancion,
  eliminarCancion,
  cambiarEstado,
  registrarVoto,
  obtenerPapeleta,
  obtenerResultados
}
