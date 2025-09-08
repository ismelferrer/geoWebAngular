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
