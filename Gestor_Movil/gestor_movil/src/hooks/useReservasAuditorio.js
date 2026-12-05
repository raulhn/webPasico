import { useState, useEffect } from "react";
import * as ServiceReservas from "../services/ServiceReservasAuditorio";

export const useReservasAuditorio = (idEvento) => {
  const [reservas, setReservas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refrescar, setRefrescar] = useState(0);

  useEffect(() => {
    setLoading(true);
    ServiceReservas.obtenerReservas(idEvento)
      .then((data) => {
        if (data.error) throw new Error(data.mensaje);
        setReservas(data.reservas);
        setError(null);
      })
      .catch((e) => setError(e.message || "Error al cargar las reservas"))
      .finally(() => setLoading(false));
  }, [idEvento, refrescar]);

  async function cambiarEstado(accion, idReserva) {
    const data = await accion(idReserva);
    if (data.error) throw new Error(data.mensaje);
    setRefrescar((n) => n + 1);
  }

  return {
    reservas,
    loading,
    error,
    confirmar: (id) => cambiarEstado(ServiceReservas.confirmarReserva, id),
    cancelar: (id) => cambiarEstado(ServiceReservas.cancelarReserva, id),
  };
};
