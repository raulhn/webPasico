import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import Cabecera from "../../Cabecera/Cabecera";
import { Boton, DataTable } from "../../ComponentesUI/ComponentesUI";
import { UsuarioContext } from "../../../contexto/UsuarioContext";
import { useEventosAuditorio } from "../../../hooks/useEventosAuditorio";
import { URL_SUBPATH } from "../../../config/Constantes";

export default function Eventos() {
  const { comprobarRoles } = useContext(UsuarioContext);
  const { eventos, loading, error } = useEventosAuditorio();
  const navigate = useNavigate();

  if (!comprobarRoles(["ADMINISTRADOR"])) {
    return (
      <>
        <Cabecera />
        <p>No tienes permisos para acceder a esta sección.</p>
      </>
    );
  }

  return (
    <>
      <Cabecera />
      <div style={{ padding: "20px" }}>
        <h1>Eventos del auditorio</h1>
        <Boton
          texto="Registrar evento"
          onClick={() => navigate(URL_SUBPATH + "/registrar_evento")}
        />
        {loading && <p>Cargando...</p>}
        {error && <p>Error: {error}</p>}
        {!loading && !error && (
          <DataTable
            cabeceras={["Evento", "Fecha", "Asientos reservados"]}
            datos={eventos.map((e) => [
              e.id_evento,
              e.nombre,
              new Date(e.fecha).toLocaleString("es-ES"),
              e.asientos_reservados,
            ])}
            accion={(idEvento) =>
              navigate(`${URL_SUBPATH}/reservas_auditorio/${idEvento}`)
            }
          />
        )}
      </div>
    </>
  );
}
