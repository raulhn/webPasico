import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Constantes } from '../src/logica/constantes';

@Injectable({ providedIn: 'root' })
export class EventosService {
  private url: string = Constantes.General.URL_BACKED_MOVIL;

  constructor(private http: HttpClient) {}

  obtenerEventos() {
    return this.http.get<any>(this.url + '/obtener_eventos_auditorio');
  }

  obtenerEvento(idEvento: string | number) {
    return this.http.get<any>(
      this.url + '/obtener_evento_auditorio/' + encodeURIComponent(idEvento),
    );
  }
}
