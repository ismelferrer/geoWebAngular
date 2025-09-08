import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { MapConfig, Layer, LayerGroup } from '../../models/layer.model';

@Injectable({
  providedIn: 'root'
})
export class ConfigService {
  private currentConfigSubject = new BehaviorSubject<MapConfig | null>(null);
  public currentConfig$ = this.currentConfigSubject.asObservable();

  private availableConfigsSubject = new BehaviorSubject<MapConfig[]>([]);
  public availableConfigs$ = this.availableConfigsSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadDefaultConfigs();
  }

  /**
   * Load available map configurations
   */
  loadConfigs(): Observable<MapConfig[]> {
    return this.http.get<MapConfig[]>('assets/config/map-configs.json').pipe(
      map(configs => {
        this.availableConfigsSubject.next(configs);
        return configs;
      }),
      catchError(error => {
        console.error('Error loading configurations:', error);
        return of(this.getDefaultConfigs());
      })
    );
  }

  /**
   * Load a specific configuration by ID
   */
  loadConfig(configId: string): Observable<MapConfig | null> {
    const configs = this.availableConfigsSubject.value;
    const config = configs.find(c => c.id === configId);
    
    if (config) {
      this.currentConfigSubject.next(config);
      return of(config);
    }

    return this.http.get<MapConfig>(`assets/config/${configId}.json`).pipe(
      map(config => {
        this.currentConfigSubject.next(config);
        return config;
      }),
      catchError(error => {
        console.error(`Error loading configuration ${configId}:`, error);
        return of(null);
      })
    );
  }

  /**
   * Save current configuration
   */
  saveConfig(config: MapConfig): Observable<boolean> {
    // In a real application, this would save to a backend
    // For now, we'll just update the current configuration
    this.currentConfigSubject.next(config);
    
    // Update in available configs
    const configs = this.availableConfigsSubject.value;
    const index = configs.findIndex(c => c.id === config.id);
    
    if (index >= 0) {
      configs[index] = config;
    } else {
      configs.push(config);
    }
    
    this.availableConfigsSubject.next([...configs]);
    
    return of(true);
  }

  /**
   * Get current configuration
   */
  getCurrentConfig(): MapConfig | null {
    return this.currentConfigSubject.value;
  }

  /**
   * Update layer visibility
   */
  updateLayerVisibility(layerId: string, visible: boolean): void {
    const config = this.currentConfigSubject.value;
    if (!config) return;

    // Update in overlay layers
    config.overlayLayers.forEach(group => {
      const layer = group.layers.find(l => l.id === layerId);
      if (layer) {
        layer.visible = visible;
      }
    });

    // Update in base layers
    const baseLayer = config.baseLayers.find(l => l.id === layerId);
    if (baseLayer) {
      baseLayer.visible = visible;
    }

    this.currentConfigSubject.next({ ...config });
  }

  /**
   * Update layer opacity
   */
  updateLayerOpacity(layerId: string, opacity: number): void {
    const config = this.currentConfigSubject.value;
    if (!config) return;

    // Update in overlay layers
    config.overlayLayers.forEach(group => {
      const layer = group.layers.find(l => l.id === layerId);
      if (layer) {
        layer.opacity = opacity;
      }
    });

    // Update in base layers
    const baseLayer = config.baseLayers.find(l => l.id === layerId);
    if (baseLayer) {
      baseLayer.opacity = opacity;
    }

    this.currentConfigSubject.next({ ...config });
  }

  /**
   * Update layer z-index
   */
  updateLayerZIndex(layerId: string, zIndex: number): void {
    const config = this.currentConfigSubject.value;
    if (!config) return;

    config.overlayLayers.forEach(group => {
      const layer = group.layers.find(l => l.id === layerId);
      if (layer) {
        layer.zIndex = zIndex;
      }
    });

    this.currentConfigSubject.next({ ...config });
  }

  /**
   * Add new layer to configuration
   */
  addLayer(layer: Layer, groupId?: string): void {
    const config = this.currentConfigSubject.value;
    if (!config) return;

    if (groupId) {
      const group = config.overlayLayers.find(g => g.id === groupId);
      if (group) {
        group.layers.push(layer);
      }
    } else {
      // Create a default group if none specified
      let defaultGroup = config.overlayLayers.find(g => g.id === 'default');
      if (!defaultGroup) {
        defaultGroup = {
          id: 'default',
          name: 'default',
          title: 'Capas Personalizadas',
          expanded: true,
          layers: []
        };
        config.overlayLayers.push(defaultGroup);
      }
      defaultGroup.layers.push(layer);
    }

    this.currentConfigSubject.next({ ...config });
  }

  /**
   * Remove layer from configuration
   */
  removeLayer(layerId: string): void {
    const config = this.currentConfigSubject.value;
    if (!config) return;

    config.overlayLayers.forEach(group => {
      group.layers = group.layers.filter(l => l.id !== layerId);
    });

    config.baseLayers = config.baseLayers.filter(l => l.id !== layerId);

    this.currentConfigSubject.next({ ...config });
  }

  /**
   * Load default configurations
   */
  private loadDefaultConfigs(): void {
    this.loadConfigs().subscribe();
  }

  /**
   * Get default configurations if loading from assets fails
   */
  private getDefaultConfigs(): MapConfig[] {
    return [
      {
        id: 'default',
        name: 'default',
        title: 'Configuración por Defecto',
        description: 'Configuración básica con capas de ejemplo',
        center: [-74.006, 40.7128],
        zoom: 10,
        projection: 'EPSG:3857',
        baseLayers: [
          {
            id: 'osm',
            name: 'osm',
            title: 'OpenStreetMap',
            type: 'xyz' as any,
            source: 'osm' as any,
            visible: true,
            opacity: 1,
            zIndex: 0,
            params: {
              url: 'https://{a-c}.tile.openstreetmap.org/{z}/{x}/{y}.png'
            }
          }
        ],
        overlayLayers: [
          {
            id: 'geoserver-layers',
            name: 'geoserver-layers',
            title: 'Capas GeoServer',
            expanded: true,
            layers: []
          },
          {
            id: 'arcgis-layers',
            name: 'arcgis-layers',
            title: 'Capas ArcGIS',
            expanded: true,
            layers: []
          }
        ],
        controls: {
          zoom: true,
          attribution: true,
          scaleLine: true,
          mousePosition: true,
          fullScreen: true,
          overviewMap: false
        }
      }
    ];
  }
}