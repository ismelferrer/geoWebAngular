import { Component, AfterViewInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import Map from 'ol/Map';
import View from 'ol/View';
import { defaults as defaultControls, ScaleLine, FullScreen, ZoomSlider, Attribution } from 'ol/control';
import { fromLonLat } from 'ol/proj';
import { ConfigService } from '../../core/services/config.service';
import { LayerFactoryService } from '../../core/services/layer-factory.service';
import { LayerConfig } from '../../core/models/layer-config';
import { MapStateService } from '../../core/services/map-state.service';

@Component({
  selector: 'app-map',
  standalone: true,
  templateUrl: './map.component.html',
  styleUrls: ['./map.component.scss']
})
export class MapComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapEl', { static: true }) mapEl!: ElementRef<HTMLDivElement>;
  map?: Map;

  constructor(private cfg: ConfigService, private factory: LayerFactoryService, private mapState: MapStateService) {}

  async ngAfterViewInit(): Promise<void> {
    await this.cfg.load();
    const layers = this.cfg.getLayers().map((c: LayerConfig) => this.factory.createLayer(c));
    this.map = new Map({
      target: this.mapEl.nativeElement,
      layers,
      view: new View({ center: fromLonLat([0, 0]), zoom: 2 }),
      controls: defaultControls().extend([new ScaleLine(), new FullScreen(), new ZoomSlider(), new Attribution()])
    });
    this.mapState.setLayers(layers);
  }

  ngOnDestroy(): void {
    this.map?.setTarget(undefined as any);
  }
}
