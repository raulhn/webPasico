import { TestBed } from '@angular/core/testing';
import {
  desglosarNumeroAsiento,
  SeleccionAsientosService,
} from './seleccion-asientos.service';

describe('SeleccionAsientosService', () => {
  let service: SeleccionAsientosService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SeleccionAsientosService);
  });

  it('no permite seleccionar asientos ocupados', () => {
    service.establecerOcupados([{ tipo: 'PATIO', num_asiento: 101 }]);
    expect(service.alternar('PATIO', 101)).toBeFalse();
    expect(service.seleccionados().length).toBe(0);
  });

  it('alterna la selección y respeta el máximo', () => {
    expect(service.alternar('PATIO', 101)).toBeTrue();
    expect(service.estaSeleccionado('PATIO', 101)).toBeTrue();
    service.alternar('PATIO', 101);
    expect(service.estaSeleccionado('PATIO', 101)).toBeFalse();

    for (let i = 1; i <= SeleccionAsientosService.MAX_ASIENTOS; i++) {
      service.alternar('PLATEA', i);
    }
    expect(service.alternar('PLATEA', 99)).toBeFalse();
  });

  it('descarta selecciones que pasan a estar ocupadas', () => {
    service.alternar('PATIO', 101);
    service.establecerOcupados([{ tipo: 'PATIO', num_asiento: 101 }]);
    expect(service.seleccionados().length).toBe(0);
  });

  it('separa la fila y el número de asiento codificados', () => {
    expect(desglosarNumeroAsiento(307)).toEqual({ fila: 3, asiento: 7 });
  });
});
