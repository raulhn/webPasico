import { Component, Input } from '@angular/core';
import { BloqueButacasComponent } from '../bloque-butacas/bloque-butacas.component';
import { Constantes } from '../../logica/constantes';
import { FiltroAsientos } from '../bloque-butacas/bloque-butacas.component';
@Component({
  selector: 'app-platea',
  imports: [BloqueButacasComponent],
  templateUrl: './platea.component.html',
  styleUrl: './platea.component.css',
})
export class PlateaComponent {
  @Input() filtro: FiltroAsientos | null = null;
  tamGap: number = Constantes.CAES.gap;
  tamIconos: number = Constantes.CAES.tamIconos;
}
