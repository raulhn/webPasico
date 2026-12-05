import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { EventosService } from '../../servicios/eventos.service';
import { ReservasService } from '../../servicios/reservas.service';
import { SeleccionAsientosService } from '../../servicios/seleccion-asientos.service';
import { PatioButacasComponent } from '../CAES/patio-butacas/patio-butacas.component';
import { PlateaComponent } from '../CAES/platea/platea.component';

@Component({
  selector: 'app-reservas',
  imports: [CommonModule, FormsModule, RouterLink, PatioButacasComponent, PlateaComponent],
  templateUrl: './reservas.component.html',
})
export class ReservasComponent implements OnInit, OnDestroy {
  evento: any = null;
  cargando = true;
  enviando = false;
  idempotencyKey = crypto.randomUUID();

  datos = {
    nombre: '',
    primer_apellido: '',
    segundo_apellido: '',
    telefono: '',
    email: '',
  };

  constructor(
    private route: ActivatedRoute,
    private eventosService: EventosService,
    private reservasService: ReservasService,
    public seleccion: SeleccionAsientosService,
  ) {}

  ngOnInit(): void {
    this.seleccion.reiniciar();
    this.cargarEvento();
  }

  ngOnDestroy(): void {
    this.seleccion.reiniciar();
  }

  cargarEvento() {
    const idEvento = this.route.snapshot.paramMap.get('idEvento')!;
    this.eventosService.obtenerEvento(idEvento).subscribe({
      next: (respuesta) => {
        this.evento = respuesta.evento;
        this.seleccion.establecerOcupados(respuesta.evento.asientos_reservados);
        this.cargando = false;
      },
      error: () => {
        this.cargando = false;
        Swal.fire({ icon: 'error', title: 'Oops...', text: 'No se ha podido cargar el evento' });
      },
    });
  }

  reservar() {
    const asientos = this.seleccion.seleccionados();
    if (asientos.length === 0) {
      Swal.fire({ icon: 'warning', title: 'Seleccione al menos un asiento' });
      return;
    }
    this.enviando = true;
    const reserva = {
      ...this.datos,
      id_evento: this.evento.id_evento,
      asientos,
    };
    this.reservasService.registrarReserva(reserva, this.idempotencyKey).subscribe({
      next: (respuesta) => {
        this.enviando = false;
        Swal.fire({
          icon: 'success',
          title: 'Reserva registrada',
          text: `Su reserva nº ${respuesta.reserva.id_reserva} está pendiente de confirmación. Le hemos enviado un correo.`,
        });
        this.idempotencyKey = crypto.randomUUID();
        this.seleccion.seleccionados.set([]);
        this.cargarEvento();
      },
      error: (error) => {
        this.enviando = false;
        Swal.fire({
          icon: 'error',
          title: 'No se ha podido reservar',
          text: error.error?.mensaje ?? 'Se ha producido un error',
        });
        this.cargarEvento();
      },
    });
  }
}
