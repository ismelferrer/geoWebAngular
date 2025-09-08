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
