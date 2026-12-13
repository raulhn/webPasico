import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter, Routes, Route } from "react-router";
import Login from "./componentes/Login/Login.jsx";
import { UsuarioProvider } from "./contexto/usuario.jsx";
import Evaluaciones from "./componentes/Escuela/Evaluaciones/Evaluaciones.jsx";
import Evaluacion from "./componentes/Escuela/Evaluacion/Evaluacion.jsx";
import VisualizarEvaluaciones from "./componentes/Escuela/VisualizarEvaluaciones/VisualizarEvaluaciones.jsx";
import CambiarPassword from "./componentes/CambiarPassword/CambiarPassword.jsx";
import Partituras from "./componentes/Banda/Partituras/Partituras.jsx";
import FichaPartitura from "./componentes/Banda/FichaPartitura/FichaPartitura.jsx";
import ListaPersonas from "./componentes/Personas/ListaPersonas/ListaPersonas.jsx";
import FichaPersona from "./componentes/Personas/FichaPersona/FichaPersona.jsx";
import SelectorEvaluacionesProfesor from "./componentes/Escuela/SelectorEvaluacionesProfesor/SelectorEvaluacionesProfesor.jsx";
import EvaluacionesProfesor from "./componentes/Escuela/EvaluacionesProfesor/EvaluacionesProfesor.jsx";
import Registro from "./componentes/Usuarios/Registro/Registro.jsx";
import RecuperarPassword from "./componentes/Usuarios/RecuperaPassword/RecuperaPassword.jsx";
import Grupos from "./componentes/Escuela/Grupos/Grupos.jsx";
import DetalleGrupo from "./componentes/Escuela/Grupos/DetalleGrupo.jsx";
import Asistencias from "./componentes/Escuela/Asistencias/Asistencias.jsx";
import AsistenciaAsignatura from "./componentes/Escuela/AsistenciasAsignatura/AsistenciaAsignatura.jsx";
import ConfiguracionImpresion from "./componentes/Banda/ConfiguracionImpresion/ConfiguracionImpresion.jsx";
import Eventos from "./componentes/Auditorio/Eventos/Eventos.jsx";
import RegistrarEvento from "./componentes/Auditorio/RegistrarEvento/RegistrarEvento.jsx";
import ReservasAuditorio from "./componentes/Auditorio/Reservas/Reservas.jsx";
import RegistrarReserva from "./componentes/Auditorio/RegistrarReserva/RegistrarReserva.jsx";

import { URL_SUBPATH } from "./config/Constantes";
import Agenda from "./componentes/ComponenteCalendario/Agenda/Agenda.jsx";
import CursosInscripciones from "./componentes/CursosInscripciones/CursosInscripciones.jsx";

createRoot(document.getElementById("root")).render(
  <UsuarioProvider>
    <BrowserRouter>
      <Routes>
        <Route path={URL_SUBPATH + "/"} element={<App />} />
        <Route path={URL_SUBPATH + "/login"} element={<Login />} />
        <Route
          path={URL_SUBPATH + "/evaluaciones"}
          element={<Evaluaciones />}
        />
        <Route
          path={
            URL_SUBPATH + "/evaluacion/:nidCurso/:nidAsignatura/:nidTrimestre"
          }
          element={<Evaluacion />}
        />
        <Route
          path={
            URL_SUBPATH + "/visualizar_evaluaciones/:nidMatricula/:nidTrimestre"
          }
          element={<VisualizarEvaluaciones />}
        />
        <Route
          path={URL_SUBPATH + "/ficha_persona/:nidPersona"}
          element={<FichaPersona />}
        />
        <Route
          path={URL_SUBPATH + "/cambiar_password"}
          element={<CambiarPassword />}
        />
        <Route path={URL_SUBPATH + "/partituras"} element={<Partituras />} />
        <Route
          path={URL_SUBPATH + "/partitura/:nidPartitura"}
          element={<FichaPartitura />}
        ></Route>
        <Route
          path={URL_SUBPATH + "/nueva_partitura"}
          element={<FichaPartitura />}
        ></Route>
        <Route
          path={URL_SUBPATH + "/lista_personas"}
          element={<ListaPersonas />}
        ></Route>
        <Route
          path={URL_SUBPATH + "/selector_evaluacion_profesor"}
          element={<SelectorEvaluacionesProfesor />}
        />
        <Route
          path={
            URL_SUBPATH +
            "/evaluaciones_profesor/:nidCurso/:nidAsignatura/:nidProfesor/:nidTrimestre"
          }
          element={<EvaluacionesProfesor />}
        />
        <Route path={URL_SUBPATH + "/registro"} element={<Registro />} />
        <Route
          path={URL_SUBPATH + "/recuperarPassword"}
          element={<RecuperarPassword />}
        />
        <Route path={URL_SUBPATH + "/agenda"} element={<Agenda />} />
        <Route path={URL_SUBPATH + "/grupos"} element={<Grupos />} />
        <Route path={URL_SUBPATH + "/asistencias"} element={<Asistencias />} />
        <Route
          path={URL_SUBPATH + "/configuracion_impresion"}
          element={<ConfiguracionImpresion />}
        />
        <Route
          path={URL_SUBPATH + "/grupo/:nidGrupo"}
          element={<DetalleGrupo />}
        />

        <Route
          path={URL_SUBPATH + "/eventos_auditorio"}
          element={<Eventos />}
        />
        <Route
          path={URL_SUBPATH + "/registrar_evento"}
          element={<RegistrarEvento />}
        />
        <Route
          path={URL_SUBPATH + "/reservas_auditorio/:idEvento"}
          element={<ReservasAuditorio />}
        />
        <Route
          path={URL_SUBPATH + "/registrar_reserva_presencial/:idEvento"}
          element={<RegistrarReserva />}
        />
        <Route
          path={URL_SUBPATH + "/asistenciasAsignatura"}
          element={<AsistenciaAsignatura />}
        />
        <Route
          path={URL_SUBPATH + "/cursos_inscripciones"}
          element={<CursosInscripciones />}
        />
      </Routes>
    </BrowserRouter>
  </UsuarioProvider>,
);
