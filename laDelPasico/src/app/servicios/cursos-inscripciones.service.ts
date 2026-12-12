import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Constantes } from '../src/logica/constantes';

export interface CursoInscripcion {
  nid_curso: number;
  nombre: string;
  tipo: 'CURSO' | 'MASTERCLASS';
  descripcion: string;
  fecha_inicio: string | null;
  fecha_fin_inscripcion: string | null;
}

@Injectable({ providedIn: 'root' })
export class CursosInscripcionesService {
  private readonly url = Constantes.General.URL_BACKED_MOVIL;

  constructor(private http: HttpClient) {}

  obtenerCursos(): Observable<{ error: boolean; cursos: CursoInscripcion[] }> {
    return this.http.get<{ error: boolean; cursos: CursoInscripcion[] }>(
      `${this.url}/obtener_cursos_inscripcion?disponibles=true`,
    );
  }

  registrarInscripcion(
    datos: Record<string, string | number>,
  ): Observable<{ error: boolean; repetida: boolean }> {
    const idempotencyKey =
      typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    return this.http.post<{ error: boolean; repetida: boolean }>(
      `${this.url}/registrar_inscripcion_curso`,
      datos,
      {
        headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
      },
    );
  }
}
