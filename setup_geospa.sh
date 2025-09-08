#!/usr/bin/env bash
set -euo pipefail

# GeoSPA setup script: scaffolds Angular app, installs deps, and adds core files

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="$ROOT_DIR/geospa"

echo "[1/6] Scaffolding Angular app (if missing)..."
if [ ! -d "$APP_DIR" ]; then
  (cd "$ROOT_DIR" && npx -y @angular/cli@18 new geospa --routing --style=scss --skip-git --package-manager npm --skip-install)
else
  echo " - Angular app already exists at $APP_DIR"
fi

cd "$APP_DIR"

echo "[2/6] Installing dependencies (ol, proj4, Angular Material)..."
npm i -s ol proj4 @angular/material @angular/cdk @angular/animations || true

echo "[3/6] Creating directories..."
mkdir -p src/app/core/models
mkdir -p src/app/core/services
mkdir -p src/app/components/map
mkdir -p src/app/components/layer-panel
mkdir -p src/app/components/legend
mkdir -p src/assets

echo "[4/6] Writing configuration and source files..."

# assets/layers.json
cat > src/assets/layers.json << 'EOF'
{
  "geoservers": [
    {
      "id": "main",
      "baseUrl": "https://demo.geo-solutions.it/geoserver",
      "wmsPath": "/wms",
      "wfsPath": "/wfs"
    }
  ],
  "layers": [
    {
      "id": "osm",
      "type": "raster",
      "title": "OpenStreetMap",
      "source": "osm",
      "visible": true,
      "opacity": 1
    },
    {
      "id": "topp_states",
      "type": "wms",
      "serverId": "main",
      "workspace": "topp",
      "name": "states",
      "title": "States (WMS)",
      "format": "image/png",
      "transparent": true,
      "styles": ["polygon", "population"],
      "defaultStyle": "polygon",
      "tiled": true,
      "visible": true,
      "opacity": 0.8
    },
    {
      "id": "roads_wfs",
      "type": "wfs",
      "serverId": "main",
      "workspace": "topp",
      "name": "tasmania_roads",
      "title": "Tasmania Roads (WFS)",
      "format": "application/json",
      "visible": false,
      "opacity": 1
    },
    {
      "id": "time_raster",
      "type": "wmst",
      "serverId": "main",
      "workspace": "nasa",
      "name": "MODIS_WMST",
      "title": "WMST Time Layer",
      "format": "image/png",
      "transparent": true,
      "tiled": false,
      "styles": [],
      "defaultStyle": "",
      "visible": false,
      "opacity": 0.7,
      "time": {
        "enabled": true,
        "mode": "range",
        "default": "2020-01-01/2020-12-31"
      }
    }
  ]
}
EOF

# models
cat > src/app/core/models/layer-config.ts << 'EOF'
export type LayerType = 'raster' | 'wms' | 'wfs' | 'wmst';

export interface GeoServerRef {
  id: string;
  baseUrl: string;
  wmsPath: string;
  wfsPath: string;
}

export interface TimeConfig {
  enabled: boolean;
  mode: 'instant' | 'range';
  default?: string; // ISO or range ISO: 2020-01-01 or 2020-01-01/2020-12-31
}

export interface BaseLayerConfig {
  id: string;
  type: LayerType;
  title: string;
  visible: boolean;
  opacity: number;
}

export interface RasterBaseConfig extends BaseLayerConfig {
  type: 'raster';
  source: 'osm';
}

export interface WmsLikeConfig extends BaseLayerConfig {
  type: 'wms' | 'wmst';
  serverId: string;
  workspace: string;
  name: string;
  format: string;
  transparent: boolean;
  tiled: boolean;
  styles: string[];
  defaultStyle: string;
  time?: TimeConfig;
}

export interface WfsConfig extends BaseLayerConfig {
  type: 'wfs';
  serverId: string;
  workspace: string;
  name: string;
  format: 'application/json';
}

export type LayerConfig = RasterBaseConfig | WmsLikeConfig | WfsConfig;

