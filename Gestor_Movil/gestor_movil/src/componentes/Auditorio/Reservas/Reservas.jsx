import { useContext, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { URL_SUBPATH } from "../../../config/Constantes";
import * as ServiceReservas from "../../../services/ServiceReservasAuditorio";
import Cabecera from "../../Cabecera/Cabecera";
import {
  Boton,
  EntradaTexto,
  ModalAviso,
  ModalConfirmacion,
  Selector,
} from "../../ComponentesUI/ComponentesUI";
import { UsuarioContext } from "../../../contexto/UsuarioContext";
import { useReservasAuditorio } from "../../../hooks/useReservasAuditorio";

function removeAccents(text) {
  return text
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize();
}

export default function Reservas() {
  const { idEvento } = useParams();
  const navigate = useNavigate();
  const { comprobarRoles } = useContext(UsuarioContext);
  const { reservas, loading, error, confirmar, cancelar } =
    useReservasAuditorio(idEvento);
  const [pendiente, setPendiente] = useState(null);
  const [mensajeError, setMensajeError] = useState(null);
  const [filtroNombre, setFiltroNombre] = useState("");
  const [filtroEmail, setFiltroEmail] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [mensajeDescarga, setMensajeDescarga] = useState(null);

  const reservasFiltradas = useMemo(() => {
    const nombre = filtroNombre.trim().toLocaleLowerCase();
    const email = filtroEmail.trim().toLocaleLowerCase();

    return reservas.filter((reserva) => {
      let nombreReserva = [
        reserva.nombre,
        reserva.primer_apellido,
        reserva.segundo_apellido,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase();

      nombreReserva = removeAccents(nombreReserva);
      let emailReserva = removeAccents(reserva.email);

      return (
        nombreReserva.includes(removeAccents(nombre)) &&
        emailReserva.toLocaleLowerCase().includes(removeAccents(email)) &&
        (!filtroEstado || reserva.estado === filtroEstado)
      );
    });
  }, [filtroEmail, filtroEstado, filtroNombre, reservas]);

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

  async function descargarEntrada(idReserva) {
    try {
      const blob = await ServiceReservas.descargarEntrada(idReserva);
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `entrada_${idReserva}.pdf`;
      enlace.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setMensajeDescarga(e.message || "No se ha podido descargar la entrada");
    }
  }

  return (
    <>
      <Cabecera />
      <div style={{ padding: "80px" }}>
        <h1>Reservas del evento</h1>
        <Boton
          texto="Registrar reserva presencial"
          onClick={() =>
            navigate(`${URL_SUBPATH}/registrar_reserva_presencial/${idEvento}`)
          }
        />
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            alignItems: "center",
            marginBottom: "20px",
          }}
        >
          <EntradaTexto
            setTexto={setFiltroNombre}
            width="220px"
            placeholder="Nombre de la persona"
          />
          <EntradaTexto
            setTexto={setFiltroEmail}
            width="220px"
            placeholder="Correo electrónico"
          />
          <Selector
            valor={filtroEstado}
            setValor={setFiltroEstado}
            width="170px"
            height="30px"
            opciones={[
              { valor: "", etiqueta: "Todos los estados" },
              { valor: "CONFIRMADA", etiqueta: "Confirmadas" },
              { valor: "PENDIENTE", etiqueta: "Pendientes" },
              { valor: "CANCELADA", etiqueta: "Canceladas" },
            ]}
          />
        </div>
        {loading && <p>Cargando...</p>}
        {error && <p>Error: {error}</p>}
        {!loading && !error && reservas.length === 0 && <p>No hay reservas.</p>}
        {!loading &&
          !error &&
          reservas.length > 0 &&
          reservasFiltradas.length === 0 && (
            <p>No hay reservas que coincidan con los filtros.</p>
          )}
        {reservasFiltradas.map((r) => (
          <div
            key={r.id_reserva}
            className="card"
            style={{ marginBottom: 10, padding: 10 }}
          >
            <p>
              <strong>
                #{r.id_reserva} {r.nombre} {r.primer_apellido}{" "}
                {r.segundo_apellido}
              </strong>{" "}
              - {r.estado}
            </p>
            <p>
              {r.tipo === "PRESENCIAL" ? "Reserva presencial" : r.email}{" "}
              {r.telefono}
            </p>
            <div>
              Asientos:
              <ul style={{ marginTop: 5, marginBottom: 10 }}>
                {r.asientos.map((a) => {
                  const fila = Math.floor(a.num_asiento / 100);
                  const asiento = a.num_asiento % 100;
                  return (
                    <li key={`${a.tipo}-${a.num_asiento}`}>
                      {a.tipo} - Fila {fila} - Asiento {asiento}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {r.estado === "CONFIRMADA" && (
                <Boton
                  texto="Descargar entrada"
                  onClick={() => descargarEntrada(r.id_reserva)}
                />
              )}
              {r.estado === "PENDIENTE" && (
                <Boton
                  texto="Confirmar"
                  onClick={() =>
                    setPendiente({ accion: "confirmar", id: r.id_reserva })
                  }
                />
              )}
              {r.estado !== "CANCELADA" && (
                <Boton
                  texto="Cancelar"
                  onClick={() =>
                    setPendiente({ accion: "cancelar", id: r.id_reserva })
                  }
                />
              )}
            </div>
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
        visible={mensajeError !== null || mensajeDescarga !== null}
        setVisible={() => {
          setMensajeError(null);
          setMensajeDescarga(null);
        }}
        mensaje={mensajeError || mensajeDescarga}
        textBoton="Aceptar"
      />
    </>
  );
}
