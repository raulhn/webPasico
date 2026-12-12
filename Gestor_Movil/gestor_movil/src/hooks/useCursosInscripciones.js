import { useEffect, useState } from "react";
import * as Service from "../services/ServiceCursosInscripciones";

export function useCursosInscripciones() {
  const [cursos, setCursos] = useState([]);
  const [inscripciones, setInscripciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recargar, setRecargar] = useState(0);

  useEffect(() => {
    let activo = true;
    setLoading(true);
    Promise.all([Service.obtenerCursos(), Service.obtenerInscripciones()])
      .then(([cursosRespuesta, inscripcionesRespuesta]) => {
        if (cursosRespuesta.error) throw new Error(cursosRespuesta.mensaje);
        if (inscripcionesRespuesta.error) {
          throw new Error(inscripcionesRespuesta.mensaje);
        }
        if (activo) {
          setCursos(cursosRespuesta.cursos || []);
          setInscripciones(inscripcionesRespuesta.inscripciones || []);
          setError(null);
        }
      })
      .catch((e) => {
        if (activo) setError(e.message || "No se han podido cargar los datos.");
      })
      .finally(() => {
        if (activo) setLoading(false);
      });
    return () => {
      activo = false;
    };
  }, [recargar]);

  async function crearCurso(curso) {
    const respuesta = await Service.registrarCurso(curso);
    if (respuesta.error) throw new Error(respuesta.mensaje);
    setRecargar((valor) => valor + 1);
  }

  return { cursos, inscripciones, loading, error, crearCurso };
}
