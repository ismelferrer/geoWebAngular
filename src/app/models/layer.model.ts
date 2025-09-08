export interface Layer {
  id: string;
  name: string;
  title: string;
  description?: string;
  type: LayerType;
  source: LayerSource;
  visible: boolean;
  opacity: number;
  zIndex: number;
  minZoom?: number;
  maxZoom?: number;
  extent?: number[];
  projection?: string;
  style?: LayerStyle;
  temporal?: TemporalConfig;
  metadata?: LayerMetadata;
  params?: { [key: string]: any };
}

export enum LayerType {
  WMS = 'wms',
  WFS = 'wfs',
  WMTS = 'wmts',
  XYZ = 'xyz',
  VECTOR = 'vector',
  RASTER = 'raster'
}

export enum LayerSource {
  GEOSERVER = 'geoserver',
  ARCGIS = 'arcgis',
  OSM = 'osm',
  CUSTOM = 'custom'
}

export interface LayerStyle {
  sldUrl?: string;
  sldBody?: string;
  styleName?: string;
  styles?: string[];
}

export interface TemporalConfig {
  enabled: boolean;
  timeParameter: string;
  timeFormat: string;
  timeRange: {
    start: Date;
    end: Date;
  };
  currentTime?: Date;
  timeStep?: string;
}

export interface LayerMetadata {
  keywords?: string[];
  abstract?: string;
  attribution?: string;
  legendUrl?: string;
  metadataUrl?: string;
  crs?: string[];
}

export interface LayerGroup {
  id: string;
  name: string;
  title: string;
  description?: string;
  expanded: boolean;
  layers: Layer[];
}

export interface MapConfig {
  id: string;
  name: string;
  title: string;
  description?: string;
  center: number[];
  zoom: number;
  projection: string;
  baseLayers: Layer[];
  overlayLayers: LayerGroup[];
  controls?: MapControls;
}

export interface MapControls {
  zoom: boolean;
  attribution: boolean;
  scaleLine: boolean;
  mousePosition: boolean;
  fullScreen: boolean;
  overviewMap: boolean;
}