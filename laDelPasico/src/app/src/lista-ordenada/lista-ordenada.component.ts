import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  OnChanges,
  QueryList,
  ViewChildren,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  Cancion,
  ConcursoCancionService,
  Resultado,
  Pase,
  Concurso,
} from '../../servicios/concurso-cancion.service';

@Component({
  selector: 'app-lista-ordenada',
  templateUrl: './lista-ordenada.component.html',
  styleUrls: ['./lista-ordenada.component.css'],
  standalone: false,
})
export class ListaOrdenadaComponent implements OnChanges {
  @Input() nidPase: number | null = null;
  @Input() nidConcurso: number | null = null;
  @ViewChildren('fila') filas!: QueryList<ElementRef<HTMLElement>>;
  canciones: (Cancion & Partial<Resultado>)[] = [];
  mostrado = false;
  cargando = false;
  error = '';
  private version = 0;

  concursos: Concurso[] = [];
  pases: Pase[] = [];
  concurso: number | null = null;
  pase: number | null = null;

  constructor(
    private readonly servicio: ConcursoCancionService,
    private readonly cambios: ChangeDetectorRef,
  ) {}

  async ngOnChanges(): Promise<void> {
    const version = ++this.version;
    this.canciones = [];
    this.mostrado = false;
    this.cargando = false;
    this.error = '';
    if (!this.nidConcurso || !this.nidPase) return;
    try {
      const respuesta = await firstValueFrom(
        this.servicio.canciones(this.nidConcurso),
      );
      if (version === this.version) this.canciones = respuesta.canciones;
    } catch {
      if (version === this.version)
        this.error = 'No se han podido cargar las canciones.';
    }
  }

  async ngOnInit(): Promise<void> {
    try {
      this.concursos = (
        await firstValueFrom(this.servicio.concursos())
      ).concursos;
    } catch {
      this.error = 'No se han podido cargar los concursos.';
    }
  }

  async cambiarConcurso(): Promise<void> {
    const version = ++this.version;
    this.pases = [];
    this.canciones = [];
    this.error = '';
    this.mostrado = false;
    if (!this.concurso) return;
    try {
      const [pases, canciones] = await Promise.all([
        firstValueFrom(this.servicio.pases(this.concurso)),
        firstValueFrom(this.servicio.canciones(this.concurso)),
      ]);
      if (version !== this.version) return;
      this.pases = pases.pases;
    } catch {
      if (version === this.version)
        this.error = 'No se han podido cargar los pases y canciones.';
    } finally {
    }
  }

  async cambiarPase(): Promise<void> {
    this.error = '';
    if (!this.pase || !this.concurso) return;
    const [canciones] = await Promise.all([
      firstValueFrom(this.servicio.canciones(this.concurso)),
    ]);

    this.canciones = canciones.canciones;
    this.mostrado = false;
  }

  async mostrarResultados(): Promise<void> {
    if (!this.nidPase || this.cargando) return;
    const version = this.version;
    this.cargando = true;
    this.error = '';
    try {
      const respuesta = await firstValueFrom(
        this.servicio.resultados(this.nidPase),
      );
      if (version !== this.version) return;
      const posiciones = new Map(
        this.filas.map((fila) => [
          fila.nativeElement.dataset['cancion'],
          fila.nativeElement.getBoundingClientRect().top,
        ]),
      );
      this.canciones = respuesta.resultados;
      this.mostrado = true;
      this.cambios.detectChanges();
      this.filas.forEach((fila) => {
        const elemento = fila.nativeElement;
        const anterior = posiciones.get(elemento.dataset['cancion']);
        if (anterior === undefined) return;
        const distancia = anterior - elemento.getBoundingClientRect().top;
        elemento.style.transition = 'none';
        elemento.style.transform = `translateY(${distancia}px)`;
        void elemento.offsetHeight;
        requestAnimationFrame(() => {
          elemento.style.transition = '';
          elemento.style.transform = '';
        });
      });
    } catch {
      if (version === this.version)
        this.error = 'No se han podido cargar los resultados.';
    } finally {
      if (version === this.version) this.cargando = false;
    }
  }
}