export interface AppConfig {
  geoservers: GeoServerRef[];
  layers: LayerConfig[];
}
EOF

# services
cat > src/app/core/services/config.service.ts << 'EOF'
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AppConfig, GeoServerRef, LayerConfig } from '../models/layer-config';
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ConfigService {
  private config?: AppConfig;

  constructor(private http: HttpClient) {}

  async load(): Promise<void> {
    this.config = await firstValueFrom(this.http.get<AppConfig>('assets/layers.json'));
  }

  getGeoServers(): GeoServerRef[] {
    if (!this.config) throw new Error('Config not loaded');
    return this.config.geoservers;
  }

  getLayers(): LayerConfig[] {
    if (!this.config) throw new Error('Config not loaded');
    return this.config.layers;
  }

  getServerById(id: string): GeoServerRef {
    const server = this.getGeoServers().find(s => s.id === id);
    if (!server) throw new Error(`GeoServer '${id}' not found`);
    return server;
  }
}
EOF

cat > src/app/core/services/geoserver.service.ts << 'EOF'
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { GeoServerRef } from '../models/layer-config';

@Injectable({ providedIn: 'root' })
export class GeoServerService {
  constructor(private http: HttpClient) {}

  wmsBaseUrl(server: GeoServerRef): string {
    return `${server.baseUrl}${server.wmsPath}`;
  }

  wfsBaseUrl(server: GeoServerRef): string {
    return `${server.baseUrl}${server.wfsPath}`;
  }

  buildWmsParams(opts: {
    layers: string;
    format?: string;
    transparent?: boolean;
    styles?: string;
    tiled?: boolean;
    time?: string;
    srs?: string;
    extra?: Record<string, string>;
  }): Record<string, string> {
    const params: Record<string, string> = {
      SERVICE: 'WMS',
      VERSION: '1.1.1',
      REQUEST: 'GetMap',
      LAYERS: opts.layers,
      FORMAT: opts.format ?? 'image/png',
      TRANSPARENT: String(opts.transparent ?? true),
      STYLES: opts.styles ?? '',
      SRS: opts.srs ?? 'EPSG:3857'
    };
    if (opts.tiled) {
      params.TILED = 'true';
      params.TILESORIGIN = '0,0';
    }
    if (opts.time) params.TIME = opts.time;
    if (opts.extra) Object.assign(params, opts.extra);
    return params;
  }

  legendUrl(server: GeoServerRef, layerName: string, style?: string, scale?: number): string {
    const base = this.wmsBaseUrl(server);
    const params = new HttpParams()
      .set('SERVICE', 'WMS')
      .set('REQUEST', 'GetLegendGraphic')
      .set('FORMAT', 'image/png')
      .set('LAYER', layerName)
      .set('LEGEND_OPTIONS', 'forceLabels:on')
      .set('TRANSPARENT', 'true');
    const withStyle = style ? params.set('STYLE', style) : params;
    const withScale = scale ? withStyle.set('SCALE', String(scale)) : withStyle;
    return `${base}?${withScale.toString()}`;
  }
}
EOF

cat > src/app/core/services/layer-factory.service.ts << 'EOF'
import { Injectable } from '@angular/core';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import XYZ from 'ol/source/XYZ';
import OSM from 'ol/source/OSM';
import TileWMS from 'ol/source/TileWMS';
import ImageWMS from 'ol/source/ImageWMS';
import VectorSource from 'ol/source/Vector';
import { bbox as bboxStrategy } from 'ol/loadingstrategy';
import GeoJSON from 'ol/format/GeoJSON';
import { Extent } from 'ol/extent';

import { ConfigService } from './config.service';
import { GeoServerService } from './geoserver.service';
import { LayerConfig, WmsLikeConfig, WfsConfig, RasterBaseConfig } from '../models/layer-config';

@Injectable({ providedIn: 'root' })
export class LayerFactoryService {
  constructor(private cfg: ConfigService, private gs: GeoServerService) {}

