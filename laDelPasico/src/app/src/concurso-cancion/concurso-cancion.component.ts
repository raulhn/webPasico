import { Component, OnInit } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import Swal from 'sweetalert2';
import {
  Cancion, Concurso, ConcursoCancionService, PapeletaPendiente, Pase
} from '../../servicios/concurso-cancion.service';

@Component({
  selector: 'app-concurso-cancion',
  templateUrl: './concurso-cancion.component.html',
  standalone: false
})
export class ConcursoCancionComponent implements OnInit {
  concursos: Concurso[] = [];
  pases: Pase[] = [];
  canciones: Cancion[] = [];
  concurso: number | null = null;
  pase: number | null = null;
  seleccion: (number | null)[] = [null, null, null];
  yaVoto = false;
  comprobando = false;
  enviando = false;
  pendiente: PapeletaPendiente | null = null;
  error = '';
  private version = 0;

  constructor(private readonly servicio: ConcursoCancionService) {}

  get paseActual(): Pase | undefined {
    return this.pases.find((pase) => pase.nid_pase === Number(this.pase));
  }

  async ngOnInit(): Promise<void> {
    try {
      this.concursos = (await firstValueFrom(this.servicio.concursos())).concursos;
    } catch {
      this.error = 'No se han podido cargar los concursos.';
    }
  }

  async cambiarConcurso(): Promise<void> {
    const version = ++this.version;
    this.pases = [];
    this.canciones = [];
    this.pase = null;
    this.yaVoto = false;
    this.pendiente = null;
    this.error = '';
    if (!this.concurso) return;
    this.comprobando = true;
    try {
      const [pases, canciones] = await Promise.all([
        firstValueFrom(this.servicio.pases(this.concurso)),
        firstValueFrom(this.servicio.canciones(this.concurso))
      ]);
      if (version !== this.version) return;
      this.pases = pases.pases;
      this.canciones = canciones.canciones;
    } catch {
      if (version === this.version) this.error = 'No se han podido cargar los pases y canciones.';
    } finally {
      if (version === this.version) this.comprobando = false;
    }
  }

  async cambiarPase(): Promise<void> {
    const version = ++this.version;
    this.yaVoto = false;
    this.pendiente = null;
    this.seleccion = [null, null, null];
    this.error = '';
    if (!this.pase) return;
    this.comprobando = true;
    try {
      const pase = Number(this.pase);
      this.pendiente = this.leerPendiente(pase);
      const respuesta = await firstValueFrom(this.servicio.comprobarVoto(pase));
      if (version !== this.version) return;
      this.yaVoto = respuesta.ya_voto;
      if (this.yaVoto) {
        localStorage.removeItem(this.clavePendiente(pase));
        this.pendiente = null;
      }
    } catch {
      if (version === this.version) this.error = 'No se ha podido comprobar si ya has votado.';
    } finally {
      if (version === this.version) this.comprobando = false;
    }
  }

  async votar(): Promise<void> {
    if (!this.pase || this.enviando || this.comprobando || this.yaVoto || this.error) return;
    const pase = Number(this.pase);
    if (!this.pendiente) {
      const canciones = this.seleccion.map(Number);
      if (canciones.some((cancion) => !cancion) || new Set(canciones).size !== 3) {
        await Swal.fire('Selecciona tres canciones diferentes', '', 'warning');
        return;
      }
      try {
        this.pendiente = { canciones, clave_idempotencia: crypto.randomUUID() };
        localStorage.setItem(this.clavePendiente(pase), JSON.stringify(this.pendiente));
      } catch {
        this.pendiente = null;
        await Swal.fire('No se puede guardar el voto pendiente en el navegador', '', 'error');
        return;
      }
    }
    this.enviando = true;
    try {
      await firstValueFrom(this.servicio.votar(pase, this.pendiente));
      localStorage.removeItem(this.clavePendiente(pase));
      if (this.pase === pase) {
        this.pendiente = null;
        this.yaVoto = true;
      }
      await Swal.fire('Voto registrado', 'Gracias por participar.', 'success');
    } catch (error: any) {
      await Swal.fire('No se ha podido confirmar el voto', error?.error?.message || 'Puedes reintentar la misma papeleta.', 'error');
    } finally {
      this.enviando = false;
    }
  }

  private clavePendiente(pase: number): string {
    return `concurso_cancion_pendiente_${pase}`;
  }

  private leerPendiente(pase: number): PapeletaPendiente | null {
    const valor = localStorage.getItem(this.clavePendiente(pase));
    if (!valor) return null;
    const papeleta = JSON.parse(valor) as PapeletaPendiente;
    if (!Array.isArray(papeleta.canciones) || papeleta.canciones.length !== 3 ||
        typeof papeleta.clave_idempotencia !== 'string') {
      throw new Error('Papeleta pendiente no válida');
    }
    return papeleta;
  }
}
