import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import Cabecera from "../../Cabecera/Cabecera";
import { Boton, DataTable } from "../../ComponentesUI/ComponentesUI";
import { UsuarioContext } from "../../../contexto/UsuarioContext";
import { useEventosAuditorio } from "../../../hooks/useEventosAuditorio";
import { URL_SUBPATH } from "../../../config/Constantes";

function formatearFechaEspana(fecha) {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(
    fecha,
  );
  if (!coincidencia) return fecha;
  const [, anio, mes, dia, horas, minutos] = coincidencia;
  return `${dia}/${mes}/${anio} ${horas}:${minutos}`;
}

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
      <div style={{ padding: "30px", gap: "10px" }}>
        <h1>Eventos del auditorio</h1>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-start",
            alignItems: "flex-start",
            flexDirection: "column",
            gap: "20px",
          }}
        >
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
                formatearFechaEspana(e.fecha),
                e.asientos_reservados,
              ])}
              accion={(idEvento) =>
                navigate(`${URL_SUBPATH}/reservas_auditorio/${idEvento}`)
              }
            />
          )}
        </div>
      </div>
    </>
  );
}