  createLayer(layerCfg: LayerConfig) {
    if (layerCfg.type === 'raster') return this.createRaster(layerCfg);
    if (layerCfg.type === 'wms' || layerCfg.type === 'wmst') return this.createWms(layerCfg);
    if (layerCfg.type === 'wfs') return this.createWfs(layerCfg);
    throw new Error(`Unknown layer type: ${layerCfg.type}`);
  }

  private createRaster(cfg: RasterBaseConfig) {
    const source = cfg.source === 'osm' ? new OSM() : new XYZ({});
    return new TileLayer({ source, visible: cfg.visible, opacity: cfg.opacity });
  }

  private createWms(cfg: WmsLikeConfig) {
    const server = this.cfg.getServerById(cfg.serverId);
    const layers = `${cfg.workspace}:${cfg.name}`;
    const params = this.gs.buildWmsParams({
      layers,
      format: cfg.format,
      transparent: cfg.transparent,
      styles: cfg.defaultStyle || '',
      tiled: cfg.tiled,
      time: cfg.time?.default
    });

    const source = cfg.tiled
      ? new TileWMS({ url: this.gs.wmsBaseUrl(server), params, transition: 0 })
      : new ImageWMS({ url: this.gs.wmsBaseUrl(server), params, ratio: 1, serverType: 'geoserver' });

    const layer = cfg.tiled ? new TileLayer({ source }) : new TileLayer({ source: source as any });
    layer.setVisible(cfg.visible);
    layer.setOpacity(cfg.opacity);
    (layer as any).__cfg = cfg;
    return layer;
  }

  private createWfs(cfg: WfsConfig) {
    const server = this.cfg.getServerById(cfg.serverId);
    const url = this.gs.wfsBaseUrl(server);
    const typename = `${cfg.workspace}:${cfg.name}`;

    const source = new VectorSource({
      format: new GeoJSON(),
      url: (extent: Extent) =>
        `${url}?service=WFS&version=1.1.0&request=GetFeature&typename=${typename}&outputFormat=application/json&srsname=EPSG:3857&bbox=${extent.join(',')},EPSG:3857`,
      strategy: bboxStrategy
    });

    const layer = new VectorLayer({ source });
    layer.setVisible(cfg.visible);
    layer.setOpacity(cfg.opacity);
    (layer as any).__cfg = cfg;
    return layer;
  }
}
EOF

# components: map
cat > src/app/components/map/map.component.ts << 'EOF'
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
EOF

cat > src/app/components/map/map.component.html << 'EOF'
<div class="map-wrapper">
  <div #mapEl class="map"></div>
  
</div>
EOF

cat > src/app/components/map/map.component.scss << 'EOF'
.map-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
}
.map {
  position: absolute;
  inset: 0;
}
EOF

# components: layer panel
cat > src/app/components/layer-panel/layer-panel.component.ts << 'EOF'
import { Component, OnInit } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ConfigService } from '../../core/services/config.service';
import { LayerConfig, WmsLikeConfig } from '../../core/models/layer-config';
import { LayerFactoryService } from '../../core/services/layer-factory.service';
import { Layer } from 'ol/layer';
import TileWMS from 'ol/source/TileWMS';
import ImageWMS from 'ol/source/ImageWMS';

@Component({
  selector: 'app-layer-panel',
  templateUrl: './layer-panel.component.html',
  styleUrls: ['./layer-panel.component.scss']
})
export class LayerPanelComponent implements OnInit {
  layers: Layer[] = [];
  forms: Record<string, any> = {};

