import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnChanges,
  OnDestroy,
  QueryList,
  ViewChildren,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';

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
export class ListaOrdenadaComponent implements OnChanges, OnDestroy {
  @ViewChildren('fila') filas!: QueryList<ElementRef<HTMLElement>>;
  canciones: (Cancion & Partial<Resultado>)[] = [];
  mostrado = false;
  finalizado = false;
  cargando = false;
  error = '';
  private version = 0;
  private animacion: number | null = null;
  private esperaOrdenacion: number | null = null;

  concursos: Concurso[] = [];
  pases: Pase[] = [];
  concurso: number | null = null;
  pase: number | null = null;

  paseSeleccionado = false;

  get filasPorColumna(): number {
    return Math.ceil(this.canciones.length / 2);
  }

  constructor(
    private readonly servicio: ConcursoCancionService,
    private readonly cambios: ChangeDetectorRef,
    private readonly rutaActiva: ActivatedRoute,
  ) {
    this.concurso =
      Number(this.rutaActiva.snapshot.queryParamMap.get('concurso')) || null;
    this.pase =
      Number(this.rutaActiva.snapshot.queryParamMap.get('pase')) || null;
  }

  async ngOnChanges(): Promise<void> {
    const version = this.reiniciarAnimacion();
    this.canciones = [];
    this.mostrado = false;
    this.cargando = false;
    this.error = '';
    if (!this.concurso || !this.pase) return;
    try {
      const respuesta = await firstValueFrom(
        this.servicio.canciones(this.concurso),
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
    const version = this.reiniciarAnimacion();
    this.pases = [];
    this.pase = null;
    this.canciones = [];
    this.error = '';
    this.mostrado = false;
    if (!this.concurso) return;
    try {
      const pases = await firstValueFrom(this.servicio.pases(this.concurso));
      if (version !== this.version) return;
      this.pases = pases.pases;
    } catch {
      if (version === this.version)
        this.error = 'No se han podido cargar los pases.';
    }
  }

  async cambiarPase(): Promise<void> {
    const version = this.reiniciarAnimacion();
    this.error = '';
    this.canciones = [];
    this.mostrado = false;
    if (!this.pase || !this.concurso) return;
    this.cargando = true;
    try {
      const canciones = await firstValueFrom(
        this.servicio.canciones(this.concurso),
      );
      if (version === this.version) this.canciones = canciones.canciones;
    } catch {
      if (version === this.version)
        this.error = 'No se han podido cargar las canciones.';
    } finally {
      if (version === this.version) this.cargando = false;
    }
  }

  async mostrarResultados(): Promise<void> {
    if (!this.pase || this.cargando) return;
    const version = this.version;
    this.cargando = true;
    this.error = '';
    try {
      const respuesta = await firstValueFrom(
        this.servicio.resultados(this.pase),
      );
      if (version !== this.version) return;
      const resultados = respuesta.resultados;
      const porId = new Map(
        resultados.map((resultado) => [resultado.nid_cancion, resultado]),
      );
      const ordenInicial = this.canciones
        .map((cancion) => porId.get(cancion.nid_cancion))
        .filter((resultado): resultado is Resultado => resultado !== undefined);
      const idsIniciales = new Set(
        ordenInicial.map((resultado) => resultado.nid_cancion),
      );
      ordenInicial.push(
        ...resultados.filter(
          (resultado) => !idsIniciales.has(resultado.nid_cancion),
        ),
      );
      this.canciones = ordenInicial.map((resultado) => ({
        ...resultado,
        puntos: 0,
      }));
      this.mostrado = true;
      if (
        !resultados.length ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        this.ordenarResultados(resultados, false);
      } else {
        let inicio: number | null = null;
        const contar = (instante: number) => {
          if (version !== this.version) return;
          if (inicio === null) inicio = instante;
          const progreso = Math.min((instante - inicio) / 3000, 1);
          this.canciones = ordenInicial.map((resultado) => ({
            ...resultado,
            puntos: Math.floor(resultado.puntos * progreso),
          }));
          this.cambios.markForCheck();
          if (progreso < 1) {
            this.animacion = requestAnimationFrame(contar);
          } else {
            this.animacion = null;
            this.esperaOrdenacion = window.setTimeout(() => {
              this.esperaOrdenacion = null;
              if (version === this.version)
                this.ordenarResultados(resultados, true);
            }, 2000);
          }
        };
        this.animacion = requestAnimationFrame(contar);
      }
    } catch {
      if (version === this.version)
        this.error = 'No se han podido cargar los resultados.';
    } finally {
      if (version === this.version) this.cargando = false;
    }
  }

  ngOnDestroy(): void {
    this.reiniciarAnimacion();
  }

  private reiniciarAnimacion(): number {
    if (this.animacion !== null) cancelAnimationFrame(this.animacion);
    this.animacion = null;
    if (this.esperaOrdenacion !== null) clearTimeout(this.esperaOrdenacion);
    this.esperaOrdenacion = null;
    this.finalizado = false;
    this.cargando = false;
    this.filas?.forEach(({ nativeElement }) => {
      nativeElement.style.transition = '';
      nativeElement.style.transform = '';
    });
    return ++this.version;
  }

  seleccionarPase() {
    this.paseSeleccionado = true;
  }

  private ordenarResultados(resultados: Resultado[], animar: boolean): void {
    const posiciones = new Map(
      this.filas.map(({ nativeElement }) => [
        nativeElement.dataset['cancion'],
        nativeElement.getBoundingClientRect(),
      ]),
    );
    this.canciones = resultados;
    this.finalizado = true;
    this.cambios.detectChanges();
    if (!animar) return;
    this.filas.forEach(({ nativeElement }) => {
      const anterior = posiciones.get(nativeElement.dataset['cancion']);
      if (!anterior) return;
      const actual = nativeElement.getBoundingClientRect();
      nativeElement.style.transition = 'none';
      nativeElement.style.transform = `translate(${anterior.left - actual.left}px, ${anterior.top - actual.top}px)`;
    });
    if (this.filas.first) void this.filas.first.nativeElement.offsetHeight;
    const terminarDesplazamiento = () => {
      this.animacion = null;
      this.filas.forEach(({ nativeElement }) => {
        nativeElement.style.transition = '';
        nativeElement.style.transform = '';
      });
    };
    this.animacion = requestAnimationFrame(terminarDesplazamiento);
  }
}
