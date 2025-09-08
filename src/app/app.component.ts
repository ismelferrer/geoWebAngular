import { Component, OnInit, ViewChild, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { Subject, takeUntil } from 'rxjs';

import { MapComponent } from './components/map/map.component';
import { LayerPanelComponent } from './components/layer-panel/layer-panel.component';
import { NavigationToolsComponent } from './components/navigation-tools/navigation-tools.component';
import { TemporalControlComponent } from './components/temporal-control/temporal-control.component';

import { ConfigService } from './services/config/config.service';
import { GeoServerService } from './services/geoserver/geoserver.service';
import { ArcGISService } from './services/arcgis/arcgis.service';
import { MapConfig, Layer } from './models/layer.model';

import Map from 'ol/Map';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    MatToolbarModule,
    MatSidenavModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatSnackBarModule,
    MapComponent,
    LayerPanelComponent,
    NavigationToolsComponent,
    TemporalControlComponent
  ],
  template: `
    <div class="app-container">
      <!-- Header Toolbar -->
      <mat-toolbar color="primary" class="app-toolbar">
        <button mat-icon-button 
                (click)="toggleSidenav()"
                matTooltip="Alternar panel lateral">
          <mat-icon>menu</mat-icon>
        </button>
        
        <span class="app-title">Geospatial Viewer</span>
        
        <div class="toolbar-spacer"></div>
        
        <!-- Connection Status -->
        <div class="connection-status">
          <mat-icon [class]="geoserverConnected ? 'connected' : 'disconnected'"
                    [matTooltip]="geoserverConnected ? 'GeoServer conectado' : 'GeoServer desconectado'">
            {{ geoserverConnected ? 'cloud_done' : 'cloud_off' }}
          </mat-icon>
          
          <mat-icon [class]="arcgisConnected ? 'connected' : 'disconnected'"
                    [matTooltip]="arcgisConnected ? 'ArcGIS conectado' : 'ArcGIS desconectado'">
            {{ arcgisConnected ? 'public' : 'public_off' }}
          </mat-icon>
        </div>

        <!-- Help and Settings -->
        <button mat-icon-button 
                matTooltip="Ayuda">
          <mat-icon>help</mat-icon>
        </button>
        
        <button mat-icon-button 
                matTooltip="Configuración">
          <mat-icon>settings</mat-icon>
        </button>
      </mat-toolbar>

      <!-- Main Content Area -->
      <mat-sidenav-container class="app-sidenav-container">
        
        <!-- Left Sidebar -->
        <mat-sidenav 
          #sidenav 
          mode="side" 
          opened="true" 
          class="app-sidenav"
          [fixedInViewport]="true"
          [fixedTopGap]="64">
          
          <div class="sidenav-content">
            <!-- Layer Control Panel -->
            <app-layer-panel 
              [config]="currentConfig"
              (layerVisibilityChanged)="onLayerVisibilityChanged($event)"
              (layerOpacityChanged)="onLayerOpacityChanged($event)"
              (layerOrderChanged)="onLayerOrderChanged($event)"
              (zoomToLayerRequested)="onZoomToLayerRequested($event)"
              (layerRemoved)="onLayerRemoved($event)">
            </app-layer-panel>

            <!-- Temporal Control -->
            <app-temporal-control 
              [layers]="getVisibleLayers()"
              (timeChanged)="onTimeChanged($event)"
              (playbackStateChanged)="onPlaybackStateChanged($event)">
            </app-temporal-control>
          </div>
        </mat-sidenav>

        <!-- Map Content -->
        <mat-sidenav-content class="app-content">
          <div class="map-wrapper">
            <app-map 
              #mapComponent
              [config]="currentConfig"
              (mapReady)="onMapReady($event)"
              (layerClick)="onLayerClick($event)"
              (mapMove)="onMapMove($event)"
              (featureSelected)="onFeatureSelected($event)">
            </app-map>

            <!-- Floating Navigation Tools -->
            <div class="floating-tools" [class.collapsed]="!showNavigationTools">
              <button mat-mini-fab 
                      color="accent"
                      (click)="toggleNavigationTools()"
                      class="tools-toggle"
                      [matTooltip]="showNavigationTools ? 'Ocultar herramientas' : 'Mostrar herramientas'">
                <mat-icon>{{ showNavigationTools ? 'close' : 'navigation' }}</mat-icon>
              </button>

              <app-navigation-tools 
                *ngIf="showNavigationTools && map"
                [map]="map"
                (navigationChange)="onNavigationChange($event)"
                (measurementStarted)="onMeasurementStarted($event)"
                (measurementEnded)="onMeasurementEnded()">
              </app-navigation-tools>
            </div>

            <!-- Loading Overlay -->
            <div class="loading-overlay" *ngIf="loading">
              <div class="loading-content">
                <mat-icon class="loading-icon">hourglass_empty</mat-icon>
                <span>{{ loadingMessage }}</span>
              </div>
            </div>
          </div>
        </mat-sidenav-content>

      </mat-sidenav-container>
    </div>
  `,
  styles: [`
    .app-container {
      height: 100vh;
      display: flex;
      flex-direction: column;
    }

    .app-toolbar {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 1000;
      height: 64px;
    }

    .app-title {
      font-size: 20px;
      font-weight: 500;
    }

    .toolbar-spacer {
      flex: 1 1 auto;
    }

    .connection-status {
      display: flex;
      gap: 8px;
      margin-right: 16px;
    }

    .connection-status .connected {
      color: #4caf50;
    }

    .connection-status .disconnected {
      color: #f44336;
    }

    .app-sidenav-container {
      flex: 1;
      margin-top: 64px;
    }

    .app-sidenav {
      width: 350px;
      background: #fafafa;
      border-right: 1px solid #e0e0e0;
    }

    .sidenav-content {
      height: 100%;
      overflow-y: auto;
      padding: 16px;
    }

    .app-content {
      position: relative;
    }

    .map-wrapper {
      position: relative;
      height: 100%;
      width: 100%;
    }

    .floating-tools {
      position: absolute;
      top: 16px;
      right: 16px;
      z-index: 100;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 16px;
      transition: transform 0.3s ease;
    }

    .floating-tools.collapsed {
      transform: translateX(0);
    }

    .tools-toggle {
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
    }

    .loading-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(255, 255, 255, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }

    .loading-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      padding: 24px;
      background: white;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    }

    .loading-icon {
      font-size: 48px;
      color: #1976d2;
      animation: spin 2s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    /* Responsive design */
    @media (max-width: 768px) {
      .app-sidenav {
        width: 100%;
      }
      
      .floating-tools {
        position: fixed;
        top: 80px;
        right: 8px;
      }
    }
  `]
})
export class AppComponent implements OnInit, OnDestroy {
  @ViewChild('mapComponent') mapComponent!: MapComponent;
  @ViewChild('sidenav') sidenav!: any;