  constructor(
    private fb: FormBuilder,
    private cfg: ConfigService,
    private factory: LayerFactoryService,
    private snack: MatSnackBar
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      if (!this.cfg.getLayers().length) await this.cfg.load();
      this.layers = this.cfg.getLayers().map(c => this.factory.createLayer(c as LayerConfig));

      this.layers.forEach(layer => {
        const cfg = (layer as any).__cfg as LayerConfig;
        this.forms[cfg.id] = this.fb.group({
          visible: [cfg.visible],
          opacity: [cfg.opacity],
          style: [(cfg as WmsLikeConfig).defaultStyle || ''],
          timeStart: [null],
          timeEnd: [null]
        });
      });
    } catch (e: any) {
      this.snack.open(e.message || 'Error loading config', 'Close', { duration: 4000 });
    }
  }

  onToggleVisible(layer: Layer, checked: boolean) {
    layer.setVisible(checked);
  }

  onOpacity(layer: Layer, val: number) {
    layer.setOpacity(val);
  }

  onStyle(layer: Layer, style: string) {
    const cfg = (layer as any).__cfg as WmsLikeConfig;
    if (!cfg || (cfg.type !== 'wms' && cfg.type !== 'wmst')) return;
    const src = (layer as any).getSource() as TileWMS | ImageWMS;
    const params = src.getParams();
    params.STYLES = style || '';
    src.updateParams(params);
  }

  onApplyTime(layer: Layer, start?: Date | null, end?: Date | null) {
    const cfg = (layer as any).__cfg as WmsLikeConfig;
    if (!cfg || cfg.type !== 'wmst') return;
    const src = (layer as any).getSource() as TileWMS | ImageWMS;
    const params = src.getParams();
    if (start && end) {
      params.TIME = `${start.toISOString().split('T')[0]}/${end.toISOString().split('T')[0]}`;
    } else if (start) {
      params.TIME = start.toISOString().split('T')[0];
    } else {
      delete params.TIME;
    }
    src.updateParams(params);
  }
}
EOF

cat > src/app/components/layer-panel/layer-panel.component.html << 'EOF'
<mat-accordion>
  <mat-expansion-panel *ngFor="let layer of layers">
    <mat-expansion-panel-header>
      <mat-panel-title>{{ (layer as any).__cfg?.title }}</mat-panel-title>
      <mat-panel-description>{{ (layer as any).__cfg?.type | uppercase }}</mat-panel-description>
    </mat-expansion-panel-header>

    <div class="row">
      <mat-slide-toggle
        [checked]="forms[(layer as any).__cfg.id].value.visible"
        (change)="onToggleVisible(layer, $event.checked)"
      >
        Visible
      </mat-slide-toggle>

      <div class="opacity">
        <span>Opacidad</span>
        <mat-slider min="0" max="1" step="0.05"
          [value]="forms[(layer as any).__cfg.id].value.opacity"
          (input)="onOpacity(layer, $any($event.value))">
        </mat-slider>
      </div>
    </div>

    <div class="row" *ngIf="['wms','wmst'].includes((layer as any).__cfg.type)">
      <mat-form-field style="width: 200px;">
        <mat-label>Estilo</mat-label>
        <mat-select
          [value]="forms[(layer as any).__cfg.id].value.style"
          (selectionChange)="onStyle(layer, $event.value)">
          <mat-option value="">(default)</mat-option>
          <mat-option *ngFor="let s of (layer as any).__cfg.styles" [value]="s">{{ s }}</mat-option>
        </mat-select>
      </mat-form-field>
    </div>

    <div class="row" *ngIf="(layer as any).__cfg.type === 'wmst'">
      <mat-form-field>
        <mat-label>Fecha inicio</mat-label>
        <input matInput [matDatepicker]="picker1" [(ngModel)]="forms[(layer as any).__cfg.id].value.timeStart">
        <mat-datepicker-toggle matSuffix [for]="picker1"></mat-datepicker-toggle>
        <mat-datepicker #picker1></mat-datepicker>
      </mat-form-field>

      <mat-form-field>
        <mat-label>Fecha fin</mat-label>
        <input matInput [matDatepicker]="picker2" [(ngModel)]="forms[(layer as any).__cfg.id].value.timeEnd">
        <mat-datepicker-toggle matSuffix [for]="picker2"></mat-datepicker-toggle>
        <mat-datepicker #picker2></mat-datepicker>
      </mat-form-field>

      <button mat-raised-button color="primary"
        (click)="onApplyTime(layer, forms[(layer as any).__cfg.id].value.timeStart, forms[(layer as any).__cfg.id].value.timeEnd)">
        Aplicar tiempo
      </button>
    </div>
  </mat-expansion-panel>
  
