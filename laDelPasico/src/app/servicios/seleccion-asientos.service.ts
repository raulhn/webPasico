import { Injectable, signal } from '@angular/core';

export interface Asiento {
  tipo: string;
  num_asiento: number;
}

export interface UbicacionAsiento {
  fila: number;
  asiento: number;
}

export function desglosarNumeroAsiento(
  numAsiento: number,
): UbicacionAsiento {
  return {
    fila: Math.floor(numAsiento / 100),
    asiento: numAsiento % 100,
  };
}

@Injectable({ providedIn: 'root' })
export class SeleccionAsientosService {
  static readonly MAX_ASIENTOS = 10;

  readonly seleccionados = signal<Asiento[]>([]);
  readonly ocupados = signal<Set<string>>(new Set());

  private clave(tipo: string, numAsiento: number): string {
    return `${tipo}-${numAsiento}`;
  }

  estaOcupado(tipo: string, numAsiento: number): boolean {
    return this.ocupados().has(this.clave(tipo, numAsiento));
  }

  estaSeleccionado(tipo: string, numAsiento: number): boolean {
    return this.seleccionados().some(
      (a) => a.tipo === tipo && a.num_asiento === numAsiento,
    );
  }

  /** Devuelve false si no se puede seleccionar el asiento. */
  alternar(tipo: string, numAsiento: number): boolean {
    if (this.estaOcupado(tipo, numAsiento)) return false;
    if (this.estaSeleccionado(tipo, numAsiento)) {
      this.seleccionados.update((lista) =>
        lista.filter((a) => !(a.tipo === tipo && a.num_asiento === numAsiento)),
      );
      return true;
    }
    if (this.seleccionados().length >= SeleccionAsientosService.MAX_ASIENTOS) {
      return false;
    }
    this.seleccionados.update((lista) => [
      ...lista,
      { tipo, num_asiento: numAsiento },
    ]);
    return true;
  }

  establecerOcupados(asientos: Asiento[]) {
    this.ocupados.set(new Set(asientos.map((a) => this.clave(a.tipo, a.num_asiento))));
    this.seleccionados.update((lista) =>
      lista.filter((a) => !this.estaOcupado(a.tipo, a.num_asiento)),
    );
  }

  reiniciar() {
    this.seleccionados.set([]);
    this.ocupados.set(new Set());
  }
}
