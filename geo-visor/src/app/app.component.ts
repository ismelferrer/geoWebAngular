import { Component, ViewChild, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MapViewComponent } from './features/map-view/map-view.component';
import { LayerPanelComponent } from './features/layer-panel/layer-panel.component';
import { MapService } from './core/services/map.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, MapViewComponent, LayerPanelComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'geo-visor';

  @ViewChild(MapViewComponent) mapView?: MapViewComponent;
  private mapService = inject(MapService);

  onBasemapVisibilityChange(visible: boolean) {
    this.mapService.setBasemapVisibility(visible);
  }

  onBasemapOpacityChange(opacity: number) {
    this.mapService.setBasemapOpacity(opacity);
  }
}
