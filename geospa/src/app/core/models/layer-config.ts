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