  // Application state
  currentConfig: MapConfig | null = null;
  map: Map | null = null;
  loading = false;
  loadingMessage = 'Cargando...';
  showNavigationTools = true;

  // Connection status
  geoserverConnected = false;
  arcgisConnected = false;

  private destroy$ = new Subject<void>();

  constructor(
    private configService: ConfigService,
    private geoServerService: GeoServerService,
    private arcgisService: ArcGISService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.initializeApplication();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Initialize the application
   */
  private initializeApplication(): void {
    this.loading = true;
    this.loadingMessage = 'Inicializando aplicación...';

    // Setup configuration subscription
    this.configService.currentConfig$
      .pipe(takeUntil(this.destroy$))
      .subscribe(config => {
        this.currentConfig = config;
      });

    // Load default configuration
    this.configService.loadConfigs().subscribe({
      next: (configs) => {
        if (configs.length > 0) {
          this.configService.loadConfig(configs[0].id).subscribe();
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading configurations:', error);
        this.snackBar.open('Error al cargar configuraciones', 'Cerrar', {
          duration: 5000
        });
        this.loading = false;
      }
    });

    // Test service connections
    this.testConnections();
  }

  /**
   * Test connections to external services
   */
  private testConnections(): void {
    // Test GeoServer connection
    this.geoServerService.testConnection().subscribe({
      next: (connected) => {
        this.geoserverConnected = connected;
        if (connected) {
          this.snackBar.open('GeoServer conectado exitosamente', 'Cerrar', {
            duration: 3000
          });
        }
      },
      error: (error) => {
        this.geoserverConnected = false;
        console.warn('GeoServer connection failed:', error);
      }
    });

    // Test ArcGIS connection (using a public service)
    this.arcgisService.testConnection('https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer').subscribe({
      next: (connected) => {
        this.arcgisConnected = connected;
        if (connected) {
          this.snackBar.open('ArcGIS conectado exitosamente', 'Cerrar', {
            duration: 3000
          });
        }
      },
      error: (error) => {
        this.arcgisConnected = false;
        console.warn('ArcGIS connection failed:', error);
      }
    });
  }

  /**
   * Toggle sidebar
   */
  toggleSidenav(): void {
    this.sidenav.toggle();
  }

  /**
   * Toggle navigation tools
   */
  toggleNavigationTools(): void {
    this.showNavigationTools = !this.showNavigationTools;
  }

  /**
   * Handle map ready event
   */
  onMapReady(map: Map): void {
    this.map = map;
    console.log('Map initialized successfully');
  }

  /**
   * Handle layer visibility change
   */
  onLayerVisibilityChanged(event: {layer: Layer, visible: boolean}): void {
    if (this.mapComponent) {
      this.mapComponent.updateLayerVisibility(event.layer.id, event.visible);
    }
  }

  /**
   * Handle layer opacity change
   */
  onLayerOpacityChanged(event: {layer: Layer, opacity: number}): void {
    if (this.mapComponent) {
      this.mapComponent.updateLayerOpacity(event.layer.id, event.opacity);
    }
  }

  /**
   * Handle layer order change
   */
  onLayerOrderChanged(event: {layer: Layer, zIndex: number}): void {
    // Layer order is handled by the map component automatically
    console.log('Layer order changed:', event);
  }

  /**
   * Handle zoom to layer request
   */
  onZoomToLayerRequested(layer: Layer): void {
    if (this.mapComponent && layer.extent) {
      this.mapComponent.zoomToExtent(layer.extent);
    }
  }

  /**
   * Handle layer removal
   */
  onLayerRemoved(layer: Layer): void {
    if (this.mapComponent) {
      this.mapComponent.removeLayer(layer.id);
    }
  }

  /**
   * Handle layer click
   */
  onLayerClick(event: any): void {
    console.log('Layer clicked:', event);
    // TODO: Implement feature info popup
  }

  /**
   * Handle map move
   */
  onMapMove(event: any): void {
    // Update URL or save view state if needed
    console.log('Map moved:', event);
  }

  /**
   * Handle feature selection
   */
  onFeatureSelected(event: any): void {
    console.log('Feature selected:', event);
    // TODO: Show feature details panel
  }

  /**
   * Handle navigation change
   */
  onNavigationChange(event: any): void {
    console.log('Navigation changed:', event);
    // Update status display or save state
  }

  /**
   * Handle measurement started
   */
  onMeasurementStarted(mode: string): void {
    console.log('Measurement started:', mode);
    this.snackBar.open(`Medición de ${mode} iniciada`, 'Cerrar', {
      duration: 2000
    });
  }

  /**
   * Handle measurement ended
   */
  onMeasurementEnded(): void {
    console.log('Measurement ended');
    this.snackBar.open('Medición finalizada', 'Cerrar', {
      duration: 2000
    });
  }

  /**
   * Handle time change from temporal control
   */
  onTimeChanged(event: {layer: Layer, time: Date}): void {
    console.log('Time changed:', event);
    
    // Update layer time parameter
    if (event.layer.temporal) {
      event.layer.temporal.currentTime = event.time;
      
      // Refresh layer with new time
      if (this.mapComponent) {
        this.mapComponent.updateLayerVisibility(event.layer.id, false);
        setTimeout(() => {
          this.mapComponent?.updateLayerVisibility(event.layer.id, true);
        }, 100);
      }
    }
  }

  /**
   * Handle playback state change
   */
  onPlaybackStateChanged(isPlaying: boolean): void {
    console.log('Playback state changed:', isPlaying);
    if (isPlaying) {
      this.snackBar.open('Reproducción temporal iniciada', 'Cerrar', {
        duration: 2000
      });
    }
  }

  /**
   * Get visible layers for temporal control
   */
  getVisibleLayers(): Layer[] {
    if (!this.currentConfig) return [];
    
    const visibleLayers: Layer[] = [];
    
    // Add visible base layers
    visibleLayers.push(...this.currentConfig.baseLayers.filter(layer => layer.visible));
    
    // Add visible overlay layers
    this.currentConfig.overlayLayers.forEach(group => {
      visibleLayers.push(...group.layers.filter(layer => layer.visible));
    });
    
    return visibleLayers;
  }
}