import { 
  Component, 
  Input, 
  Output, 
  EventEmitter, 
  OnInit, 
  OnDestroy,
  ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatSliderModule } from '@angular/material/slider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { Subject, takeUntil } from 'rxjs';

import Map from 'ol/Map';
import { fromLonLat, toLonLat, transform } from 'ol/proj';
import { getDistance } from 'ol/sphere';
import { Extent, getCenter } from 'ol/extent';

export interface NavigationState {
  center: number[];
  zoom: number;
  extent: Extent;
  scale: number;
  coordinates: {
    decimal: number[];
    dms: string;
    utm: string;
  };
}

@Component({
  selector: 'app-navigation-tools',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatMenuModule,
    MatSliderModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSnackBarModule
  ],
  template: `
    <div class="navigation-tools">
      
      <!-- Zoom Controls -->
      <div class="tool-group zoom-controls">
        <button mat-mini-fab 
                color="primary"
                (click)="zoomIn()"
                matTooltip="Acercar">
          <mat-icon>zoom_in</mat-icon>
        </button>
        
        <div class="zoom-slider-container">
          <mat-slider 
            class="zoom-slider"
            [min]="minZoom"
            [max]="maxZoom"
            [step]="1"
            [(ngModel)]="currentZoom"
            (input)="onZoomSliderChange($event)"
            matTooltip="Nivel de zoom: {{ currentZoom }}">
          </mat-slider>
        </div>
        
        <button mat-mini-fab 
                color="primary"
                (click)="zoomOut()"
                matTooltip="Alejar">
          <mat-icon>zoom_out</mat-icon>
        </button>
      </div>

      <!-- Pan Controls -->
      <div class="tool-group pan-controls">
        <button mat-icon-button 
                (click)="panUp()"
                matTooltip="Pan arriba">
          <mat-icon>keyboard_arrow_up</mat-icon>
        </button>
        
        <div class="pan-horizontal">
          <button mat-icon-button 
                  (click)="panLeft()"
                  matTooltip="Pan izquierda">
            <mat-icon>keyboard_arrow_left</mat-icon>
          </button>
          
          <button mat-icon-button 
                  (click)="centerMap()"
                  matTooltip="Centrar mapa"
                  class="center-button">
            <mat-icon>center_focus_strong</mat-icon>
          </button>
          
          <button mat-icon-button 
                  (click)="panRight()"
                  matTooltip="Pan derecha">
            <mat-icon>keyboard_arrow_right</mat-icon>
          </button>
        </div>
        
        <button mat-icon-button 
                (click)="panDown()"
                matTooltip="Pan abajo">
          <mat-icon>keyboard_arrow_down</mat-icon>
        </button>
      </div>

      <!-- Quick Actions -->
      <div class="tool-group quick-actions">
        <button mat-raised-button 
                color="accent"
                (click)="zoomToFullExtent()"
                matTooltip="Zoom a extensión completa">
          <mat-icon>zoom_out_map</mat-icon>
          Extensión completa
        </button>
        
        <button mat-raised-button 
                (click)="getCurrentLocation()"
                [disabled]="gettingLocation"
                matTooltip="Mi ubicación">
          <mat-icon>my_location</mat-icon>
          Mi ubicación
        </button>
      </div>

      <!-- Coordinate Display and Input -->
      <div class="tool-group coordinate-tools">
        <h4>Coordenadas</h4>
        
        <div class="coordinate-display">
          <div class="coordinate-row">
            <span class="coordinate-label">Decimal:</span>
            <span class="coordinate-value">{{ coordinates.decimal[1] | number:'1.6-6' }}, {{ coordinates.decimal[0] | number:'1.6-6' }}</span>
            <button mat-icon-button 
                    (click)="copyCoordinates('decimal')"
                    matTooltip="Copiar coordenadas">
              <mat-icon>content_copy</mat-icon>
            </button>
          </div>
          
          <div class="coordinate-row">
            <span class="coordinate-label">DMS:</span>
            <span class="coordinate-value">{{ coordinates.dms }}</span>
            <button mat-icon-button 
                    (click)="copyCoordinates('dms')"
                    matTooltip="Copiar coordenadas">
              <mat-icon>content_copy</mat-icon>
            </button>
          </div>
          
          <div class="coordinate-row" *ngIf="coordinates.utm">
            <span class="coordinate-label">UTM:</span>
            <span class="coordinate-value">{{ coordinates.utm }}</span>
            <button mat-icon-button 
                    (click)="copyCoordinates('utm')"
                    matTooltip="Copiar coordenadas">
              <mat-icon>content_copy</mat-icon>
            </button>
          </div>
        </div>

        <!-- Go to Coordinates -->
        <div class="goto-coordinates">
          <h5>Ir a coordenadas</h5>
          <div class="coordinate-input-row">
            <mat-form-field appearance="outline" class="coordinate-input">
              <mat-label>Latitud</mat-label>
              <input matInput 
                     type="number" 
                     [(ngModel)]="gotoLat"
                     placeholder="40.7128"
                     step="any">
            </mat-form-field>
            
            <mat-form-field appearance="outline" class="coordinate-input">
              <mat-label>Longitud</mat-label>
              <input matInput 
                     type="number" 
                     [(ngModel)]="gotoLon"
                     placeholder="-74.0060"
                     step="any">
            </mat-form-field>
            
            <button mat-raised-button 
                    color="primary"
                    (click)="goToCoordinates()"
                    [disabled]="!gotoLat || !gotoLon">
              Ir
            </button>
          </div>
        </div>
      </div>

      <!-- Scale and Zoom Info -->
      <div class="tool-group scale-info">
        <h4>Información del mapa</h4>
        
        <div class="info-row">
          <span class="info-label">Zoom:</span>
          <span class="info-value">{{ currentZoom }}</span>
        </div>
        
        <div class="info-row">
          <span class="info-label">Escala:</span>
          <span class="info-value">1:{{ currentScale | number }}</span>
        </div>
        
        <div class="info-row">
          <span class="info-label">Centro:</span>
          <span class="info-value">{{ coordinates.decimal[1] | number:'1.4-4' }}, {{ coordinates.decimal[0] | number:'1.4-4' }}</span>
        </div>
      </div>

      <!-- Measurement Tools -->
      <div class="tool-group measurement-tools">
        <h4>Herramientas de medición</h4>
        
        <div class="measurement-buttons">
          <button mat-stroked-button 
                  [class.active]="measurementMode === 'distance'"
                  (click)="toggleMeasurement('distance')"
                  matTooltip="Medir distancia">
            <mat-icon>straighten</mat-icon>
            Distancia
          </button>
          
          <button mat-stroked-button 
                  [class.active]="measurementMode === 'area'"
                  (click)="toggleMeasurement('area')"
                  matTooltip="Medir área">
            <mat-icon>crop_free</mat-icon>
            Área
          </button>
          
          <button mat-icon-button 
                  (click)="clearMeasurements()"
                  matTooltip="Limpiar mediciones">
            <mat-icon>clear</mat-icon>
          </button>
        </div>

        <div class="measurement-result" *ngIf="measurementResult">
          <div class="result-row">
            <span class="result-label">{{ measurementMode === 'distance' ? 'Distancia:' : 'Área:' }}</span>
            <span class="result-value">{{ measurementResult }}</span>
          </div>
        </div>
      </div>

      <!-- Bookmarks -->
      <div class="tool-group bookmarks">
        <h4>Marcadores</h4>
        
        <div class="bookmark-actions">
          <button mat-stroked-button 
                  (click)="saveBookmark()"
                  matTooltip="Guardar vista actual">
            <mat-icon>bookmark_add</mat-icon>
            Guardar vista
          </button>
          
          <button mat-stroked-button 
                  [matMenuTriggerFor]="bookmarkMenu"
                  [disabled]="bookmarks.length === 0"
                  matTooltip="Ir a marcador">
            <mat-icon>bookmarks</mat-icon>
            Marcadores ({{ bookmarks.length }})
          </button>
        </div>

        <mat-menu #bookmarkMenu="matMenu">
          <button mat-menu-item 
                  *ngFor="let bookmark of bookmarks; trackBy: trackByBookmarkId"
                  (click)="goToBookmark(bookmark)">
            <mat-icon>place</mat-icon>
            <span>{{ bookmark.name }}</span>
          </button>
          <mat-divider *ngIf="bookmarks.length > 0"></mat-divider>
          <button mat-menu-item (click)="clearBookmarks()">
            <mat-icon>clear_all</mat-icon>
            <span>Limpiar todos</span>
          </button>
        </mat-menu>
      </div>

    </div>
  `,
  styles: [`
    .navigation-tools {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 16px;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      max-width: 300px;
    }

    .tool-group {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 12px;
      border: 1px solid #e0e0e0;
      border-radius: 4px;
      background: #fafafa;
    }

    .tool-group h4,
    .tool-group h5 {
      margin: 0 0 8px 0;
      color: #333;
      font-size: 14px;
      font-weight: 500;
    }

    .zoom-controls {
      flex-direction: row;
      align-items: center;
      justify-content: center;
    }

    .zoom-slider-container {
      flex: 1;
      margin: 0 16px;
    }

    .zoom-slider {
      width: 100%;
    }

    .pan-controls {
      align-items: center;
    }

    .pan-horizontal {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 4px;
    }

    .center-button {
      background-color: #f5f5f5;
    }

    .quick-actions {
      flex-direction: row;
      gap: 8px;
    }

    .quick-actions button {
      flex: 1;
    }

    .coordinate-display,
    .goto-coordinates {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .coordinate-row,
    .info-row,
    .result-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
    }

    .coordinate-label,
    .info-label,
    .result-label {
      font-weight: 500;
      color: #666;
      min-width: 60px;
    }

    .coordinate-value,
    .info-value,
    .result-value {
      flex: 1;
      text-align: right;
      font-family: monospace;
      font-size: 11px;
      margin-right: 8px;
    }

    .coordinate-input-row {
      display: flex;
      gap: 8px;
      align-items: flex-end;
    }

    .coordinate-input {
      flex: 1;
    }

    .measurement-buttons {
      display: flex;
      gap: 8px;
    }

    .measurement-buttons button {
      flex: 1;
    }

    .measurement-buttons button.active {
      background-color: #1976d2;
      color: white;
    }

    .bookmark-actions {
      display: flex;
      gap: 8px;
    }

    .bookmark-actions button {
      flex: 1;
    }

    /* Material overrides */
    ::ng-deep .zoom-slider .mat-slider-thumb {
      background-color: #1976d2;
    }

    ::ng-deep .zoom-slider .mat-slider-track-fill {
      background-color: #1976d2;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NavigationToolsComponent implements OnInit, OnDestroy {
  @Input() map!: Map;
  @Input() minZoom = 2;
  @Input() maxZoom = 20;

  @Output() navigationChange = new EventEmitter<NavigationState>();
  @Output() measurementStarted = new EventEmitter<string>();
  @Output() measurementEnded = new EventEmitter<void>();

  // Navigation state
  currentZoom = 10;
  currentScale = 0;
  coordinates = {
    decimal: [0, 0],
    dms: '',
    utm: ''
  };

  // Go to coordinates
  gotoLat?: number;
  gotoLon?: number;

  // Geolocation
  gettingLocation = false;

  // Measurement
  measurementMode: 'distance' | 'area' | null = null;
  measurementResult = '';

  // Bookmarks
  bookmarks: any[] = [];

  private destroy$ = new Subject<void>();

  constructor(private snackBar: MatSnackBar) {}

  ngOnInit(): void {
    if (this.map) {
      this.setupMapListeners();
      this.updateNavigationState();
    }
    this.loadBookmarks();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Setup map event listeners
   */
  private setupMapListeners(): void {
    const view = this.map.getView();

    // Listen to view changes
    view.on('change:center', () => {
      this.updateNavigationState();
    });

    view.on('change:resolution', () => {
      this.updateNavigationState();
    });
  }

  /**
   * Update navigation state from map
   */
  private updateNavigationState(): void {
    const view = this.map.getView();
    const center = view.getCenter();
    const zoom = view.getZoom();
    const resolution = view.getResolution();

    if (center && zoom !== undefined && resolution !== undefined) {
      this.currentZoom = Math.round(zoom);
      this.currentScale = this.getScaleFromResolution(resolution);
      
      // Convert coordinates
      const lonLat = toLonLat(center);
      this.coordinates = {
        decimal: lonLat,
        dms: this.formatDMS(lonLat[1], lonLat[0]),
        utm: this.formatUTM(lonLat[1], lonLat[0])
      };

      // Emit navigation change
      this.navigationChange.emit({
        center,
        zoom,
        extent: view.calculateExtent(),
        scale: this.currentScale,
        coordinates: this.coordinates
      });
    }
  }

  /**
   * Zoom in
   */
  zoomIn(): void {
    const view = this.map.getView();
    const zoom = view.getZoom();
    if (zoom !== undefined && zoom < this.maxZoom) {
      view.animate({
        zoom: zoom + 1,
        duration: 300
      });
    }
  }

  /**
   * Zoom out
   */
  zoomOut(): void {
    const view = this.map.getView();
    const zoom = view.getZoom();
    if (zoom !== undefined && zoom > this.minZoom) {
      view.animate({
        zoom: zoom - 1,
        duration: 300
      });
    }
  }

  /**
   * Handle zoom slider change
   */
  onZoomSliderChange(event: any): void {
    const view = this.map.getView();
    view.animate({
      zoom: this.currentZoom,
      duration: 300
    });
  }

  /**
   * Pan up
   */
  panUp(): void {
    this.panMap(0, 0.25);
  }

  /**
   * Pan down
   */
  panDown(): void {
    this.panMap(0, -0.25);
  }

  /**
   * Pan left
   */
  panLeft(): void {
    this.panMap(-0.25, 0);
  }

  /**
   * Pan right
   */
  panRight(): void {
    this.panMap(0.25, 0);
  }

  /**
   * Pan map by fraction of current view
   */
  private panMap(deltaX: number, deltaY: number): void {
    const view = this.map.getView();
    const center = view.getCenter();
    const resolution = view.getResolution();
    const size = this.map.getSize();

    if (center && resolution && size) {
      const newCenter = [
        center[0] + deltaX * resolution * size[0],
        center[1] + deltaY * resolution * size[1]
      ];

      view.animate({
        center: newCenter,
        duration: 300
      });
    }
  }

  /**
   * Center map to default location
   */
  centerMap(): void {
    const view = this.map.getView();
    view.animate({
      center: fromLonLat([0, 0]),
      zoom: 2,
      duration: 1000
    });
  }

  /**
   * Zoom to full extent
   */
  zoomToFullExtent(): void {
    const view = this.map.getView();
    view.animate({
      center: fromLonLat([0, 0]),
      zoom: 2,
      duration: 1000
    });
  }

  /**
   * Get current location using geolocation API
   */
  getCurrentLocation(): void {
    if (!navigator.geolocation) {
      this.snackBar.open('Geolocalización no disponible', 'Cerrar', {
        duration: 3000
      });
      return;
    }

    this.gettingLocation = true;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = [position.coords.longitude, position.coords.latitude];
        const view = this.map.getView();
        
        view.animate({
          center: fromLonLat(coords),
          zoom: 16,
          duration: 1000
        });

        this.gettingLocation = false;
        this.snackBar.open('Ubicación encontrada', 'Cerrar', {
          duration: 2000
        });
      },
      (error) => {
        this.gettingLocation = false;
        this.snackBar.open('Error al obtener ubicación', 'Cerrar', {
          duration: 3000
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
      }
    );
  }

  /**
   * Go to specific coordinates
   */
  goToCoordinates(): void {
    if (this.gotoLat && this.gotoLon) {
      const view = this.map.getView();
      view.animate({
        center: fromLonLat([this.gotoLon, this.gotoLat]),
        zoom: 16,
        duration: 1000
      });
    }
  }

  /**
   * Copy coordinates to clipboard
   */
  copyCoordinates(format: 'decimal' | 'dms' | 'utm'): void {
    let textToCopy = '';
    
    switch (format) {
      case 'decimal':
        textToCopy = `${this.coordinates.decimal[1]}, ${this.coordinates.decimal[0]}`;
        break;
      case 'dms':
        textToCopy = this.coordinates.dms;
        break;
      case 'utm':
        textToCopy = this.coordinates.utm;
        break;
    }

    navigator.clipboard.writeText(textToCopy).then(() => {
      this.snackBar.open('Coordenadas copiadas al portapapeles', 'Cerrar', {
        duration: 2000
      });
    });
  }

  /**
   * Toggle measurement mode
   */
  toggleMeasurement(mode: 'distance' | 'area'): void {
    if (this.measurementMode === mode) {
      this.measurementMode = null;
      this.measurementResult = '';
      this.measurementEnded.emit();
    } else {
      this.measurementMode = mode;
      this.measurementResult = '';
      this.measurementStarted.emit(mode);
    }
  }

  /**
   * Clear all measurements
   */
  clearMeasurements(): void {
    this.measurementMode = null;
    this.measurementResult = '';
    this.measurementEnded.emit();
  }

  /**
   * Save current view as bookmark
   */
  saveBookmark(): void {
    const view = this.map.getView();
    const center = view.getCenter();
    const zoom = view.getZoom();

    if (center && zoom !== undefined) {
      const lonLat = toLonLat(center);
      const bookmark = {
        id: Date.now(),
        name: `Vista ${this.bookmarks.length + 1}`,
        center: lonLat,
        zoom,
        timestamp: new Date()
      };

      this.bookmarks.push(bookmark);
      this.saveBookmarks();
      
      this.snackBar.open('Vista guardada como marcador', 'Cerrar', {
        duration: 2000
      });
    }
  }

  /**
   * Go to bookmark
   */
  goToBookmark(bookmark: any): void {
    const view = this.map.getView();
    view.animate({
      center: fromLonLat(bookmark.center),
      zoom: bookmark.zoom,
      duration: 1000
    });
  }

  /**
   * Clear all bookmarks
   */
  clearBookmarks(): void {
    this.bookmarks = [];
    this.saveBookmarks();
    this.snackBar.open('Todos los marcadores eliminados', 'Cerrar', {
      duration: 2000
    });
  }

  /**
   * Track by function for bookmarks
   */
  trackByBookmarkId(index: number, bookmark: any): number {
    return bookmark.id;
  }

  /**
   * Load bookmarks from localStorage
   */
  private loadBookmarks(): void {
    const saved = localStorage.getItem('map-bookmarks');
    if (saved) {
      this.bookmarks = JSON.parse(saved);
    }
  }

  /**
   * Save bookmarks to localStorage
   */
  private saveBookmarks(): void {
    localStorage.setItem('map-bookmarks', JSON.stringify(this.bookmarks));
  }

  /**
   * Get scale from resolution
   */
  private getScaleFromResolution(resolution: number): number {
    const dpi = 96;
    const mpu = 1; // meters per unit for Web Mercator
    return Math.round(resolution * mpu * 39.37 * dpi);
  }

  /**
   * Format coordinates as DMS (Degrees, Minutes, Seconds)
   */
  private formatDMS(lat: number, lon: number): string {
    const formatDMSValue = (value: number, isLatitude: boolean): string => {
      const absolute = Math.abs(value);
      const degrees = Math.floor(absolute);
      const minutes = Math.floor((absolute - degrees) * 60);
      const seconds = ((absolute - degrees) * 60 - minutes) * 60;
      
      const direction = isLatitude ? (value >= 0 ? 'N' : 'S') : (value >= 0 ? 'E' : 'W');
      
      return `${degrees}°${minutes}'${seconds.toFixed(2)}"${direction}`;
    };

    return `${formatDMSValue(lat, true)} ${formatDMSValue(lon, false)}`;
  }

  /**
   * Format coordinates as UTM (simplified)
   */
  private formatUTM(lat: number, lon: number): string {
    // This is a simplified UTM formatting
    // In a real application, you would use a proper UTM conversion library
    const zone = Math.floor((lon + 180) / 6) + 1;
    const hemisphere = lat >= 0 ? 'N' : 'S';
    
    return `Zone ${zone}${hemisphere} (approximated)`;
  }
}