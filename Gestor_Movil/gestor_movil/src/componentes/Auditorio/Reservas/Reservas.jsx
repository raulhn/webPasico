import { useContext, useState } from "react";
import { useParams } from "react-router-dom";
import Cabecera from "../../Cabecera/Cabecera";
import {
  Boton,
  ModalAviso,
  ModalConfirmacion,
} from "../../ComponentesUI/ComponentesUI";
import { UsuarioContext } from "../../../contexto/UsuarioContext";
import { useReservasAuditorio } from "../../../hooks/useReservasAuditorio";

export default function Reservas() {
  const { idEvento } = useParams();
  const { comprobarRoles } = useContext(UsuarioContext);
  const { reservas, loading, error, confirmar, cancelar } =
    useReservasAuditorio(idEvento);
  const [pendiente, setPendiente] = useState(null);
  const [mensajeError, setMensajeError] = useState(null);

  if (!comprobarRoles(["ADMINISTRADOR"])) {
    return (
      <>
        <Cabecera />
        <p>No tienes permisos para acceder a esta sección.</p>
      </>
    );
  }

  async function ejecutar() {
    try {
      if (pendiente.accion === "confirmar") await confirmar(pendiente.id);
      else await cancelar(pendiente.id);
    } catch (e) {
      setMensajeError(e.message || "No se ha podido actualizar la reserva.");
    }
  }

  return (
    <>
      <Cabecera />
      <div style={{ padding: "20px" }}>
        <h1>Reservas del evento</h1>
        {loading && <p>Cargando...</p>}
        {error && <p>Error: {error}</p>}
        {!loading && !error && reservas.length === 0 && <p>No hay reservas.</p>}
        {reservas.map((r) => (
          <div key={r.id_reserva} className="card" style={{ marginBottom: 10, padding: 10 }}>
            <p>
              <strong>
                #{r.id_reserva} {r.nombre} {r.primer_apellido} {r.segundo_apellido}
              </strong>{" "}
              - {r.estado}
            </p>
            <p>{r.email} {r.telefono}</p>
            <p>
              Asientos:{" "}
              {r.asientos.map((a) => `${a.tipo} ${a.num_asiento}`).join(", ")}
            </p>
            {r.estado === "PENDIENTE" && (
              <Boton
                texto="Confirmar"
                onClick={() => setPendiente({ accion: "confirmar", id: r.id_reserva })}
              />
            )}
            {r.estado !== "CANCELADA" && (
              <Boton
                texto="Cancelar"
                onClick={() => setPendiente({ accion: "cancelar", id: r.id_reserva })}
              />
            )}
          </div>
        ))}
      </div>
      <ModalConfirmacion
        visible={pendiente !== null}
        setVisible={(v) => !v && setPendiente(null)}
        mensaje={`¿Seguro que quieres ${pendiente?.accion} la reserva?`}
        textBoton="Sí"
        textBotonCancelar="No"
        accion={ejecutar}
        accionCancelar={() => setPendiente(null)}
      />
      <ModalAviso
        visible={mensajeError !== null}
        setVisible={() => setMensajeError(null)}
        mensaje={mensajeError}
        textBoton="Aceptar"
      />
    </>
  );
}
