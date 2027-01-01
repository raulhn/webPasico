import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AppComponent } from './app.component';
import { HomeComponent } from './src/home/home.component';
import { FormularioLoginComponent } from './src/login/formulario-login/formulario-login.component';
import { PaginaComponent } from './src/pagina/pagina.component';
import { FormularioPreinscripcionComponent } from './src/formulario-preinscripcion/formulario-preinscripcion.component';
import { ListadoPreinscripcionesComponent } from './src/listado-preinscripciones/listado-preinscripciones.component';
import { ListadoPreinscripcionesCompletoComponent } from './src/listado-preinscripciones-completo/listado-preinscripciones-completo.component';
import { ConcursoCancionComponent } from './src/concurso-cancion/concurso-cancion.component';
import { AdministracionConcursoComponent } from './src/concurso-cancion/administracion-concurso.component';
import { FormularioEliminaUsuario } from './src/formulario-elimina-usuario/formulario-elimina-usuario';
import { PatioButacasComponent } from './src/CAES/patio-butacas/patio-butacas.component';
import { PlateaComponent } from './src/CAES/platea/platea.component';
import { EventosComponent } from './src/eventos/eventos.component';
import { ReservasComponent } from './src/reservas/reservas.component';
import { ConsultaReservaComponent } from './src/consulta-reserva/consulta-reserva.component';
import { CursosComponent } from './src/cursos/cursos.component';
import { FormularioInscripcionCursoComponent } from './src/cursos/formulario-inscripcion-curso.component';
import { ListaOrdenadaComponent } from './src/lista-ordenada/lista-ordenada.component';

const routes: Routes = [
  {
    path: 'login',
    component: FormularioLoginComponent,
  },
  {
    path: '',
    component: HomeComponent,
  },
  {
    path: 'general/:id',
    component: PaginaComponent,
  },
  {
    path: 'preinscripcion',
    component: FormularioPreinscripcionComponent,
  },
  {
    path: 'info_preinscripcion',
    component: ListadoPreinscripcionesComponent,
  },
  {
    path: 'info_preinscripcion_completa',
    component: ListadoPreinscripcionesCompletoComponent,
  },
  {
    path: 'lista_ordenada',
    redirectTo: 'concurso-cancion',
    pathMatch: 'full',
  },
  {
    path: 'ranking',
    component: ListaOrdenadaComponent,
  },
  { path: 'concurso-cancion', component: ConcursoCancionComponent },
  {
    path: 'concurso-cancion/administracion',
    component: AdministracionConcursoComponent,
  },
  {
    path: 'solicitud_elimina_usuario',
    component: FormularioEliminaUsuario,
  },
  { path: 'eventos', component: EventosComponent },
  { path: 'reservas/:idEvento', component: ReservasComponent },
  { path: 'consulta_reserva', component: ConsultaReservaComponent },
  {
    path: 'cursos/inscripcion/:idCurso',
    component: FormularioInscripcionCursoComponent,
  },
  { path: 'cursos', component: CursosComponent },
  { path: 'patio_butacas', component: PatioButacasComponent },
  { path: 'platea', component: PlateaComponent },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
