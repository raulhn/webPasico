import { Component } from '@angular/core';
import { BloqueButacasComponent } from '../bloque-butacas/bloque-butacas.component';
import { BotonAreaComponent } from '../../componentes-UI/boton-area/boton-area.component';
import { Constantes } from '../../logica/constantes';
import { FiltroAsientos } from '../bloque-butacas/bloque-butacas.component';
@Component({
  selector: 'app-patio-butacas',
  imports: [BloqueButacasComponent, BotonAreaComponent],
  templateUrl: './patio-butacas.component.html',
  styleUrl: './patio-butacas.component.css',
})
export class PatioButacasComponent {
  tamGap: number = Constantes.CAES.gap;
  tamIconos: number = Constantes.CAES.tamIconos;
  seccionSeleccionada: FiltroAsientos | null = null;

  seleccionarSeccion(seccion: FiltroAsientos): void {
    this.seccionSeleccionada = seccion;
  }
}