</mat-accordion>
EOF

cat > src/app/components/layer-panel/layer-panel.component.scss << 'EOF'
.row {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin: 8px 0;
}
.opacity {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 240px;
}
EOF

# components: legend
cat > src/app/components/legend/legend.component.ts << 'EOF'
import { Component, Input, OnChanges } from '@angular/core';
import { ConfigService } from '../../core/services/config.service';
import { GeoServerService } from '../../core/services/geoserver.service';
import { WmsLikeConfig } from '../../core/models/layer-config';

@Component({
  selector: 'app-legend',
  templateUrl: './legend.component.html'
})
export class LegendComponent implements OnChanges {
  @Input() layer?: any;
  legendUrl?: string;

  constructor(private cfg: ConfigService, private gs: GeoServerService) {}

  ngOnChanges(): void {
    if (!this.layer) return;
    const c = (this.layer as any).__cfg as WmsLikeConfig;
    if (!c || (c.type !== 'wms' && c.type !== 'wmst')) {
      this.legendUrl = undefined;
      return;
    }
    const server = this.cfg.getServerById(c.serverId);
    const layerName = `${c.workspace}:${c.name}`;
    this.legendUrl = this.gs.legendUrl(server, layerName, c.defaultStyle);
  }
}
EOF

cat > src/app/components/legend/legend.component.html << 'EOF'
<div *ngIf="legendUrl">
  <img [src]="legendUrl" alt="Legend" />
  
</div>
EOF

# Map state service
cat > src/app/core/services/map-state.service.ts << 'EOF'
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
EOF

# Update layer panel TS to use MapStateService-provided layers
cat > src/app/components/layer-panel/layer-panel.component.ts << 'EOF'
import { Component, OnInit } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ConfigService } from '../../core/services/config.service';
import { LayerConfig, WmsLikeConfig } from '../../core/models/layer-config';
import { Layer } from 'ol/layer';
import TileWMS from 'ol/source/TileWMS';
import ImageWMS from 'ol/source/ImageWMS';
import { MapStateService } from '../../core/services/map-state.service';

@Component({
  selector: 'app-layer-panel',
  templateUrl: './layer-panel.component.html',
  styleUrls: ['./layer-panel.component.scss']
})
export class LayerPanelComponent implements OnInit {
  layers: Layer[] = [];
  forms: Record<string, any> = {};

  constructor(
    private fb: FormBuilder,
    private cfg: ConfigService,
    private mapState: MapStateService,
    private snack: MatSnackBar
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      await this.cfg.load();
      this.layers = this.mapState.getLayers();
      if (!this.layers.length) {
        // Map not initialized yet; wait briefly for map to set layers
        this.mapState.layers$.subscribe(ls => {
          if (ls && ls.length) {
            this.layers = ls;
            this.initForms();
          }
        });
      } else {
        this.initForms();
      }
    } catch (e: any) {
      this.snack.open(e.message || 'Error loading config', 'Close', { duration: 4000 });
    }
  }

  private initForms(): void {
    this.layers.forEach(layer => {
      const cfg = (layer as any).__cfg as LayerConfig;
      if (!cfg) return;
      this.forms[cfg.id] = this.fb.group({
        visible: [cfg.visible],
        opacity: [cfg.opacity],
        style: [(cfg as WmsLikeConfig).defaultStyle || ''],
        timeStart: [null],
        timeEnd: [null]
      });
    });
  }

  onToggleVisible(layer: Layer, checked: boolean) {
    layer.setVisible(checked);
  }

  onOpacity(layer: Layer, val: number) {
    layer.setOpacity(val);
  }

  onStyle(layer: Layer, style: string) {
    const cfg = (layer as any).__cfg as WmsLikeConfig;
    if (!cfg || (cfg.type !== 'wms' && cfg.type !== 'wmst')) return;
    const src = (layer as any).getSource() as TileWMS | ImageWMS;
    const params = src.getParams();
    params.STYLES = style || '';
    src.updateParams(params);
  }

  onApplyTime(layer: Layer, start?: Date | null, end?: Date | null) {
    const cfg = (layer as any).__cfg as WmsLikeConfig;
    if (!cfg || cfg.type !== 'wmst') return;
    const src = (layer as any).getSource() as TileWMS | ImageWMS;
    const params = src.getParams();
    if (start && end) {
      params.TIME = `${start.toISOString().split('T')[0]}/${end.toISOString().split('T')[0]}`;
    } else if (start) {
      params.TIME = start.toISOString().split('T')[0];
    } else {
      delete params.TIME;
    }
    src.updateParams(params);
  }
}
EOF

