import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { CursoInscripcion, CursosInscripcionesService } from '../../servicios/cursos-inscripciones.service';

@Component({
  selector: 'app-formulario-inscripcion-curso',
  templateUrl: './formulario-inscripcion-curso.component.html',
  standalone: false,
})
export class FormularioInscripcionCursoComponent {
  @Input({ required: true }) curso!: CursoInscripcion;
  @Output() cancelar = new EventEmitter<void>();
  @Output() registrada = new EventEmitter<void>();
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
  ) {}

  enviar(): void {
    if (this.formulario.invalid) {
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
        next: () => this.registrada.emit(),
        error: (respuesta) => {
          this.error =
            respuesta.error?.mensaje ||
            'No se ha podido registrar la inscripción.';
          this.enviando = false;
        },
      });
  }
}
