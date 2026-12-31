import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ConcursoCancionService } from '../../servicios/concurso-cancion.service';
import { ListaOrdenadaComponent } from './lista-ordenada.component';

describe('ListaOrdenadaComponent', () => {
  let component: ListaOrdenadaComponent;
  let fixture: ComponentFixture<ListaOrdenadaComponent>;
  let servicio: jasmine.SpyObj<ConcursoCancionService>;

  beforeEach(async () => {
    servicio = jasmine.createSpyObj('ConcursoCancionService', ['canciones', 'resultados']);
    servicio.canciones.and.returnValue(of({
      canciones: [{ nid_cancion: 1, titulo: 'Una' }, { nid_cancion: 2, titulo: 'Dos' }]
    }));
    await TestBed.configureTestingModule({
      declarations: [ListaOrdenadaComponent],
      providers: [{ provide: ConcursoCancionService, useValue: servicio }]
    }).compileComponents();
    fixture = TestBed.createComponent(ListaOrdenadaComponent);
    component = fixture.componentInstance;
    component.nidConcurso = 3;
    component.nidPase = 5;
    await component.ngOnChanges();
    fixture.detectChanges();
  });

  it('muestra todas las canciones empatadas como ganadoras', async () => {
    servicio.resultados.and.returnValue(of({
      resultados: [
        { nid_cancion: 1, titulo: 'Una', puntos: 12, ganadora: true },
        { nid_cancion: 2, titulo: 'Dos', puntos: 12, ganadora: true }
      ]
    }));
    await component.mostrarResultados();
    fixture.detectChanges();
    expect(servicio.resultados).toHaveBeenCalledWith(5);
    expect(fixture.nativeElement.querySelectorAll('.badge').length).toBe(2);
  });

  it('informa si el pase no tiene papeletas', async () => {
    servicio.resultados.and.returnValue(of({ resultados: [] }));
    await component.mostrarResultados();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No hay resultados disponibles');
  });
});
