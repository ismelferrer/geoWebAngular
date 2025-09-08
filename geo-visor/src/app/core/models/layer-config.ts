export type LayerKind = 'WMS' | 'WFS' | 'WMTS';

export interface BaseLayerConfig {
  id: string;
  title: string;
  kind: LayerKind;
  visible?: boolean;
  opacity?: number;
  zIndex?: number;
}

export interface WmsLayerConfig extends BaseLayerConfig {
  kind: 'WMS';
  url: string;
  layers: string;
  version?: '1.1.1' | '1.3.0';
  styles?: string;
  sldBody?: string;
  sldUrl?: string;
  format?: string; // e.g. image/png
  transparent?: boolean;
  time?: string; // ISO date or range
}

export interface WfsLayerConfig extends BaseLayerConfig {
  kind: 'WFS';
  url: string;
  typeName: string;
  version?: '1.0.0' | '1.1.0' | '2.0.0';
  outputFormat?: string; // application/json
  maxFeatures?: number;
  style?: {
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    circleRadius?: number;
  };
}

export interface WmtsLayerConfig extends BaseLayerConfig {
  kind: 'WMTS';
  capabilitiesUrl: string; // URL to WMTS GetCapabilities
  layer: string;
  matrixSet?: string;
  style?: string;
  format?: string; // image/png
  time?: string; // ISO date or range
  timeParamKey?: string; // default 'TIME'
}

export type AnyLayerConfig = WmsLayerConfig | WfsLayerConfig | WmtsLayerConfig;

