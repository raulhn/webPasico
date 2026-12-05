import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EventosService } from '../../servicios/eventos.service';

@Component({
  selector: 'app-eventos',
  imports: [CommonModule, RouterLink],
  templateUrl: './eventos.component.html',
})
export class EventosComponent implements OnInit {
  eventos: any[] = [];
  cargando = true;
  error = false;

  constructor(private eventosService: EventosService) {}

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
