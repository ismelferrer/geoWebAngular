export interface GeoServerCapabilities {
  version: string;
  title: string;
  abstract: string;
  layers: GeoServerLayer[];
  request: GeoServerRequest;
}

export interface GeoServerLayer {
  name: string;
  title: string;
  abstract: string;
  keywords: string[];
  crs: string[];
  boundingBox: BoundingBox;
  style: GeoServerStyle[];
  queryable: boolean;
  opaque: boolean;
  noSubsets: boolean;
  fixedWidth: number;
  fixedHeight: number;
  dimensions?: LayerDimension[];
}

export interface BoundingBox {
  crs: string;
  minx: number;
  miny: number;
  maxx: number;
  maxy: number;
}

export interface GeoServerStyle {
  name: string;
  title: string;
  abstract: string;
  legendURL?: LegendURL[];
}

export interface LegendURL {
  format: string;
  width: number;
  height: number;
  onlineResource: string;
}

export interface LayerDimension {
  name: string;
  units: string;
  unitSymbol: string;
  default: string;
  multipleValues: boolean;
  nearestValue: boolean;
  current: boolean;
  values: string;
}

export interface GeoServerRequest {
  getCapabilities: RequestMethod;
  getMap: RequestMethod;
  getFeatureInfo: RequestMethod;
}

export interface RequestMethod {
  format: string[];
  dcpType: DCPType[];
}

export interface DCPType {
  http: {
    get: OnlineResource;
    post?: OnlineResource;
  };
}

export interface OnlineResource {
  onlineResource: string;
}

export interface WMSGetMapParams {
  service: string;
  version: string;
  request: string;
  layers: string;
  styles?: string;
  crs: string;
  bbox: string;
  width: number;
  height: number;
  format: string;
  transparent?: boolean;
  time?: string;
  elevation?: string;
  [key: string]: any;
}

export interface WFSGetFeatureParams {
  service: string;
  version: string;
  request: string;
  typeName: string;
  outputFormat?: string;
  maxFeatures?: number;
  startIndex?: number;
  bbox?: string;
  crs?: string;
  filter?: string;
  propertyName?: string;
  sortBy?: string;
}

export interface FeatureCollection {
  type: string;
  features: Feature[];
  totalFeatures?: number;
  numberMatched?: number;
  numberReturned?: number;
  timeStamp?: string;
  crs?: any;
}

export interface Feature {
  type: string;
  id: string;
  geometry: any;
  properties: { [key: string]: any };
}