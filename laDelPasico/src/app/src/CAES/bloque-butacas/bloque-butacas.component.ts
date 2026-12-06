import { Component, OnInit } from '@angular/core';
import { Input } from '@angular/core';
import { ButacaComponent } from '../butaca/butaca.component';
import { CommonModule } from '@angular/common';

export type FiltroAsientos = 'IMPARES' | 'PARES';
@Component({
  selector: 'app-bloque-butacas',
  imports: [ButacaComponent, CommonModule],
  templateUrl: './bloque-butacas.component.html',
  styleUrl: './bloque-butacas.component.css',
})
export class BloqueButacasComponent implements OnInit {
  @Input() filas = 0;
  @Input() butacas: number = 0;
  @Input() desplazamientoIzquierdo: number = 0;
  @Input() desplazamientoDerecho: number = 0;
  @Input() indice: number = 1;
  @Input() reverse: number = 0;
  @Input() tamIconos: number = 15;
  @Input() tamGap: number = 5;
  @Input() tipo: string = '';
  @Input() lado: 'IZQ' | 'DER' = 'IZQ';
  @Input() filtro: FiltroAsientos | null = null;

  arrayFilas: number[] = [];
  arrayButacas: number[] = [];
  butacasSeleccionadas: any[] = [];

  margenIzquierdo: number = 0;
  margenDerecho: number = 0;

  // Numeración desde el pasillo hacia fuera: impares a la izquierda, pares a la derecha
  numeroAsiento(fila: number, posicion: number): number {
    const pasilloAlFinal = (this.lado === 'IZQ') === (this.reverse === 0);
    const desdePasillo = pasilloAlFinal ? this.butacas - posicion + 1 : posicion;
    return fila * 100 + 2 * desdePasillo - (this.lado === 'IZQ' ? 1 : 0);
  }

  mostrarAsiento(fila: number, posicion: number): boolean {
    if (!this.filtro) return true;

    const asiento = this.numeroAsiento(fila, posicion);
    return this.filtro === 'IMPARES' ? asiento % 2 !== 0 : asiento % 2 === 0;
  }

  clickButaca(data: any) {
    if (data.seleccionado) {
      this.butacasSeleccionadas.push(data.asiento);
    } else {
      const index = this.butacasSeleccionadas.indexOf(data.asiento);
      this.butacasSeleccionadas.splice(index, 1);
    }
  }

  ngOnInit(): void {
    this.margenIzquierdo =
      (this.tamIconos + this.tamGap + 4) * this.desplazamientoIzquierdo;
    this.margenDerecho =
      (this.tamIconos + this.tamGap) * this.desplazamientoDerecho;

    for (let i = 0; i < this.filas; i++) {
      this.arrayFilas[i] = this.filas - i + (this.indice - 1);
    }
    for (let j = 0; j < this.butacas; j++) {
      this.arrayButacas[j] = j + 1;
    }
  }
}
