import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { EventosService } from '../../servicios/eventos.service';
import { ReservasService } from '../../servicios/reservas.service';
import {
  desglosarNumeroAsiento,
  SeleccionAsientosService,
} from '../../servicios/seleccion-asientos.service';
import { PatioButacasComponent } from '../CAES/patio-butacas/patio-butacas.component';
import { PlateaComponent } from '../CAES/platea/platea.component';
import { BotonAreaComponent } from '../componentes-UI/boton-area/boton-area.component';
import { FiltroAsientos } from '../CAES/bloque-butacas/bloque-butacas.component';
import { formatearFechaEspana } from '../logica/fechas';

type SeccionAuditorio =
  | 'PARES_PLATEA'
  | 'IMPARES_PLATEA'
  | 'PARES_PATIO'
  | 'IMPARES_PATIO';

@Component({
  selector: 'app-reservas',
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    PatioButacasComponent,
    PlateaComponent,
    BotonAreaComponent,
  ],
  templateUrl: './reservas.component.html',
  styleUrl: './reservas.component.css',
})
export class ReservasComponent implements OnInit, OnDestroy {
  evento: any = null;
  cargando = true;
  enviando = false;
  idempotencyKey = crypto.randomUUID();
  seccionSeleccionada: SeccionAuditorio | null = null;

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

  formatearFecha(fecha: string): string {
    return formatearFechaEspana(fecha);
  }

  desglosarAsiento(numAsiento: number) {
    return desglosarNumeroAsiento(numAsiento);
  }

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
        Swal.fire({
          icon: 'error',
          title: 'Oops...',
          text: 'No se ha podido cargar el evento',
        });
      },
    });
  }

  seleccionarSeccion(seccion: SeccionAuditorio): void {
    this.seccionSeleccionada = seccion;
  }

  volverAlEsquema(): void {
    this.seccionSeleccionada = null;
  }

  filtroSeccion(seccion: SeccionAuditorio): FiltroAsientos {
    return seccion.startsWith('PARES') ? 'PARES' : 'IMPARES';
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
    this.reservasService
      .registrarReserva(reserva, this.idempotencyKey)
      .subscribe({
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
