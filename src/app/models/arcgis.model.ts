export interface ArcGISService {
  currentVersion: number;
  serviceDescription: string;
  mapName: string;
  description: string;
  copyrightText: string;
  supportsDynamicLayers: boolean;
  layers: ArcGISLayer[];
  tables: ArcGISTable[];
  spatialReference: SpatialReference;
  singleFusedMapCache: boolean;
  initialExtent: Extent;
  fullExtent: Extent;
  minScale: number;
  maxScale: number;
  units: string;
  supportedImageFormatTypes: string;
  capabilities: string;
  supportedQueryFormats: string;
  exportTilesAllowed: boolean;
  supportsDatumTransformation: boolean;
  maxRecordCount: number;
  maxImageHeight: number;
  maxImageWidth: number;
  supportedExtensions: string;
}

export interface ArcGISLayer {
  id: number;
  name: string;
  type: string;
  description: string;
  geometryType: string;
  copyrightText: string;
  parentLayer: ParentLayer | null;
  subLayers: SubLayer[] | null;
  minScale: number;
  maxScale: number;
  defaultVisibility: boolean;
  extent: Extent;
  hasAttachments: boolean;
  htmlPopupType: string;
  drawingInfo?: DrawingInfo;
  hasM: boolean;
  hasZ: boolean;
  allowGeometryUpdates: boolean;
  capabilities: string;
  viewSourceUrl: string;
}

export interface ArcGISTable {
  id: number;
  name: string;
  type: string;
}

export interface SpatialReference {
  wkid: number;
  latestWkid?: number;
  wkt?: string;
}

export interface Extent {
  xmin: number;
  ymin: number;
  xmax: number;
  ymax: number;
  spatialReference: SpatialReference;
}

export interface ParentLayer {
  id: number;
  name: string;
}

export interface SubLayer {
  id: number;
  name: string;
}

export interface DrawingInfo {
  renderer: Renderer;
  transparency: number;
  labelingInfo: LabelingInfo[];
}

export interface Renderer {
  type: string;
  symbol?: Symbol;
  label?: string;
  description?: string;
}

export interface Symbol {
  type: string;
  style: string;
  color: number[];
  size?: number;
  angle?: number;
  xoffset?: number;
  yoffset?: number;
  outline?: Outline;
}

export interface Outline {
  color: number[];
  width: number;
  type: string;
  style: string;
}

export interface LabelingInfo {
  labelPlacement: string;
  labelExpression: string;
  useCodedValues: boolean;
  symbol: TextSymbol;
  minScale: number;
  maxScale: number;
}

export interface TextSymbol {
  type: string;
  color: number[];
  backgroundColor: number[];
  borderLineColor: number[];
  borderLineSize: number;
  verticalAlignment: string;
  horizontalAlignment: string;
  rightToLeft: boolean;
  angle: number;
  xoffset: number;
  yoffset: number;
  kerning: boolean;
  haloColor: number[];
  haloSize: number;
  font: Font;
}

export interface Font {
  family: string;
  size: number;
  style: string;
  weight: string;
  decoration: string;
}

export interface ArcGISExportParams {
  bbox: string;
  bboxSR?: number;
  layers?: string;
  layerDefs?: string;
  size: string;
  imageSR?: number;
  format?: string;
  transparent?: boolean;
  dpi?: number;
  time?: string;
  layerTimeOptions?: string;
  dynamicLayers?: string;
  gdbVersion?: string;
  mapScale?: number;
  rotation?: number;
  datumTransformations?: string;
  mapRangeValues?: string;
  layerRangeValues?: string;
  layerParameterValues?: string;
  historicMoment?: number;
  f?: string;
}