import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CursoInscripcion, CursosInscripcionesService } from '../../servicios/cursos-inscripciones.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-formulario-inscripcion-curso',
  templateUrl: './formulario-inscripcion-curso.component.html',
  standalone: false,
})
export class FormularioInscripcionCursoComponent implements OnInit {
  curso: CursoInscripcion | null = null;
  cargando = true;
  errorCarga = '';
  enviando = false;
  error = '';

  formulario = this.formBuilder.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    primer_apellido: ['', [Validators.required, Validators.maxLength(100)]],
    segundo_apellido: ['', Validators.maxLength(100)],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    telefono: ['', Validators.maxLength(15)],
  });

  constructor(
    private formBuilder: FormBuilder,
    private cursosService: CursosInscripcionesService,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  ngOnInit(): void {
    const idCurso = Number(this.route.snapshot.paramMap.get('idCurso'));
    if (!Number.isInteger(idCurso)) {
      this.errorCarga = 'El curso solicitado no es válido.';
      this.cargando = false;
      return;
    }

    this.cursosService.obtenerCursos().subscribe({
      next: (respuesta) => {
        this.curso =
          respuesta.cursos.find((curso) => curso.nid_curso === idCurso) || null;
        if (!this.curso) {
          this.errorCarga = 'El curso solicitado no está disponible.';
        }
        this.cargando = false;
      },
      error: () => {
        this.errorCarga = 'No se ha podido cargar el curso.';
        this.cargando = false;
      },
    });
  }

  enviar(): void {
    if (this.formulario.invalid || !this.curso) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando = true;
    this.error = '';
    this.cursosService
      .registrarInscripcion({
        nid_curso: this.curso.nid_curso,
        ...this.formulario.getRawValue(),
      } as Record<string, string | number>)
      .subscribe({
        next: () => {
          this.enviando = false;
          Swal.fire({
            icon: 'success',
            title: 'Inscripción registrada',
            text: 'Tu inscripción se ha registrado correctamente. Recibirás un correo de confirmación.',
          }).then(() => this.router.navigate(['/cursos']));
        },
        error: (respuesta) => {
          this.error =
            respuesta.error?.mensaje ||
            'No se ha podido registrar la inscripción.';
          this.enviando = false;
        },
      });
  }

  volverCursos(): void {
    this.router.navigate(['/cursos']);
  }
}
