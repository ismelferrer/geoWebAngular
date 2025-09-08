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
