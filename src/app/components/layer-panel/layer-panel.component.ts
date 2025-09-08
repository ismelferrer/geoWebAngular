import { 
  Component, 
  OnInit, 
  OnDestroy, 
  Input,
  Output,
  EventEmitter,
  ChangeDetectionStrategy,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSliderModule } from '@angular/material/slider';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Subject, takeUntil } from 'rxjs';

import { Layer, LayerGroup, MapConfig } from '../../models/layer.model';
import { ConfigService } from '../../services/config/config.service';
import { GeoServerService } from '../../services/geoserver/geoserver.service';
import { ArcGISService } from '../../services/arcgis/arcgis.service';

@Component({
  selector: 'app-layer-panel',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatExpansionModule,
    MatCheckboxModule,
    MatSliderModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatMenuModule,
    MatDialogModule,
    MatSnackBarModule,
    MatProgressSpinnerModule
  ],
  template: `
    <div class="layer-panel">
      <div class="panel-header">
        <h3>Control de Capas</h3>
        <div class="header-actions">
          <button mat-icon-button 
                  [matMenuTriggerFor]="addLayerMenu"
                  matTooltip="Agregar capa">
            <mat-icon>add</mat-icon>
          </button>
          <button mat-icon-button 
                  (click)="refreshLayers()"
                  [disabled]="loading"
                  matTooltip="Actualizar capas">
            <mat-icon>refresh</mat-icon>
          </button>
        </div>
      </div>

      <!-- Loading indicator -->
      <div *ngIf="loading" class="loading-container">
        <mat-spinner diameter="30"></mat-spinner>
        <span>Cargando capas...</span>
      </div>

      <!-- Base Layers -->
      <mat-expansion-panel class="layer-group" expanded="false">
        <mat-expansion-panel-header>
          <mat-panel-title>
            <mat-icon>map</mat-icon>
            Mapas Base
          </mat-panel-title>
        </mat-expansion-panel-header>
        
        <div class="layer-list">
          <div *ngFor="let layer of baseLayers; trackBy: trackByLayerId" 
               class="layer-item base-layer">
            <mat-checkbox 
              [(ngModel)]="layer.visible"
              (change)="onLayerVisibilityChange(layer)"
              [disabled]="loading">
              {{ layer.title }}
            </mat-checkbox>
            
            <div class="layer-controls">
              <mat-slider 
                class="opacity-slider"
                [min]="0" 
                [max]="1" 
                [step]="0.1"
                [(ngModel)]="layer.opacity"
                (input)="onLayerOpacityChange(layer)"
                [disabled]="!layer.visible"
                matTooltip="Opacidad">
              </mat-slider>
              
              <button mat-icon-button 
                      [matMenuTriggerFor]="layerMenu"
                      [matMenuTriggerData]="{layer: layer}"
                      matTooltip="Opciones de capa">
                <mat-icon>more_vert</mat-icon>
              </button>
            </div>
          </div>
        </div>
      </mat-expansion-panel>

      <!-- Overlay Layer Groups -->
      <mat-expansion-panel 
        *ngFor="let group of overlayGroups; trackBy: trackByGroupId" 
        class="layer-group"
        [expanded]="group.expanded">
        
        <mat-expansion-panel-header>
          <mat-panel-title>
            <mat-icon>layers</mat-icon>
            {{ group.title }}
            <span class="layer-count">({{ getVisibleLayerCount(group) }}/{{ group.layers.length }})</span>
          </mat-panel-title>
        </mat-expansion-panel-header>

        <div class="group-controls">
          <button mat-button 
                  (click)="toggleGroupVisibility(group, true)"
                  [disabled]="loading">
            Mostrar Todo
          </button>
          <button mat-button 
                  (click)="toggleGroupVisibility(group, false)"
                  [disabled]="loading">
            Ocultar Todo
          </button>
        </div>

        <div class="layer-list">
          <div *ngFor="let layer of group.layers; trackBy: trackByLayerId" 
               class="layer-item"
               [class.layer-loading]="isLayerLoading(layer.id)">
            
            <div class="layer-main">
              <mat-checkbox 
                [(ngModel)]="layer.visible"
                (change)="onLayerVisibilityChange(layer)"
                [disabled]="loading || isLayerLoading(layer.id)">
                {{ layer.title }}
              </mat-checkbox>
              
              <div class="layer-info" *ngIf="layer.description">
                <mat-icon matTooltip="{{ layer.description }}" class="info-icon">info</mat-icon>
              </div>
            </div>

            <div class="layer-controls" *ngIf="layer.visible">
              <div class="opacity-control">
                <span class="control-label">Opacidad:</span>
                <mat-slider 
                  class="opacity-slider"
                  [min]="0" 
                  [max]="1" 
                  [step]="0.1"
                  [(ngModel)]="layer.opacity"
                  (input)="onLayerOpacityChange(layer)"
                  matTooltip="Opacidad: {{ (layer.opacity * 100) | number:'1.0-0' }}%">
                </mat-slider>
                <span class="opacity-value">{{ (layer.opacity * 100) | number:'1.0-0' }}%</span>
              </div>

              <div class="z-index-control" *ngIf="showAdvancedControls">
                <span class="control-label">Orden:</span>
                <button mat-icon-button 
                        (click)="moveLayerUp(layer)"
                        [disabled]="!canMoveLayerUp(layer)"
                        matTooltip="Subir capa">
                  <mat-icon>keyboard_arrow_up</mat-icon>
                </button>
                <span class="z-index-value">{{ layer.zIndex }}</span>
                <button mat-icon-button 
                        (click)="moveLayerDown(layer)"
                        [disabled]="!canMoveLayerDown(layer)"
                        matTooltip="Bajar capa">
                  <mat-icon>keyboard_arrow_down</mat-icon>
                </button>
              </div>
            </div>

            <div class="layer-actions">
              <button mat-icon-button 
                      *ngIf="layer.metadata?.legendUrl"
                      (click)="showLegend(layer)"
                      matTooltip="Ver leyenda">
                <mat-icon>palette</mat-icon>
              </button>
              
              <button mat-icon-button 
                      (click)="zoomToLayer(layer)"
                      [disabled]="!layer.extent"
                      matTooltip="Zoom a capa">
                <mat-icon>zoom_in</mat-icon>
              </button>
              
              <button mat-icon-button 
                      [matMenuTriggerFor]="layerMenu"
                      [matMenuTriggerData]="{layer: layer}"
                      matTooltip="Opciones de capa">
                <mat-icon>more_vert</mat-icon>
              </button>
            </div>
          </div>
        </div>
      </mat-expansion-panel>

      <!-- Advanced Controls Toggle -->
      <div class="panel-footer">
        <mat-checkbox 
          [(ngModel)]="showAdvancedControls"
          (change)="cdr.detectChanges()">
          Controles avanzados
        </mat-checkbox>
      </div>
    </div>

    <!-- Add Layer Menu -->
    <mat-menu #addLayerMenu="matMenu">
      <button mat-menu-item (click)="addGeoServerLayers()">
        <mat-icon>cloud</mat-icon>
        <span>Capas de GeoServer</span>
      </button>
      <button mat-menu-item (click)="addArcGISLayers()">
        <mat-icon>public</mat-icon>
        <span>Capas de ArcGIS</span>
      </button>
      <button mat-menu-item (click)="addCustomLayer()">
        <mat-icon>add_circle</mat-icon>
        <span>Capa personalizada</span>
      </button>
    </mat-menu>

    <!-- Layer Options Menu -->
    <mat-menu #layerMenu="matMenu">
      <ng-template matMenuContent let-layer="layer">
        <button mat-menu-item (click)="showLayerProperties(layer)">
          <mat-icon>settings</mat-icon>
          <span>Propiedades</span>
        </button>
        <button mat-menu-item 
                (click)="duplicateLayer(layer)"
                *ngIf="layer.source !== 'osm'">
          <mat-icon>content_copy</mat-icon>
          <span>Duplicar</span>
        </button>
        <button mat-menu-item 
                (click)="removeLayer(layer)"
                *ngIf="layer.source !== 'osm'">
          <mat-icon>delete</mat-icon>
          <span>Eliminar</span>
        </button>
        <mat-divider></mat-divider>
        <button mat-menu-item (click)="exportLayer(layer)">
          <mat-icon>download</mat-icon>
          <span>Exportar</span>
        </button>
      </ng-template>
    </mat-menu>
  `,
  styles: [`
    .layer-panel {
      height: 100%;
      overflow-y: auto;
      background: white;
    }

    .panel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px;
      border-bottom: 1px solid #e0e0e0;
      background: #f5f5f5;
    }

    .panel-header h3 {
      margin: 0;
      color: #333;
    }

    .header-actions {
      display: flex;
      gap: 8px;
    }

    .loading-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 20px;
      gap: 10px;
    }

    .layer-group {
      margin: 8px;
    }

    .layer-group .mat-expansion-panel-header {
      font-weight: 500;
    }

    .layer-count {
      font-size: 0.8em;
      color: #666;
      margin-left: 8px;
    }

    .group-controls {
      display: flex;
      gap: 8px;
      margin-bottom: 16px;
      padding: 0 16px;
    }

    .layer-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .layer-item {
      display: flex;
      flex-direction: column;
      padding: 8px 16px;
      border: 1px solid #e0e0e0;
      border-radius: 4px;
      background: #fafafa;
      transition: background-color 0.2s;
    }

    .layer-item:hover {
      background: #f0f0f0;
    }

    .layer-item.base-layer {
      background: #e3f2fd;
    }

    .layer-item.layer-loading {
      opacity: 0.6;
      background: #fff3e0;
    }

    .layer-main {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }

    .layer-info .info-icon {
      font-size: 16px;
      color: #666;
    }

    .layer-controls {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-left: 24px;
    }

    .opacity-control,
    .z-index-control {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .control-label {
      font-size: 12px;
      color: #666;
      min-width: 60px;
    }

    .opacity-slider {
      flex: 1;
      max-width: 120px;
    }

    .opacity-value,
    .z-index-value {
      font-size: 12px;
      color: #666;
      min-width: 30px;
      text-align: center;
    }

    .layer-actions {
      display: flex;
      gap: 4px;
      margin-top: 8px;
      justify-content: flex-end;
    }

    .panel-footer {
      padding: 16px;
      border-top: 1px solid #e0e0e0;
      background: #f5f5f5;
    }

    /* Material Design overrides */
    ::ng-deep .layer-group .mat-expansion-panel-header-title {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    ::ng-deep .opacity-slider .mat-slider-thumb {
      background-color: #1976d2;
    }

    ::ng-deep .opacity-slider .mat-slider-track-fill {
      background-color: #1976d2;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LayerPanelComponent implements OnInit, OnDestroy {
  @Input() config: MapConfig | null = null;
  @Output() layerVisibilityChanged = new EventEmitter<{layer: Layer, visible: boolean}>();
  @Output() layerOpacityChanged = new EventEmitter<{layer: Layer, opacity: number}>();
  @Output() layerOrderChanged = new EventEmitter<{layer: Layer, zIndex: number}>();
  @Output() zoomToLayerRequested = new EventEmitter<Layer>();
  @Output() layerRemoved = new EventEmitter<Layer>();

  baseLayers: Layer[] = [];
  overlayGroups: LayerGroup[] = [];
  loading = false;
  showAdvancedControls = false;
  
  private loadingLayers = new Set<string>();
  private destroy$ = new Subject<void>();

  constructor(
    private configService: ConfigService,
    private geoServerService: GeoServerService,
    private arcgisService: ArcGISService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    public cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.setupConfigSubscription();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Setup configuration subscription
   */
  private setupConfigSubscription(): void {
    this.configService.currentConfig$
      .pipe(takeUntil(this.destroy$))
      .subscribe(config => {
        if (config) {
          this.updateFromConfig(config);
        }
      });
  }

  /**
   * Update component from configuration
   */
  private updateFromConfig(config: MapConfig): void {
    this.baseLayers = [...config.baseLayers];
    this.overlayGroups = config.overlayLayers.map(group => ({
      ...group,
      layers: [...group.layers]
    }));
    this.cdr.detectChanges();
  }

  /**
   * Track by functions for ngFor
   */
  trackByLayerId(index: number, layer: Layer): string {
    return layer.id;
  }

  trackByGroupId(index: number, group: LayerGroup): string {
    return group.id;
  }

  /**
   * Handle layer visibility change
   */
  onLayerVisibilityChange(layer: Layer): void {
    this.configService.updateLayerVisibility(layer.id, layer.visible);
    this.layerVisibilityChanged.emit({ layer, visible: layer.visible });
    
    if (layer.visible) {
      this.setLayerLoading(layer.id, true);
      // Simulate loading delay
      setTimeout(() => {
        this.setLayerLoading(layer.id, false);
      }, 1000);
    }
  }

  /**
   * Handle layer opacity change
   */
  onLayerOpacityChange(layer: Layer): void {
    this.configService.updateLayerOpacity(layer.id, layer.opacity);
    this.layerOpacityChanged.emit({ layer, opacity: layer.opacity });
  }

  /**
   * Toggle group visibility
   */
  toggleGroupVisibility(group: LayerGroup, visible: boolean): void {
    group.layers.forEach(layer => {
      if (layer.visible !== visible) {
        layer.visible = visible;
        this.onLayerVisibilityChange(layer);
      }
    });
  }

  /**
   * Get visible layer count for group
   */
  getVisibleLayerCount(group: LayerGroup): number {
    return group.layers.filter(layer => layer.visible).length;
  }

  /**
   * Move layer up in z-index
   */
  moveLayerUp(layer: Layer): void {
    layer.zIndex += 1;
    this.configService.updateLayerZIndex(layer.id, layer.zIndex);
    this.layerOrderChanged.emit({ layer, zIndex: layer.zIndex });
  }

  /**
   * Move layer down in z-index
   */
  moveLayerDown(layer: Layer): void {
    layer.zIndex -= 1;
    this.configService.updateLayerZIndex(layer.id, layer.zIndex);
    this.layerOrderChanged.emit({ layer, zIndex: layer.zIndex });
  }

  /**
   * Check if layer can be moved up
   */
  canMoveLayerUp(layer: Layer): boolean {
    return layer.zIndex < 100; // Arbitrary max
  }

  /**
   * Check if layer can be moved down
   */
  canMoveLayerDown(layer: Layer): boolean {
    return layer.zIndex > 1;
  }

  /**
   * Zoom to layer extent
   */
  zoomToLayer(layer: Layer): void {
    this.zoomToLayerRequested.emit(layer);
  }

  /**
   * Show layer legend
   */
  showLegend(layer: Layer): void {
    if (layer.metadata?.legendUrl) {
      // Open legend in a dialog or new window
      window.open(layer.metadata.legendUrl, '_blank', 'width=300,height=400');
    }
  }

  /**
   * Show layer properties dialog
   */
  showLayerProperties(layer: Layer): void {
    // TODO: Implement layer properties dialog
    this.snackBar.open('Propiedades de capa - Funcionalidad pendiente', 'Cerrar', {
      duration: 3000
    });
  }

  /**
   * Duplicate layer
   */
  duplicateLayer(layer: Layer): void {
    const duplicatedLayer: Layer = {
      ...layer,
      id: `${layer.id}_copy_${Date.now()}`,
      name: `${layer.name}_copy`,
      title: `${layer.title} (Copia)`,
      visible: false,
      zIndex: layer.zIndex + 1
    };

    this.configService.addLayer(duplicatedLayer);
    this.snackBar.open('Capa duplicada exitosamente', 'Cerrar', {
      duration: 3000
    });
  }

  /**
   * Remove layer
   */
  removeLayer(layer: Layer): void {
    this.configService.removeLayer(layer.id);
    this.layerRemoved.emit(layer);
    this.snackBar.open('Capa eliminada', 'Cerrar', {
      duration: 3000
    });
  }

  /**
   * Export layer
   */
  exportLayer(layer: Layer): void {
    // TODO: Implement layer export functionality
    this.snackBar.open('Exportar capa - Funcionalidad pendiente', 'Cerrar', {
      duration: 3000
    });
  }

  /**
   * Refresh layers
   */
  refreshLayers(): void {
    this.loading = true;
    this.cdr.detectChanges();

    // Simulate refresh
    setTimeout(() => {
      this.loading = false;
      this.cdr.detectChanges();
      this.snackBar.open('Capas actualizadas', 'Cerrar', {
        duration: 2000
      });
    }, 2000);
  }

  /**
   * Add GeoServer layers
   */
  addGeoServerLayers(): void {
    this.loading = true;
    this.cdr.detectChanges();

    this.geoServerService.getLayers().subscribe({
      next: (layers) => {
        if (layers.length > 0) {
          layers.forEach(layer => {
            this.configService.addLayer(layer, 'geoserver-layers');
          });
          this.snackBar.open(`${layers.length} capas de GeoServer agregadas`, 'Cerrar', {
            duration: 3000
          });
        } else {
          this.snackBar.open('No se encontraron capas en GeoServer', 'Cerrar', {
            duration: 3000
          });
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading GeoServer layers:', error);
        this.snackBar.open('Error al cargar capas de GeoServer', 'Cerrar', {
          duration: 3000
        });
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  /**
   * Add ArcGIS layers
   */
  addArcGISLayers(): void {
    // TODO: Implement ArcGIS layer browser dialog
    const basemaps = this.arcgisService.getBasemaps();
    basemaps.forEach(layer => {
      this.configService.addLayer(layer, 'arcgis-layers');
    });
    
    this.snackBar.open(`${basemaps.length} mapas base de ArcGIS agregados`, 'Cerrar', {
      duration: 3000
    });
  }

  /**
   * Add custom layer
   */
  addCustomLayer(): void {
    // TODO: Implement custom layer dialog
    this.snackBar.open('Agregar capa personalizada - Funcionalidad pendiente', 'Cerrar', {
      duration: 3000
    });
  }

  /**
   * Set layer loading state
   */
  private setLayerLoading(layerId: string, loading: boolean): void {
    if (loading) {
      this.loadingLayers.add(layerId);
    } else {
      this.loadingLayers.delete(layerId);
    }
    this.cdr.detectChanges();
  }

  /**
   * Check if layer is loading
   */
  isLayerLoading(layerId: string): boolean {
    return this.loadingLayers.has(layerId);
  }
}