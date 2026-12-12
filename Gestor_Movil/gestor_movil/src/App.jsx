import "./App.css";
import { useNavigate } from "react-router";
import { MdChromeReaderMode } from "react-icons/md";
import { MdFactCheck } from "react-icons/md";
import { MdGroups } from "react-icons/md";
import { MdEventSeat } from "react-icons/md";
import { MdEventNote } from "react-icons/md";
import { MdSchool } from "react-icons/md";
import { EnlaceDiv } from "./componentes/ComponentesUI/ComponentesUI";
import * as Constantes from "./config/Constantes";
import Cabecera from "./componentes/Cabecera/Cabecera";
import { useContext } from "react";
import { UsuarioContext } from "./contexto/UsuarioContext";

function App() {
  const navigate = useNavigate();
  const { comprobarRoles } = useContext(UsuarioContext);

  return (
    <>
      <Cabecera />
      <div style={{ padding: "60px", display: "flex", gap: "30px" }}>
        <EnlaceDiv
          onClick={() => navigate(Constantes.URL_SUBPATH + `/evaluaciones`)}
          contenido={() => (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexDirection: "column",
                width: "80px",
              }}
            >
              <MdChromeReaderMode size={40} />
              <span>Evaluaciones</span>
            </div>
          )}
        />
        <EnlaceDiv
          onClick={() => navigate(Constantes.URL_SUBPATH + `/asistencias`)}
          contenido={() => (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexDirection: "column",
                width: "80px",
              }}
            >
              <MdFactCheck size={40} />
              <span>Asistencias</span>
            </div>
          )}
        />
        <EnlaceDiv
          onClick={() =>
            navigate(Constantes.URL_SUBPATH + `/asistenciasAsignatura`)
          }
          contenido={() => (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexDirection: "column",
                width: "80px",
              }}
            >
              <MdEventNote size={40} />
              <span>Consulta asistencias</span>
            </div>
          )}
        />

        <EnlaceDiv
          onClick={() => navigate(Constantes.URL_SUBPATH + `/grupos`)}
          contenido={() => (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexDirection: "column",
                width: "80px",
              }}
            >
              <MdGroups size={40} />
              <span>Grupos</span>
            </div>
          )}
        />
        {comprobarRoles(["ADMINISTRADOR"]) && (
          <>
            <EnlaceDiv
              onClick={() =>
                navigate(Constantes.URL_SUBPATH + `/eventos_auditorio`)
              }
              contenido={() => (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    flexDirection: "column",
                    width: "80px",
                  }}
                >
                  <MdEventSeat size={40} />
                  <span>Auditorio</span>
                </div>
              )}
            />
            <EnlaceDiv
              onClick={() =>
                navigate(Constantes.URL_SUBPATH + `/cursos_inscripciones`)
              }
              contenido={() => (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    flexDirection: "column",
                    width: "80px",
                  }}
                >
                  <MdSchool size={40} />
                  <span>Cursos</span>
                </div>
              )}
            />
          </>
        )}
      </div>
    </>
  );
}

export default App;
