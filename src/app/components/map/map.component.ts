import { 
  Component, 
  OnInit, 
  OnDestroy, 
  ElementRef, 
  ViewChild, 
  Input,
  Output,
  EventEmitter,
  ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil, distinctUntilChanged, debounceTime } from 'rxjs';

// OpenLayers imports
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import ImageLayer from 'ol/layer/Image';
import VectorLayer from 'ol/layer/Vector';
import { OSM, XYZ, TileWMS, ImageWMS, Vector as VectorSource } from 'ol/source';
import { fromLonLat, transformExtent, get as getProjection } from 'ol/proj';
import { defaults as defaultControls, Control, Attribution, Zoom, ScaleLine, MousePosition, FullScreen, OverviewMap } from 'ol/control';
import { defaults as defaultInteractions, Select, Modify, Draw } from 'ol/interaction';
import { click, pointerMove } from 'ol/events/condition';
import { Style, Fill, Stroke, Circle } from 'ol/style';
import { GeoJSON } from 'ol/format';
import { Extent } from 'ol/extent';

import { Layer, LayerType, LayerSource, MapConfig } from '../../models/layer.model';
import { ConfigService } from '../../services/config/config.service';
import { GeoServerService } from '../../services/geoserver/geoserver.service';
import { ArcGISService } from '../../services/arcgis/arcgis.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-map',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="map-container">
      <div #mapElement class="map-element" [style.cursor]="cursor"></div>
      
      <!-- Map loading indicator -->
      <div *ngIf="loading" class="map-loading">
        <div class="loading-spinner"></div>
        <span>Cargando mapa...</span>
      </div>
      
      <!-- Map controls overlay -->
      <div class="map-controls-overlay">
        <div class="map-info" *ngIf="showMapInfo">
          <div class="coordinate-display">
            <span>{{ currentCoordinates }}</span>
          </div>
          <div class="scale-display">
            <span>Escala: 1:{{ currentScale | number }}</span>
          </div>
          <div class="zoom-display">
            <span>Zoom: {{ currentZoom }}</span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .map-container {
      position: relative;
      width: 100%;
      height: 100%;
      overflow: hidden;
    }

    .map-element {
      width: 100%;
      height: 100%;
    }

    .map-loading {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: rgba(255, 255, 255, 0.9);
      padding: 20px;
      border-radius: 8px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      z-index: 1000;
    }

    .loading-spinner {
      width: 24px;
      height: 24px;
      border: 3px solid #f3f3f3;
      border-top: 3px solid #3498db;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .map-controls-overlay {
      position: absolute;
      top: 10px;
      right: 10px;
      pointer-events: none;
      z-index: 100;
    }

    .map-info {
      background: rgba(255, 255, 255, 0.9);
      padding: 8px 12px;
      border-radius: 4px;
      font-size: 12px;
      min-width: 200px;
    }

    .coordinate-display,
    .scale-display,
    .zoom-display {
      margin: 2px 0;
    }

    /* OpenLayers control customization */
    :host ::ng-deep .ol-control {
      background-color: rgba(255, 255, 255, 0.9);
      border-radius: 4px;
    }

    :host ::ng-deep .ol-control button {
      background-color: rgba(255, 255, 255, 0.9);
      border: none;
      border-radius: 2px;
      font-size: 14px;
      font-weight: bold;
      color: #333;
      cursor: pointer;
    }

    :host ::ng-deep .ol-control button:hover {
      background-color: rgba(255, 255, 255, 1);
    }

    :host ::ng-deep .ol-zoom {
      top: 0.5em;
      left: 0.5em;
    }

    :host ::ng-deep .ol-attribution {
      bottom: 0.5em;
      right: 0.5em;
    }

    :host ::ng-deep .ol-scale-line {
      bottom: 0.5em;
      left: 0.5em;
    }

    :host ::ng-deep .ol-mouse-position {
      top: 0.5em;
      right: 0.5em;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MapComponent implements OnInit, OnDestroy {
  @ViewChild('mapElement', { static: true }) mapElement!: ElementRef;
  
  @Input() config: MapConfig | null = null;
  @Input() showMapInfo = true;
  @Input() enableInteractions = true;
  
  @Output() mapReady = new EventEmitter<Map>();
  @Output() layerClick = new EventEmitter<any>();
  @Output() mapMove = new EventEmitter<any>();
  @Output() featureSelected = new EventEmitter<any>();

  // Map instance and state
  map!: Map;
  loading = true;
  cursor = 'default';
  
  // Map info display
  currentCoordinates = '';
  currentScale = 0;
  currentZoom = 0;

  // Layer management
  private layerCache: { [key: string]: any } = {};
  private olLayers: { [key: string]: any } = {};

  // Component lifecycle
  private destroy$ = new Subject<void>();

  constructor(
    private configService: ConfigService,
    private geoServerService: GeoServerService,
    private arcgisService: ArcGISService
  ) {}

  ngOnInit(): void {
    this.initializeMap();
    this.setupConfigSubscription();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    
    if (this.map) {
      this.map.setTarget(undefined);
    }
  }

  /**
   * Initialize the OpenLayers map
   */
  private initializeMap(): void {
    const defaultConfig = this.config || this.getDefaultMapConfig();
    
    // Create map controls
    const controls = this.createMapControls(defaultConfig.controls);
    
    // Create map interactions
    const interactions = this.createMapInteractions();

    // Create map view
    const view = new View({
      center: fromLonLat(defaultConfig.center),
      zoom: defaultConfig.zoom,
      projection: defaultConfig.projection || 'EPSG:3857',
      minZoom: environment.map.minZoom,
      maxZoom: environment.map.maxZoom
    });

    // Initialize map
    this.map = new Map({
      target: this.mapElement.nativeElement,
      controls,
      interactions,
      view
    });

    // Setup event listeners
    this.setupMapEventListeners();
    
    // Load initial layers
    this.loadLayers(defaultConfig);
    
    // Map is ready
    this.loading = false;
    this.mapReady.emit(this.map);
  }

  /**
   * Setup configuration subscription
   */
  private setupConfigSubscription(): void {
    this.configService.currentConfig$
      .pipe(
        takeUntil(this.destroy$),
        distinctUntilChanged()
      )
      .subscribe(config => {
        if (config && this.map) {
          this.updateMapFromConfig(config);
        }
      });
  }

  /**
   * Create map controls based on configuration
   */
  private createMapControls(controlsConfig?: any): Control[] {
    const controls: Control[] = [];

    if (controlsConfig?.zoom !== false) {
      controls.push(new Zoom());
    }

    if (controlsConfig?.attribution !== false) {
      controls.push(new Attribution({
        collapsible: true
      }));
    }

    if (controlsConfig?.scaleLine) {
      controls.push(new ScaleLine({
        units: 'metric'
      }));
    }

    if (controlsConfig?.mousePosition) {
      controls.push(new MousePosition({
        coordinateFormat: (coord) => {
          if (coord) {
            return `${coord[0].toFixed(6)}, ${coord[1].toFixed(6)}`;
          }
          return '';
        },
        projection: 'EPSG:4326'
      }));
    }

    if (controlsConfig?.fullScreen) {
      controls.push(new FullScreen());
    }

    if (controlsConfig?.overviewMap) {
      controls.push(new OverviewMap({
        layers: [
          new TileLayer({
            source: new OSM()
          })
        ],
        collapsed: true
      }));
    }

    return controls;
  }

  /**
   * Create map interactions
   */
  private createMapInteractions(): any[] {
    const interactions = defaultInteractions();

    if (this.enableInteractions) {
      // Add selection interaction
      const selectInteraction = new Select({
        condition: click,
        style: new Style({
          fill: new Fill({
            color: 'rgba(255, 255, 255, 0.2)'
          }),
          stroke: new Stroke({
            color: '#ffcc33',
            width: 2
          }),
          image: new Circle({
            radius: 7,
            fill: new Fill({
              color: '#ffcc33'
            })
          })
        })
      });

      selectInteraction.on('select', (event) => {
        this.featureSelected.emit(event);
      });

      interactions.extend([selectInteraction]);
    }

    return interactions.getArray();
  }

  /**
   * Setup map event listeners
   */
  private setupMapEventListeners(): void {
    // View change events
    this.map.getView().on('change:center', () => {
      this.updateMapInfo();
      this.emitMapMove();
    });

    this.map.getView().on('change:resolution', () => {
      this.updateMapInfo();
      this.emitMapMove();
    });

    // Click events
    this.map.on('click', (event) => {
      this.handleMapClick(event);
    });

    // Pointer move events
    this.map.on('pointermove', (event) => {
      this.handlePointerMove(event);
    });

    // Loading events
    this.map.on('loadstart', () => {
      this.loading = true;
    });

    this.map.on('loadend', () => {
      this.loading = false;
    });
  }

  /**
   * Handle map click events
   */
  private handleMapClick(event: any): void {
    const features: any[] = [];
    
    this.map.forEachFeatureAtPixel(event.pixel, (feature, layer) => {
      features.push({
        feature,
        layer,
        coordinate: event.coordinate
      });
    });

    if (features.length > 0) {
      this.layerClick.emit({
        features,
        coordinate: event.coordinate,
        pixel: event.pixel
      });
    }
  }

  /**
   * Handle pointer move events
   */
  private handlePointerMove(event: any): void {
    const hasFeature = this.map.hasFeatureAtPixel(event.pixel);
    this.cursor = hasFeature ? 'pointer' : 'default';
  }

  /**
   * Update map information display
   */
  private updateMapInfo(): void {
    const view = this.map.getView();
    const center = view.getCenter();
    const zoom = view.getZoom();
    const resolution = view.getResolution();

    if (center && zoom !== undefined && resolution !== undefined) {
      // Convert coordinates to lat/lon
      const lonLat = this.transformCoordinate(center, 'EPSG:4326');
      this.currentCoordinates = `${lonLat[1].toFixed(6)}, ${lonLat[0].toFixed(6)}`;
      
      this.currentZoom = Math.round(zoom);
      this.currentScale = Math.round(this.getScaleFromResolution(resolution));
    }
  }

  /**
   * Emit map move event
   */
  private emitMapMove(): void {
    const view = this.map.getView();
    this.mapMove.emit({
      center: view.getCenter(),
      zoom: view.getZoom(),
      extent: view.calculateExtent(),
      resolution: view.getResolution()
    });
  }

  /**
   * Load layers from configuration
   */
  private loadLayers(config: MapConfig): void {
    // Clear existing layers (except base map)
    this.clearLayers();

    // Load base layers
    config.baseLayers.forEach(layer => {
      if (layer.visible) {
        this.addLayer(layer);
      }
    });

    // Load overlay layers
    config.overlayLayers.forEach(group => {
      group.layers.forEach(layer => {
        if (layer.visible) {
          this.addLayer(layer);
        }
      });
    });
  }

  /**
   * Add layer to map
   */
  private addLayer(layerConfig: Layer): void {
    if (this.olLayers[layerConfig.id]) {
      return; // Layer already exists
    }

    let olLayer: any;

    switch (layerConfig.type) {
      case LayerType.WMS:
        olLayer = this.createWMSLayer(layerConfig);
        break;
      case LayerType.WMTS:
        olLayer = this.createWMTSLayer(layerConfig);
        break;
      case LayerType.XYZ:
        olLayer = this.createXYZLayer(layerConfig);
        break;
      case LayerType.VECTOR:
        olLayer = this.createVectorLayer(layerConfig);
        break;
      default:
        console.warn(`Unsupported layer type: ${layerConfig.type}`);
        return;
    }

    if (olLayer) {
      olLayer.setOpacity(layerConfig.opacity);
      olLayer.setZIndex(layerConfig.zIndex);
      olLayer.set('layerId', layerConfig.id);
      olLayer.set('layerConfig', layerConfig);

      this.map.addLayer(olLayer);
      this.olLayers[layerConfig.id] = olLayer;
    }
  }

  /**
   * Create WMS layer
   */
  private createWMSLayer(layerConfig: Layer): any {
    let source: any;

    if (layerConfig.source === LayerSource.GEOSERVER) {
      source = new ImageWMS({
        url: `${environment.geoserver.baseUrl}/${environment.geoserver.workspace}/wms`,
        params: {
          'LAYERS': layerConfig.params?.['layers'] || layerConfig.name,
          'FORMAT': layerConfig.params?.['format'] || 'image/png',
          'TRANSPARENT': layerConfig.params?.['transparent'] !== false,
          'VERSION': layerConfig.params?.['version'] || '1.3.0'
        },
        serverType: 'geoserver'
      });
    } else if (layerConfig.source === LayerSource.ARCGIS) {
      // ArcGIS as WMS-like service
      source = new ImageWMS({
        url: `${layerConfig.params?.['serviceUrl']}/export`,
        params: {
          'LAYERS': `show:${layerConfig.params?.['layerId']}`,
          'FORMAT': layerConfig.params?.['format'] || 'png32',
          'TRANSPARENT': layerConfig.params?.['transparent'] !== false,
          'BBOXSR': layerConfig.params?.['bboxSR'] || 4326,
          'IMAGESR': layerConfig.params?.['imageSR'] || 4326
        }
      });
    }

    return source ? new ImageLayer({ source }) : null;
  }

  /**
   * Create WMTS layer
   */
  private createWMTSLayer(layerConfig: Layer): any {
    // WMTS implementation would go here
    console.warn('WMTS layer type not yet implemented');
    return null;
  }

  /**
   * Create XYZ layer
   */
  private createXYZLayer(layerConfig: Layer): any {
    let source: any;

    if (layerConfig.source === LayerSource.OSM) {
      source = new OSM();
    } else if (layerConfig.params?.['url']) {
      source = new XYZ({
        url: layerConfig.params['url']
      });
    }

    return source ? new TileLayer({ source }) : null;
  }

  /**
   * Create vector layer
   */
  private createVectorLayer(layerConfig: Layer): any {
    const source = new VectorSource();
    
    // Load vector data if provided
    if (layerConfig.params?.['data']) {
      const format = new GeoJSON();
      const features = format.readFeatures(layerConfig.params['data'], {
        dataProjection: layerConfig.projection || 'EPSG:4326',
        featureProjection: this.map.getView().getProjection()
      });
      source.addFeatures(features as any);
    }

    return new VectorLayer({
      source,
      style: this.createVectorStyle(layerConfig)
    });
  }

  /**
   * Create vector layer style
   */
  private createVectorStyle(layerConfig: Layer): Style {
    return new Style({
      fill: new Fill({
        color: 'rgba(255, 255, 255, 0.2)'
      }),
      stroke: new Stroke({
        color: '#319FD3',
        width: 1
      }),
      image: new Circle({
        radius: 5,
        fill: new Fill({
          color: '#319FD3'
        })
      })
    });
  }

  /**
   * Remove layer from map
   */
  removeLayer(layerId: string): void {
    const olLayer = this.olLayers[layerId];
    if (olLayer) {
      this.map.removeLayer(olLayer);
      delete this.olLayers[layerId];
    }
  }

  /**
   * Update layer visibility
   */
  updateLayerVisibility(layerId: string, visible: boolean): void {
    const olLayer = this.olLayers[layerId];
    if (olLayer) {
      olLayer.setVisible(visible);
    } else if (visible) {
      // Layer is not loaded, need to add it
      const config = this.configService.getCurrentConfig();
      if (config) {
        const layer = this.findLayerInConfig(config, layerId);
        if (layer) {
          this.addLayer(layer);
        }
      }
    }
  }

  /**
   * Update layer opacity
   */
  updateLayerOpacity(layerId: string, opacity: number): void {
    const olLayer = this.olLayers[layerId];
    if (olLayer) {
      olLayer.setOpacity(opacity);
    }
  }

  /**
   * Clear all layers except base map
   */
  private clearLayers(): void {
    const layersToRemove = Object.keys(this.olLayers);
    layersToRemove.forEach((layerId: string) => {
      this.removeLayer(layerId);
    });
  }

  /**
   * Update map from configuration
   */
  private updateMapFromConfig(config: MapConfig): void {
    // Update view if needed
    const view = this.map.getView();
    const currentCenter = view.getCenter();
    const currentZoom = view.getZoom();
    const newCenter = fromLonLat(config.center);

    if (!currentCenter || 
        Math.abs(currentCenter[0] - newCenter[0]) > 1000 ||
        Math.abs(currentCenter[1] - newCenter[1]) > 1000 ||
        Math.abs((currentZoom || 0) - config.zoom) > 1) {
      view.animate({
        center: newCenter,
        zoom: config.zoom,
        duration: 1000
      });
    }

    // Update layers
    this.loadLayers(config);
  }

  /**
   * Find layer in configuration
   */
  private findLayerInConfig(config: MapConfig, layerId: string): Layer | undefined {
    // Search in base layers
    let layer = config.baseLayers.find(l => l.id === layerId);
    if (layer) return layer;

    // Search in overlay layers
    for (const group of config.overlayLayers) {
      layer = group.layers.find(l => l.id === layerId);
      if (layer) return layer;
    }

    return undefined;
  }

  /**
   * Transform coordinate between projections
   */
  private transformCoordinate(coordinate: number[], targetProjection: string): number[] {
    const sourceProjection = this.map.getView().getProjection();
    return this.transformCoordinate(coordinate, targetProjection);
  }

  /**
   * Get scale from resolution
   */
  private getScaleFromResolution(resolution: number): number {
    const dpi = 96;
    const mpu = getProjection('EPSG:3857')?.getMetersPerUnit() || 1;
    return resolution * mpu * 39.37 * dpi;
  }

  /**
   * Get default map configuration
   */
  private getDefaultMapConfig(): MapConfig {
    return {
      id: 'default',
      name: 'default',
      title: 'Default Map',
      center: environment.map.defaultCenter,
      zoom: environment.map.defaultZoom,
      projection: 'EPSG:3857',
      baseLayers: [
        {
          id: 'osm',
          name: 'osm',
          title: 'OpenStreetMap',
          type: LayerType.XYZ,
          source: LayerSource.OSM,
          visible: true,
          opacity: 1,
          zIndex: 0
        }
      ],
      overlayLayers: [],
      controls: {
        zoom: true,
        attribution: true,
        scaleLine: true,
        mousePosition: true,
        fullScreen: true,
        overviewMap: false
      }
    };
  }

  // Public API methods

  /**
   * Zoom to extent
   */
  zoomToExtent(extent: Extent, options?: any): void {
    this.map.getView().fit(extent, {
      padding: [20, 20, 20, 20],
      duration: 1000,
      ...options
    });
  }

  /**
   * Zoom to layer
   */
  zoomToLayer(layerId: string): void {
    const layer = this.olLayers[layerId];
    if (layer && layer.getSource && typeof layer.getSource().getExtent === 'function') {
      const extent = layer.getSource().getExtent();
      if (extent) {
        this.zoomToExtent(extent);
      }
    }
  }

  /**
   * Get current map extent
   */
  getCurrentExtent(): Extent {
    return this.map.getView().calculateExtent();
  }

  /**
   * Get map instance
   */
  getMap(): Map {
    return this.map;
  }
}