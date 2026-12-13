import { useContext, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Cabecera from "../../Cabecera/Cabecera";
import {
  Boton,
  ModalAviso,
  EntradaTexto,
} from "../../ComponentesUI/ComponentesUI";
import { UsuarioContext } from "../../../contexto/UsuarioContext";
import { URL_SUBPATH } from "../../../config/Constantes";
import * as ServiceEventos from "../../../services/ServiceEventosAuditorio";
import * as ServiceReservas from "../../../services/ServiceReservasAuditorio";
import PatioButacas from "../Butacas/PatioButacas";
import Platea from "../Butacas/Platea";

const MAX_ASIENTOS = 10;

function formatearFecha(fecha) {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(
    fecha,
  );
  return coincidencia
    ? `${coincidencia[3]}/${coincidencia[2]}/${coincidencia[1]} ${coincidencia[4]}:${coincidencia[5]}`
    : fecha;
}

export default function RegistrarReserva() {
  const { idEvento } = useParams();
  const navigate = useNavigate();
  const { comprobarRoles } = useContext(UsuarioContext);
  const [evento, setEvento] = useState(null);
  const [seleccionados, setSeleccionados] = useState([]);
  const [seccion, setSeccion] = useState(null);
  const [datos, setDatos] = useState({
    nombre: "",
    primer_apellido: "",
    segundo_apellido: "",
    telefono: "",
  });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    ServiceEventos.obtenerEvento(idEvento)
      .then((data) => {
        if (data.error) throw new Error(data.mensaje);
        setEvento(data.evento);
      })
      .catch((e) => setError(e.message || "No se ha podido cargar el evento"));
  }, [idEvento]);

  const ocupados = useMemo(
    () =>
      new Set(
        (evento?.asientos_reservados || []).map(
          (a) => `${a.tipo}-${a.num_asiento}`,
        ),
      ),
    [evento],
  );
  const seleccionSet = useMemo(
    () => new Set(seleccionados.map((a) => `${a.tipo}-${a.num_asiento}`)),
    [seleccionados],
  );

  function alternar(asiento) {
    const clave = `${asiento.tipo}-${asiento.num_asiento}`;
    if (ocupados.has(clave)) return;
    setSeleccionados((actuales) =>
      actuales.some((a) => `${a.tipo}-${a.num_asiento}` === clave)
        ? actuales.filter((a) => `${a.tipo}-${a.num_asiento}` !== clave)
        : actuales.length < MAX_ASIENTOS
          ? [...actuales, asiento]
          : actuales,
    );
  }

  async function registrar(e) {
    e.preventDefault();
    if (seleccionados.length === 0) {
      setError("Debe seleccionar al menos un asiento");
      return;
    }
    setEnviando(true);
    try {
      const data = await ServiceReservas.registrarReservaPresencial({
        ...datos,
        id_evento: evento.id_evento,
        asientos: seleccionados,
      });
      if (data.error) throw new Error(data.mensaje);
      navigate(`${URL_SUBPATH}/reservas_auditorio/${evento.id_evento}`);
    } catch (e) {
      setError(e.message || "No se ha podido registrar la reserva");
      setEnviando(false);
    }
  }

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
      <div style={{ padding: 80 }}>
        <Boton texto="Volver a reservas" onClick={() => navigate(-1)} />
        {error && (
          <ModalAviso
            visible
            setVisible={() => setError(null)}
            mensaje={error}
            textBoton="Aceptar"
          />
        )}
        {!evento ? (
          <p>Cargando...</p>
        ) : (
          <>
            <h1>Reserva presencial</h1>
            <p>
              <strong>{evento.nombre}</strong> - {formatearFecha(evento.fecha)}
            </p>
            {!seccion ? (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Boton
                  texto="Platea - impares"
                  onClick={() => setSeccion(["PLATEA", "IMPARES"])}
                />
                <Boton
                  texto="Platea - pares"
                  onClick={() => setSeccion(["PLATEA", "PARES"])}
                />
                <Boton
                  texto="Patio - impares"
                  onClick={() => setSeccion(["PATIO", "IMPARES"])}
                />
                <Boton
                  texto="Patio - pares"
                  onClick={() => setSeccion(["PATIO", "PARES"])}
                />
              </div>
            ) : (
              <>
                <Boton
                  texto="Volver al esquema"
                  onClick={() => setSeccion(null)}
                />
                <div style={{ margin: "20px 0", overflowX: "auto" }}>
                  {seccion[0] === "PLATEA" ? (
                    <Platea
                      filtro={seccion[1]}
                      ocupados={ocupados}
                      seleccionados={seleccionSet}
                      onToggle={alternar}
                    />
                  ) : (
                    <PatioButacas
                      filtro={seccion[1]}
                      ocupados={ocupados}
                      seleccionados={seleccionSet}
                      onToggle={alternar}
                    />
                  )}
                </div>
              </>
            )}
            <p>
              Asientos seleccionados ({seleccionados.length}/{MAX_ASIENTOS})
            </p>
            <ul>
              {seleccionados.map((a) => (
                <li key={`${a.tipo}-${a.num_asiento}`}>
                  {a.tipo} - Fila {Math.floor(a.num_asiento / 100)} - Asiento{" "}
                  {a.num_asiento % 100}
                </li>
              ))}
            </ul>
            <form
              onSubmit={registrar}
              style={{ display: "grid", gap: 8, maxWidth: 450 }}
            >
              {[
                ["nombre", "Nombre"],
                ["primer_apellido", "Primer apellido"],
                ["segundo_apellido", "Segundo apellido"],
                ["telefono", "Teléfono"],
              ].map(([campo, etiqueta]) => (
                <label key={campo}>
                  {etiqueta}
                  {campo !== "segundo_apellido" && campo !== "telefono" && " *"}

                  <EntradaTexto
                    valorDefecto={datos[campo]}
                    setTexto={(valor) => setDatos({ ...datos, [campo]: valor })}
                    width="100%"
                    maxLength={campo === "telefono" ? 15 : 30}
                    required={
                      campo !== "segundo_apellido" && campo !== "telefono"
                    }
                  />
                </label>
              ))}
              <Boton
                type="submit"
                texto={enviando ? "Registrando..." : "Registrar reserva"}
              />
            </form>
          </>
        )}
      </div>
    </>
  );
}
