import { Component, OnInit } from '@angular/core';
import {
  CursoInscripcion,
  CursosInscripcionesService,
} from '../../servicios/cursos-inscripciones.service';

@Component({
  selector: 'app-cursos',
  templateUrl: './cursos.component.html',
  standalone: false,
})
export class CursosComponent implements OnInit {
  cursos: CursoInscripcion[] = [];
  cursoSeleccionado: CursoInscripcion | null = null;
  cargando = true;
  error = false;
  mensajeExito = '';

  constructor(private cursosService: CursosInscripcionesService) {}

  ngOnInit(): void {
    this.cursosService.obtenerCursos().subscribe({
      next: (respuesta) => {
        this.cursos = respuesta.cursos;
        this.cargando = false;
      },
      error: () => {
        this.error = true;
        this.cargando = false;
      },
    });
  }

  seleccionarCurso(curso: CursoInscripcion): void {
    this.cursoSeleccionado = curso;
    this.mensajeExito = '';
  }

  cerrarFormulario(): void {
    this.cursoSeleccionado = null;
  }

  inscripcionRegistrada(): void {
    this.mensajeExito =
      'Tu inscripción se ha registrado correctamente. Recibirás un correo de confirmación.';
    this.cursoSeleccionado = null;
  }
}
