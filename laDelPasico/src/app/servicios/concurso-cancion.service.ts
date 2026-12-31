import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Constantes } from '../src/logica/constantes';

export interface Concurso {
  nid_concurso: number;
  nombre: string;
}

export interface Pase {
  nid_pase: number;
  nid_concurso: number;
  nombre: string;
  estado: 'pendiente' | 'abierta' | 'cerrada';
}

export interface Cancion {
  nid_cancion: number;
  titulo: string;
}

export interface Resultado extends Cancion {
  puntos: number;
  ganadora: boolean;
}

export interface PapeletaPendiente {
  canciones: number[];
  clave_idempotencia: string;
}

@Injectable({ providedIn: 'root' })
export class ConcursoCancionService {
  private readonly url = Constantes.General.URL_BACKED;
  private readonly credenciales = { withCredentials: true };

  constructor(private readonly http: HttpClient) {}

  concursos() {
    return this.http.get<{ concursos: Concurso[] }>(`${this.url}/concursos`);
  }

  pases(concurso: number) {
    return this.http.get<{ pases: Pase[] }>(`${this.url}/concursos/${concurso}/pases`);
  }

  canciones(concurso: number) {
    return this.http.get<{ canciones: Cancion[] }>(`${this.url}/concursos/${concurso}/canciones`);
  }

  catalogo() {
    return this.http.get<{ canciones: Cancion[] }>(`${this.url}/catalogo_canciones`, this.credenciales);
  }

  crearConcurso(nombre: string) {
    return this.http.post(`${this.url}/concursos`, { nombre }, this.credenciales);
  }

  crearPase(concurso: number, nombre: string) {
    return this.http.post(`${this.url}/concursos/${concurso}/pases`, { nombre }, this.credenciales);
  }

  crearCancion(concurso: number, titulo: string) {
    return this.http.post(`${this.url}/concursos/${concurso}/canciones`, { titulo }, this.credenciales);
  }

  asociar(concurso: number, cancion: number) {
    return this.http.put(`${this.url}/concursos/${concurso}/canciones/${cancion}`, {}, this.credenciales);
  }

  desasociar(concurso: number, cancion: number) {
    return this.http.delete(`${this.url}/concursos/${concurso}/canciones/${cancion}`, this.credenciales);
  }

  eliminar(cancion: number) {
    return this.http.delete(`${this.url}/canciones/${cancion}`, this.credenciales);
  }

  cambiarEstado(pase: number, estado: 'abrir' | 'cerrar') {
    return this.http.post(`${this.url}/pases/${pase}/${estado}`, {}, this.credenciales);
  }

  comprobarVoto(pase: number) {
    return this.http.get<{ ya_voto: boolean }>(`${this.url}/pases/${pase}/voto`, this.credenciales);
  }

  votar(pase: number, papeleta: PapeletaPendiente) {
    return this.http.post(`${this.url}/pases/${pase}/votos`, papeleta, this.credenciales);
  }

  resultados(pase: number) {
    return this.http.get<{ resultados: Resultado[] }>(`${this.url}/pases/${pase}/resultados`);
  }
}
