import { Component, OnInit, Input } from '@angular/core';

@Component({
  selector: 'app-boton-area',
  templateUrl: './boton-area.component.html',
  styleUrls: ['./boton-area.component.css'],
  standalone: false,
})
export class BotonAreaComponent implements OnInit {
  eventos: any[] = [];
  cargando = true;
  error = false;

  @Input() texto: string = '';
  @Input() accion: any;

  constructor() {}

  ngOnInit(): void {}
}