# Update app.module.ts
cat > src/app/app.module.ts << 'EOF'
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSliderModule } from '@angular/material/slider';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';

import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';
import { MapComponent } from './components/map/map.component';
import { LayerPanelComponent } from './components/layer-panel/layer-panel.component';
import { LegendComponent } from './components/legend/legend.component';

@NgModule({
  declarations: [AppComponent, MapComponent, LayerPanelComponent, LegendComponent],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    AppRoutingModule,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatSlideToggleModule,
    MatSliderModule,
    MatSelectModule,
    MatSnackBarModule,
    MatExpansionModule,
    MatDatepickerModule,
    MatNativeDateModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule {}
EOF

# Update app.component.html
cat > src/app/app.component.html << 'EOF'
<mat-toolbar color="primary">GeoSPA - Angular + OpenLayers + GeoServer</mat-toolbar>
<div class="container">
  <mat-sidenav-container>
    <mat-sidenav mode="side" opened style="width: 360px; padding: 8px;">
      <app-layer-panel></app-layer-panel>
    </mat-sidenav>
    <mat-sidenav-content>
      <div class="map-host">
        <app-map></app-map>
      </div>
    </mat-sidenav-content>
  </mat-sidenav-container>
</div>
EOF

cat > src/app/app.component.scss << 'EOF'
.container, .map-host {
  height: calc(100vh - 64px);
}
EOF

# test file
mkdir -p src/app/core/services/__tests__
cat > src/app/core/services/geoserver.service.spec.ts << 'EOF'
import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { GeoServerService } from '../geoserver.service';
import { GeoServerRef } from '../../models/layer-config';

describe('GeoServerService', () => {
  let service: GeoServerService;
  const server: GeoServerRef = {
    id: 'main', baseUrl: 'https://example.com/geoserver', wmsPath: '/wms', wfsPath: '/wfs'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(GeoServerService);
  });

  it('should build WMS base URL', () => {
    expect(service.wmsBaseUrl(server)).toBe('https://example.com/geoserver/wms');
  });

  it('should build legend URL', () => {
    const url = service.legendUrl(server, 'topp:states', 'polygon', 50000);
    expect(url).toContain('GetLegendGraphic');
    expect(url).toContain('topp%3Astates');
    expect(url).toContain('STYLE=polygon');
    expect(url).toContain('SCALE=50000');
  });
});
EOF

echo "[5/6] Ensuring Angular Material styles are loaded (using default theme)..."
# Optional: user can customize theme later. The default Angular CLI will include global styles.

echo "[6/6] Done. Next steps:"
cat << 'EOM'

1) Install remaining dependencies and start the app:
   npm install
   npm start

2) Open http://localhost:4200

3) Use the side panel to toggle layers, change styles, and set WMST time.

Notes:
- Edit assets/layers.json to add/remove layers, servers, and defaults.
- Legend uses GetLegendGraphic; WFS uses bbox strategy for incremental loading.
EOM

