import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { of, Subject } from 'rxjs';
import { ConcursoCancionService, Resultado } from '../../servicios/concurso-cancion.service';
import { ListaOrdenadaComponent } from './lista-ordenada.component';

describe('ListaOrdenadaComponent', () => {
  let component: ListaOrdenadaComponent;
  let fixture: ComponentFixture<ListaOrdenadaComponent>;
  let servicio: jasmine.SpyObj<ConcursoCancionService>;
  let cuadros: FrameRequestCallback[];

  const canciones = [
    { nid_cancion: 1, titulo: 'Una' },
    { nid_cancion: 2, titulo: 'Dos' },
    { nid_cancion: 3, titulo: 'Tres' },
    { nid_cancion: 4, titulo: 'Cuatro' },
  ];
  const resultados: Resultado[] = [
    { ...canciones[2], puntos: 20, ganadora: true },
    { ...canciones[1], puntos: 20, ganadora: true },
    { ...canciones[0], puntos: 10, ganadora: false },
    { ...canciones[3], puntos: 0, ganadora: false },
  ];

  beforeEach(async () => {
    cuadros = [];
    const requestFrame = window.requestAnimationFrame.bind(window);
    const cancelFrame = window.cancelAnimationFrame.bind(window);
    spyOn(window, 'requestAnimationFrame').and.callFake((callback) => {
      if (callback.name === 'contar' || callback.name === 'terminarDesplazamiento') {
        cuadros.push(callback);
        return -cuadros.length;
      }
      return requestFrame(callback);
    });
    spyOn(window, 'cancelAnimationFrame').and.callFake((id) => {
      if (id >= 0) cancelFrame(id);
    });
    spyOn(window, 'matchMedia').and.returnValue({ matches: false } as MediaQueryList);
    servicio = jasmine.createSpyObj('ConcursoCancionService', [
      'concursos', 'pases', 'canciones', 'resultados',
    ]);
    servicio.concursos.and.returnValue(of({ concursos: [] }));
    servicio.canciones.and.returnValue(of({ canciones }));
    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule],
      declarations: [ListaOrdenadaComponent],
      providers: [{ provide: ConcursoCancionService, useValue: servicio }],
    }).compileComponents();
    fixture = TestBed.createComponent(ListaOrdenadaComponent);
    component = fixture.componentInstance;
    component.concurso = 3;
    component.pase = 5;
    await component.cambiarPase();
    fixture.detectChanges();
  });

  it('cuenta los puntos en el orden inicial y después ordena y muestra las ganadoras', async () => {
    servicio.resultados.and.returnValue(of({ resultados }));
    await component.mostrarResultados();
    fixture.detectChanges();
    expect(component.canciones.map((c) => c.nid_cancion)).toEqual([1, 2, 3, 4]);
    expect(component.canciones.map((c) => c.puntos)).toEqual([0, 0, 0, 0]);
    expect(fixture.nativeElement.querySelectorAll('.badge').length).toBe(0);

    cuadros.shift()!(0);
    cuadros.shift()!(1500);
    fixture.detectChanges();
    expect(component.canciones.map((c) => c.puntos)).toEqual([5, 10, 10, 0]);
    expect(component.canciones.map((c) => c.nid_cancion)).toEqual([1, 2, 3, 4]);
    expect(fixture.nativeElement.querySelectorAll('.badge').length).toBe(0);

    jasmine.clock().install();
    cuadros.shift()!(3000);
    fixture.detectChanges();
    expect(component.canciones.map((c) => c.nid_cancion)).toEqual([1, 2, 3, 4]);
    expect(component.canciones.map((c) => c.puntos)).toEqual([10, 20, 20, 0]);
    expect(component.finalizado).toBeFalse();
    jasmine.clock().tick(1999);
    expect(component.finalizado).toBeFalse();
    jasmine.clock().tick(1);
    expect(component.canciones).toEqual(resultados);
    expect(fixture.nativeElement.querySelectorAll('.badge').length).toBe(2);
    expect(servicio.resultados).toHaveBeenCalledWith(5);
    jasmine.clock().uninstall();
  });

  it('distribuye las posiciones por columnas y anima también el desplazamiento horizontal', async () => {
    const lista: HTMLOListElement = fixture.nativeElement.querySelector('ol');
    expect(lista.style.getPropertyValue('--filas')).toBe('2');
    const filas: HTMLElement[] = Array.from(lista.querySelectorAll('li'));
    if (window.innerWidth >= 768) {
      expect(filas[0].getBoundingClientRect().left).toBe(filas[1].getBoundingClientRect().left);
      expect(filas[0].getBoundingClientRect().top).toBe(filas[2].getBoundingClientRect().top);
      expect(filas[2].getBoundingClientRect().left).toBeGreaterThan(filas[0].getBoundingClientRect().left);
    }

    servicio.resultados.and.returnValue(of({ resultados }));
    await component.mostrarResultados();
    fixture.detectChanges();
    cuadros.shift()!(0);
    jasmine.clock().install();
    cuadros.shift()!(3000);
    jasmine.clock().tick(2000);
    const movida: HTMLElement = lista.querySelector('[data-cancion="1"]')!;
    if (window.innerWidth >= 768) {
      expect(movida.style.transform).not.toContain('translate(0px,');
    }
    cuadros.shift()!(3016);
    expect(movida.style.transform).toBe('');
    jasmine.clock().uninstall();
  });

  it('cancela la espera de ordenación al cambiar de pase', async () => {
    servicio.resultados.and.returnValue(of({ resultados }));
    await component.mostrarResultados();
    cuadros.shift()!(0);
    jasmine.clock().install();
    cuadros.shift()!(3000);
    component.pase = 6;
    await component.cambiarPase();
    jasmine.clock().tick(2000);
    expect(component.mostrado).toBeFalse();
    expect(component.finalizado).toBeFalse();
    expect(component.canciones).toEqual(canciones);
    jasmine.clock().uninstall();
  });

  it('cancela el recuento al cambiar de pase y descarta resultados pendientes', async () => {
    servicio.resultados.and.returnValue(of({ resultados }));
    await component.mostrarResultados();
    const cuadroAnterior = cuadros.shift()!;
    component.pase = 6;
    await component.cambiarPase();
    cuadroAnterior(3000);
    expect(window.cancelAnimationFrame).toHaveBeenCalled();
    expect(component.mostrado).toBeFalse();
    expect(component.canciones).toEqual(canciones);

    const respuesta = new Subject<{ resultados: Resultado[] }>();
    servicio.resultados.and.returnValue(respuesta);
    const pendiente = component.mostrarResultados();
    component.pase = 7;
    await component.cambiarPase();
    respuesta.next({ resultados });
    await pendiente;
    expect(component.mostrado).toBeFalse();
    expect(component.canciones).toEqual(canciones);
  });

  it('no solicita el ranking mientras se cargan las canciones del pase', async () => {
    const respuesta = new Subject<{ canciones: typeof canciones }>();
    servicio.canciones.and.returnValue(respuesta);
    const carga = component.cambiarPase();
    await component.mostrarResultados();
    expect(servicio.resultados).not.toHaveBeenCalled();
    respuesta.next({ canciones });
    await carga;
    expect(component.cargando).toBeFalse();
  });

  it('reparte una lista impar dejando la última posición en la segunda columna', () => {
    component.canciones = canciones.slice(0, 3);
    fixture.detectChanges();
    const lista: HTMLOListElement = fixture.nativeElement.querySelector('ol');
    expect(lista.style.getPropertyValue('--filas')).toBe('2');
    const filas: HTMLElement[] = Array.from(lista.querySelectorAll('li'));
    if (window.innerWidth >= 768) {
      expect(filas[0].getBoundingClientRect().left).toBe(filas[1].getBoundingClientRect().left);
      expect(filas[2].getBoundingClientRect().left).toBeGreaterThan(filas[0].getBoundingClientRect().left);
      expect(filas[2].getBoundingClientRect().top).toBe(filas[0].getBoundingClientRect().top);
    }
  });

  it('muestra inmediatamente los resultados con movimiento reducido', async () => {
    (window.matchMedia as jasmine.Spy).and.returnValue({ matches: true } as MediaQueryList);
    servicio.resultados.and.returnValue(of({ resultados }));
    await component.mostrarResultados();
    expect(component.canciones).toEqual(resultados);
    expect(component.finalizado).toBeTrue();
    expect(cuadros.length).toBe(0);
  });

  it('informa si el pase no tiene papeletas', async () => {
    servicio.resultados.and.returnValue(of({ resultados: [] }));
    await component.mostrarResultados();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No hay resultados disponibles');
  });
});
