import { Component, Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-boton-area',
  templateUrl: './boton-area.component.html',
  styleUrls: ['./boton-area.component.css'],
})
export class BotonAreaComponent {
  @Input() texto: string = '';
  @Input() color: string = '#0d6efd';
  @Input() ancho: string = '100%';
  @Input() alto: string = 'auto';
  @Output() accion = new EventEmitter<void>();

  click() {
    this.accion.emit();
  }

  keydown(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.click();
    }
  }
}
