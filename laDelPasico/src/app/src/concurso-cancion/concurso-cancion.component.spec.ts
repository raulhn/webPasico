import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';
import { ConcursoCancionService } from '../../servicios/concurso-cancion.service';
import { ConcursoCancionComponent } from './concurso-cancion.component';

describe('ConcursoCancionComponent', () => {
  let component: ConcursoCancionComponent;
  let servicio: jasmine.SpyObj<ConcursoCancionService>;
  const clave = 'concurso_cancion_pendiente_7';
  const pendiente = { canciones: [1, 2, 3], clave_idempotencia: 'clave-anterior' };

  beforeEach(() => {
    servicio = jasmine.createSpyObj('ConcursoCancionService', ['comprobarVoto', 'votar']);
    servicio.comprobarVoto.and.returnValue(of({ ya_voto: false }));
    spyOn(Swal, 'fire').and.resolveTo({} as any);
    component = new ConcursoCancionComponent(servicio);
    component.pase = 7;
    localStorage.setItem(clave, JSON.stringify(pendiente));
  });

  afterEach(() => localStorage.removeItem(clave));

  it('recupera y reintenta la papeleta pendiente con la misma clave', async () => {
    servicio.votar.and.returnValue(of({}));
    await component.cambiarPase();
    await component.votar();
    expect(servicio.votar).toHaveBeenCalledWith(7, pendiente);
    expect(localStorage.getItem(clave)).toBeNull();
    expect(component.yaVoto).toBeTrue();
  });

  it('conserva la papeleta si no se recibe confirmación', async () => {
    servicio.votar.and.returnValue(throwError(() => new Error('red')));
    await component.cambiarPase();
    await component.votar();
    expect(JSON.parse(localStorage.getItem(clave)!)).toEqual(pendiente);
  });
});
