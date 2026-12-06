import { Component, Input, EventEmitter, Output } from '@angular/core';
import { faCouch } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { CommonModule } from '@angular/common';
import { SeleccionAsientosService } from '../../../servicios/seleccion-asientos.service';

@Component({
  selector: 'app-butaca',
  imports: [FontAwesomeModule, CommonModule],
  templateUrl: './butaca.component.html',
  styleUrl: './butaca.component.css',
})
export class ButacaComponent {
  @Input() fila = 0;
  @Input() butaca: number = 0;
  @Input() tamIcono: number = 20;
  // Si se informa tipo/numAsiento, el estado se gestiona en SeleccionAsientosService
  @Input() tipo: string = '';
  @Input() numAsiento: number = 0;
  @Output() clickButaca = new EventEmitter<any>();

  private seleccionLocal: boolean = false;

  faCouch = faCouch;

  constructor(private seleccion: SeleccionAsientosService) {}

  get ocupada(): boolean {
    return (
      !!this.tipo && this.seleccion.estaOcupado(this.tipo, this.numAsiento)
    );
  }

  get seleccionado(): boolean {
    return this.tipo
      ? this.seleccion.estaSeleccionado(this.tipo, this.numAsiento)
      : this.seleccionLocal;
  }

  click() {
    if (this.ocupada) return;
    if (this.tipo) {
      if (!this.seleccion.alternar(this.tipo, this.numAsiento)) return;
    } else {
      this.seleccionLocal = !this.seleccionLocal;
    }
    this.clickButaca.emit({
      asiento: { fila: this.fila, butaca: this.butaca },
      seleccionado: this.seleccionado,
    });
  }
}
