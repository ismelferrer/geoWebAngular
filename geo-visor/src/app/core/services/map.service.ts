import { Injectable } from '@angular/core';
import OlMap from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import TileArcGISRest from 'ol/source/TileArcGISRest';
import { defaults as defaultControls, ScaleLine, ZoomSlider } from 'ol/control';
import { fromLonLat } from 'ol/proj';
import { AnyLayerConfig, WmsLayerConfig, WmtsLayerConfig, WfsLayerConfig } from '../models/layer-config';
import TileWMS from 'ol/source/TileWMS';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import GeoJSON from 'ol/format/GeoJSON';
import { Fill, Stroke, Style, Circle as CircleStyle } from 'ol/style';
import WMTS, { optionsFromCapabilities } from 'ol/source/WMTS';

@Injectable({ providedIn: 'root' })
export class MapService {
  private map?: OlMap;
  private baseLayer?: TileLayer<TileArcGISRest>;
  private idToLayer: Map<string, any> = new Map();

  init(target: HTMLElement): void {
    if (this.map) {
      this.map.setTarget(target);
      return;
    }

    this.baseLayer = new TileLayer({
      source: new TileArcGISRest({
        url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer'
      }),
      visible: true,
    });

    this.map = new OlMap({
      target,
      layers: [this.baseLayer],
      controls: defaultControls().extend([
        new ScaleLine(),
        new ZoomSlider(),
      ]),
      view: new View({
        center: fromLonLat([-3.70379, 40.41678]),
        zoom: 6,
        minZoom: 2,
        maxZoom: 20,
      }),
    });
  }

  getMap(): OlMap | undefined { return this.map; }

  setBasemapVisibility(visible: boolean): void {
    this.baseLayer?.setVisible(visible);
  }

  setBasemapOpacity(opacity: number): void {
    this.baseLayer?.setOpacity(opacity);
  }

  async addOrUpdateLayer(config: AnyLayerConfig): Promise<void> {
    if (!this.map) return;
    const existing = this.idToLayer.get(config.id);
    if (existing) {
      // update basic props
      existing.setOpacity(config.opacity ?? 1);
      existing.setVisible(config.visible ?? true);
      if (typeof config.zIndex === 'number') existing.setZIndex(config.zIndex);
      return;
    }

    let layer: any | undefined;
    if (config.kind === 'WMS') {
      layer = this.createWmsLayer(config);
    } else if (config.kind === 'WFS') {
      layer = this.createWfsLayer(config);
    } else if (config.kind === 'WMTS') {
      layer = await this.createWmtsLayer(config);
    }

    if (layer) {
      layer.setOpacity(config.opacity ?? 1);
      layer.setVisible(config.visible ?? true);
      if (typeof config.zIndex === 'number') layer.setZIndex(config.zIndex);
      this.map.addLayer(layer);
      this.idToLayer.set(config.id, layer);
    }
  }

  removeLayer(id: string): void {
    if (!this.map) return;
    const layer = this.idToLayer.get(id);
    if (layer) {
      this.map.removeLayer(layer);
      this.idToLayer.delete(id);
    }
  }

  private createWmsLayer(config: WmsLayerConfig): TileLayer<TileWMS> {
    const params: any = {
      LAYERS: config.layers,
      VERSION: config.version ?? '1.3.0',
      FORMAT: config.format ?? 'image/png',
      TRANSPARENT: String(config.transparent ?? true),
    };
    if (config.styles) params.STYLES = config.styles;
    if (config.sldBody) params.SLD_BODY = config.sldBody;
    if (config.sldUrl) params.SLD = config.sldUrl;
    if (config.time) params.TIME = config.time;

    return new TileLayer({
      source: new TileWMS({
        url: config.url,
        params,
        serverType: 'geoserver',
        crossOrigin: 'anonymous',
      })
    });
  }

  private createWfsLayer(config: WfsLayerConfig): VectorLayer<VectorSource> {
    const url = new URL(config.url);
    url.searchParams.set('service', 'WFS');
    url.searchParams.set('request', 'GetFeature');
    url.searchParams.set('typenames', config.typeName);
    url.searchParams.set('outputFormat', config.outputFormat ?? 'application/json');

    const source = new VectorSource({
      url: url.toString(),
      format: new GeoJSON(),
    });

    const style = new Style({
      fill: new Fill({ color: config.style?.fill ?? 'rgba(56,189,248,0.2)' }),
      stroke: new Stroke({ color: config.style?.stroke ?? '#0891b2', width: config.style?.strokeWidth ?? 1.5 }),
      image: new CircleStyle({ radius: config.style?.circleRadius ?? 5, fill: new Fill({ color: config.style?.fill ?? '#38bdf8' }), stroke: new Stroke({ color: config.style?.stroke ?? '#0369a1', width: 1 }) })
    });

    return new VectorLayer({ source, style });
  }

  private async createWmtsLayer(config: WmtsLayerConfig): Promise<TileLayer<WMTS> | undefined> {
    try {
      const response = await fetch(config.capabilitiesUrl);
      const text = await response.text();
      const parser = new (await import('ol/format/WMTSCapabilities')).default();
      const capabilities = parser.read(text);
      const options = optionsFromCapabilities(capabilities, {
        layer: config.layer,
        matrixSet: config.matrixSet,
        format: config.format,
        style: config.style,
      });
      if (!options) return undefined;
      const source = new WMTS(options);
      // Nota: WMTS en OL no soporta updateParams; el parámetro temporal debe ir en la plantilla de URL/capabilities
      return new TileLayer({ source });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error creando WMTS', error);
      return undefined;
    }
  }
}

