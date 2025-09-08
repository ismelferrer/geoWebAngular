import { Component, ElementRef, OnDestroy, AfterViewInit, ViewChild } from '@angular/core';
import { MapService } from '../../core/services/map.service';

@Component({
  selector: 'app-map-view',
  standalone: true,
  imports: [],
  template: `
    <div class="map-wrapper">
      <div #mapContainer class="map-container"></div>
    </div>
  `,
  styles: `
    .map-wrapper { width: 100%; height: 100%; position: relative; }
    .map-container { width: 100%; height: 100%; }
  `
})
export class MapViewComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapContainer', { static: true }) mapContainerRef!: ElementRef<HTMLDivElement>;

  constructor(private mapService: MapService) {}

  ngAfterViewInit(): void {
    this.mapService.init(this.mapContainerRef.nativeElement);
  }

  ngOnDestroy(): void {
    this.mapService.getMap()?.setTarget(undefined);
  }
}
