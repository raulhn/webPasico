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
  cargando = true;
  error = false;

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
}
