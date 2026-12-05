import { useState, useEffect } from "react";
import * as ServiceEventos from "../services/ServiceEventosAuditorio";

export const useEventosAuditorio = () => {
  const [eventos, setEventos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refrescar, setRefrescar] = useState(0);

  useEffect(() => {
    setLoading(true);
    ServiceEventos.obtenerTodosEventos()
      .then((data) => {
        if (data.error) throw new Error(data.mensaje);
        setEventos(data.eventos);
        setError(null);
      })
      .catch((e) => setError(e.message || "Error al cargar los eventos"))
      .finally(() => setLoading(false));
  }, [refrescar]);

  async function registrarEvento(nombre, fecha) {
    const data = await ServiceEventos.registrarEvento(nombre, fecha);
    if (data.error) throw new Error(data.mensaje);
    setRefrescar((n) => n + 1);
    return data.id_evento;
  }

  return { eventos, loading, error, registrarEvento };
};
