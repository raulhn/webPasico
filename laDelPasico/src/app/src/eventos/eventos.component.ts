import { Component, OnInit } from '@angular/core';
import { EventosService } from '../../servicios/eventos.service';
import { formatearFechaEspana } from '../logica/fechas';

@Component({
  selector: 'app-eventos',
  templateUrl: './eventos.component.html',
  standalone: false,
})
export class EventosComponent implements OnInit {
  eventos: any[] = [];
  cargando = true;
  error = false;

  constructor(private eventosService: EventosService) {}

  formatearFecha(fecha: string): string {
    return formatearFechaEspana(fecha);
  }

  ngOnInit(): void {
    this.eventosService.obtenerEventos().subscribe({
      next: (respuesta) => {
        this.eventos = respuesta.eventos;
        this.cargando = false;
      },
      error: () => {
        this.error = true;
        this.cargando = false;
      },
    });
  }
}
