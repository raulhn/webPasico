import { Component, OnInit } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import Swal from 'sweetalert2';
import { UsuariosService } from '../../servicios/usuarios.service';
import { Cancion, Concurso, ConcursoCancionService, Pase } from '../../servicios/concurso-cancion.service';

@Component({
  selector: 'app-administracion-concurso',
  templateUrl: './administracion-concurso.component.html',
  standalone: false
})
export class AdministracionConcursoComponent implements OnInit {
  autorizado = false;
  comprobando = true;
  ocupado = false;
  cargandoDatos = false;
  concursos: Concurso[] = [];
  canciones: Cancion[] = [];
  catalogo: Cancion[] = [];
  pases: Pase[] = [];
  concurso: number | null = null;
  cancion: number | null = null;
  nombreConcurso = '';
  nombrePase = '';
  tituloCancion = '';
  error = '';
  private version = 0;

  constructor(private readonly servicio: ConcursoCancionService, private readonly usuarios: UsuariosService) {}

  get editable(): boolean {
    return !this.cargandoDatos && this.pases.every((pase) => pase.estado === 'pendiente');
  }

  get disponibles(): Cancion[] {
    const asociadas = new Set(this.canciones.map((cancion) => cancion.nid_cancion));
    return this.catalogo.filter((cancion) => !asociadas.has(cancion.nid_cancion));
  }

  async ngOnInit(): Promise<void> {
    try {
      const resultado = await firstValueFrom(this.usuarios.logueado_administrador());
      this.autorizado = resultado.administrador === true;
      if (this.autorizado) await this.recargar();
    } catch {
      this.error = 'No se ha podido comprobar la sesión de administrador.';
    } finally {
      this.comprobando = false;
    }
  }

  async recargar(): Promise<void> {
    const version = ++this.version;
    const concurso = this.concurso;
    this.cargandoDatos = true;
    this.cancion = null;
    this.pases = [];
    this.canciones = [];
    try {
      const [concursos, catalogo] = await Promise.all([
        firstValueFrom(this.servicio.concursos()),
        firstValueFrom(this.servicio.catalogo())
      ]);
      if (version !== this.version) return;
      this.concursos = concursos.concursos;
      this.catalogo = catalogo.canciones;
      if (concurso) {
        const [pases, canciones] = await Promise.all([
          firstValueFrom(this.servicio.pases(concurso)),
          firstValueFrom(this.servicio.canciones(concurso))
        ]);
        if (version !== this.version || this.concurso !== concurso) return;
        this.pases = pases.pases;
        this.canciones = canciones.canciones;
      } else {
        this.pases = [];
        this.canciones = [];
      }
      this.error = '';
    } catch {
      if (version === this.version) this.error = 'No se han podido cargar los datos del concurso.';
    } finally {
      if (version === this.version) this.cargandoDatos = false;
    }
  }

  async ejecutar(operacion: Observable<unknown>, mensaje: string): Promise<void> {
    if (this.ocupado || this.cargandoDatos) return;
    this.ocupado = true;
    try {
      await firstValueFrom(operacion);
      this.nombreConcurso = '';
      this.nombrePase = '';
      this.tituloCancion = '';
      this.cancion = null;
      await this.recargar();
      await Swal.fire(mensaje, '', 'success');
    } catch (error: any) {
      await Swal.fire('No se ha podido completar la operación', error?.error?.message || '', 'error');
    } finally {
      this.ocupado = false;
    }
  }

  crearConcurso(): void {
    if (this.nombreConcurso.trim()) this.ejecutar(this.servicio.crearConcurso(this.nombreConcurso), 'Concurso creado');
  }

  crearPase(): void {
    if (this.concurso && this.nombrePase.trim()) this.ejecutar(this.servicio.crearPase(this.concurso, this.nombrePase), 'Pase creado');
  }

  crearCancion(): void {
    if (this.concurso && this.tituloCancion.trim()) this.ejecutar(this.servicio.crearCancion(this.concurso, this.tituloCancion), 'Canción registrada');
  }

  asociar(): void {
    if (this.concurso && this.cancion) this.ejecutar(this.servicio.asociar(this.concurso, this.cancion), 'Canción asociada');
  }

  desasociar(cancion: Cancion): void {
    if (this.concurso) this.ejecutar(this.servicio.desasociar(this.concurso, cancion.nid_cancion), 'Canción desasociada');
  }

  async eliminar(cancion: Cancion): Promise<void> {
    const respuesta = await Swal.fire({ title: `¿Eliminar «${cancion.titulo}»?`, showCancelButton: true, confirmButtonText: 'Eliminar', cancelButtonText: 'Cancelar' });
    if (respuesta.isConfirmed) this.ejecutar(this.servicio.eliminar(cancion.nid_cancion), 'Canción eliminada');
  }

  cambiarEstado(pase: Pase, accion: 'abrir' | 'cerrar'): void {
    this.ejecutar(this.servicio.cambiarEstado(pase.nid_pase, accion), accion === 'abrir' ? 'Votación abierta' : 'Votación cerrada');
  }
}
