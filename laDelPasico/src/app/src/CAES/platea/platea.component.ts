import { Component } from '@angular/core';
import { BloqueButacasComponent } from '../bloque-butacas/bloque-butacas.component';
import { Constantes } from '../../logica/constantes';
import { BotonAreaComponent } from '../../componentes-UI/boton-area/boton-area.component';
import { FiltroAsientos } from '../bloque-butacas/bloque-butacas.component';
@Component({
  selector: 'app-platea',
  imports: [BloqueButacasComponent, BotonAreaComponent],
  templateUrl: './platea.component.html',
  styleUrl: './platea.component.css',
})
export class PlateaComponent {
  tamGap: number = Constantes.CAES.gap;
  tamIconos: number = Constantes.CAES.tamIconos;
  seccionSeleccionada: FiltroAsientos | null = null;

  seleccionarSeccion(seccion: FiltroAsientos): void {
    this.seccionSeleccionada = seccion;
  }
}
