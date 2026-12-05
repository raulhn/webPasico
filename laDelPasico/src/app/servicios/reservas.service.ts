import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Constantes } from '../src/logica/constantes';

@Injectable({ providedIn: 'root' })
export class ReservasService {
  private url: string = Constantes.General.URL_BACKED_MOVIL;

  constructor(private http: HttpClient) {}

  registrarReserva(reserva: any, idempotencyKey: string) {
    return this.http.post<any>(this.url + '/registrar_reserva_auditorio', reserva, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }

  consultarReserva(idReserva: string | number, email: string) {
    return this.http.get<any>(
      this.url + '/consultar_reserva_auditorio/' + encodeURIComponent(idReserva),
      { params: new HttpParams().set('email', email) },
    );
  }
}
