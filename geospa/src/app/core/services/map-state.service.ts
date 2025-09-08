import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Layer } from 'ol/layer';

@Injectable({ providedIn: 'root' })
export class MapStateService {
  private layersSubject = new BehaviorSubject<Layer[]>([]);
  readonly layers$ = this.layersSubject.asObservable();

  setLayers(layers: Layer[]): void {
    this.layersSubject.next(layers);
  }

  getLayers(): Layer[] {
    return this.layersSubject.getValue();
  }
}
