import { useContext, useState } from "react";
import Cabecera from "../Cabecera/Cabecera";
import { Boton, DataTable, EntradaTexto, EntradaTextoArea, ModalAviso, Selector } from "../ComponentesUI/ComponentesUI";
import { UsuarioContext } from "../../contexto/UsuarioContext";
import { useCursosInscripciones } from "../../hooks/useCursosInscripciones";

export default function CursosInscripciones() {
  const { comprobarRoles } = useContext(UsuarioContext);
  const { cursos, inscripciones, loading, error, crearCurso } = useCursosInscripciones();
  const [nombre, setNombre] = useState("");
  const [tipo, setTipo] = useState("CURSO");
  const [descripcion, setDescripcion] = useState("");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [mensaje, setMensaje] = useState(null);

  if (!comprobarRoles(["ADMINISTRADOR"])) {
    return <><Cabecera /><p>No tienes permisos para acceder a esta sección.</p></>;
  }

  async function guardarCurso() {
    if (!nombre.trim() || !descripcion.trim()) {
      setMensaje("El nombre y la descripción son obligatorios.");
      return;
    }
    try {
      await crearCurso({
        nombre: nombre.trim(),
        tipo,
        descripcion: descripcion.trim(),
        fecha_inicio: fechaInicio || null,
        fecha_fin_inscripcion: fechaFin || null,
      });
      setNombre("");
      setDescripcion("");
      setFechaInicio("");
      setFechaFin("");
      setMensaje("Curso registrado correctamente.");
    } catch (e) {
      setMensaje(e.message || "No se ha podido registrar el curso.");
    }
  }

  return (
    <>
      <Cabecera />
      <div style={{ padding: "30px", display: "grid", gap: "20px" }}>
        <h1>Cursos y masterclass</h1>
        <section style={{ display: "grid", gap: "10px", maxWidth: 500 }}>
          <h2>Registrar oferta</h2>
          <EntradaTexto valorDefecto={nombre} setTexto={setNombre} width="100%" placeholder="Nombre" />
          <Selector
            valor={tipo}
            setValor={setTipo}
            width="100%"
            opciones={[
              { valor: "CURSO", etiqueta: "Curso" },
              { valor: "MASTERCLASS", etiqueta: "Masterclass" },
            ]}
          />
          <EntradaTextoArea valorDefecto={descripcion} setTexto={setDescripcion} width="100%" />
          <label>Fecha de inicio <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} /></label>
          <label>Fecha límite de inscripción <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} /></label>
          <Boton texto="Registrar" onClick={guardarCurso} />
        </section>
        {loading && <p>Cargando...</p>}
        {error && <p>Error: {error}</p>}
        {!loading && !error && (
          <section>
            <h2>Ofertas registradas</h2>
            <DataTable
              cabeceras={["Nombre", "Tipo", "Inicio", "Fin inscripción"]}
              datos={cursos.map((curso) => [
                curso.nid_curso,
                curso.nombre,
                curso.tipo,
                curso.fecha_inicio || "Sin fecha",
                curso.fecha_fin_inscripcion || "Sin límite",
              ])}
            />
          </section>
        )}
        {!loading && !error && (
          <section>
            <h2>Inscripciones</h2>
            <DataTable
              cabeceras={["Curso", "Participante", "Correo", "Teléfono", "Fecha"]}
              datos={inscripciones.map((inscripcion) => [
                inscripcion.nid_inscripcion,
                inscripcion.nombre_curso,
                `${inscripcion.nombre} ${inscripcion.primer_apellido}`,
                inscripcion.correo,
                inscripcion.telefono || "Sin teléfono",
                inscripcion.fecha_creacion,
              ])}
            />
          </section>
        )}
      </div>
      <ModalAviso visible={mensaje !== null} setVisible={() => setMensaje(null)} mensaje={mensaje} textBoton="Aceptar" />
    </>
  );
}
