import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import Cabecera from "../../Cabecera/Cabecera";
import {
  Boton,
  EntradaTexto,
  ModalAviso,
} from "../../ComponentesUI/ComponentesUI";
import { UsuarioContext } from "../../../contexto/UsuarioContext";
import { useEventosAuditorio } from "../../../hooks/useEventosAuditorio";
import { URL_SUBPATH } from "../../../config/Constantes";

export default function RegistrarEvento() {
  const { comprobarRoles } = useContext(UsuarioContext);
  const { registrarEvento } = useEventosAuditorio();
  const [nombre, setNombre] = useState("");
  const [fecha, setFecha] = useState("");
  const [mensajeError, setMensajeError] = useState(null);
  const navigate = useNavigate();

  if (!comprobarRoles(["ADMINISTRADOR"])) {
    return (
      <>
        <Cabecera />
        <p>No tienes permisos para acceder a esta sección.</p>
      </>
    );
  }

  async function guardar() {
    if (!nombre.trim() || !fecha) {
      setMensajeError("Indica el nombre y la fecha del evento.");
      return;
    }
    try {
      await registrarEvento(nombre.trim(), fecha.replace("T", " ") + ":00");
      navigate(URL_SUBPATH + "/eventos_auditorio");
    } catch (error) {
      setMensajeError(error.message || "No se ha podido registrar el evento.");
    }
  }

  return (
    <>
      <Cabecera />
      <div
        style={{ padding: "30px", display: "grid", gap: "10px", maxWidth: 400 }}
      >
        <h1>Registrar evento</h1>
        <EntradaTexto
          valorDefecto={nombre}
          setTexto={setNombre}
          width="100%"
          placeholder="Nombre del evento"
        />
        <input
          type="datetime-local"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
        />
        <Boton texto="Guardar" onClick={guardar} />
      </div>
      <ModalAviso
        visible={mensajeError !== null}
        setVisible={() => setMensajeError(null)}
        mensaje={mensajeError}
        textBoton="Aceptar"
      />
    </>
  );
}
