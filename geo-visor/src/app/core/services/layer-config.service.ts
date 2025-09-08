import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { AnyLayerConfig } from '../models/layer-config';

@Injectable({ providedIn: 'root' })
export class LayerConfigService {
  constructor(private httpClient: HttpClient) {}

  loadLayerConfigs(): Observable<AnyLayerConfig[]> {
    return this.httpClient.get<AnyLayerConfig[]>('assets/layers.json').pipe(
      map(list => list ?? []),
      catchError(() => of([]))
    );
  }
}

