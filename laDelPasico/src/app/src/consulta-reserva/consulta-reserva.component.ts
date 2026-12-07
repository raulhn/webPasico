import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { ReservasService } from '../../servicios/reservas.service';
import { desglosarNumeroAsiento } from '../../servicios/seleccion-asientos.service';
import { formatearFechaEspana } from '../logica/fechas';

@Component({
  selector: 'app-consulta-reserva',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './consulta-reserva.component.html',
})
export class ConsultaReservaComponent {
  idReserva = '';
  email = '';
  reserva: any = null;

  constructor(private reservasService: ReservasService) {}

  formatearFecha(fecha: string): string {
    return formatearFechaEspana(fecha);
  }

  desglosarAsiento(numAsiento: number) {
    return desglosarNumeroAsiento(numAsiento);
  }

  consultar() {
    this.reservasService.consultarReserva(this.idReserva, this.email).subscribe({
      next: (respuesta) => (this.reserva = respuesta.reserva),
      error: (error) => {
        this.reserva = null;
        Swal.fire({
          icon: 'error',
          title: 'Oops...',
          text: error.error?.mensaje ?? 'Se ha producido un error',
        });
      },
    });
  }
}
