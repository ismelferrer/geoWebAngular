import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, of } from 'rxjs';
import { catchError, map, retry } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { 
  GeoServerCapabilities, 
  WMSGetMapParams, 
  WFSGetFeatureParams, 
  FeatureCollection,
  GeoServerLayer
} from '../../models/geoserver.model';
import { Layer, LayerType, LayerSource } from '../../models/layer.model';

@Injectable({
  providedIn: 'root'
})
export class GeoServerService {
  private baseUrl = environment.geoserver.baseUrl;
  private workspace = environment.geoserver.workspace;

  constructor(private http: HttpClient) {}

  /**
   * Get WMS capabilities from GeoServer
   */
  getWMSCapabilities(workspace?: string): Observable<GeoServerCapabilities> {
    const ws = workspace || this.workspace;
    const url = `${this.baseUrl}/${ws}/wms`;
    
    const params = new HttpParams()
      .set('service', 'WMS')
      .set('version', '1.3.0')
      .set('request', 'GetCapabilities');

    return this.http.get(url, { 
      params, 
      responseType: 'text',
      headers: this.getAuthHeaders()
    }).pipe(
      map(xml => this.parseWMSCapabilities(xml)),
      retry(2),
      catchError(this.handleError)
    );
  }

  /**
   * Get WFS capabilities from GeoServer
   */
  getWFSCapabilities(workspace?: string): Observable<any> {
    const ws = workspace || this.workspace;
    const url = `${this.baseUrl}/${ws}/wfs`;
    
    const params = new HttpParams()
      .set('service', 'WFS')
      .set('version', '2.0.0')
      .set('request', 'GetCapabilities');

    return this.http.get(url, { 
      params, 
      responseType: 'text',
      headers: this.getAuthHeaders()
    }).pipe(
      map(xml => this.parseWFSCapabilities(xml)),
      retry(2),
      catchError(this.handleError)
    );
  }

  /**
   * Get available layers from workspace
   */
  getLayers(workspace?: string): Observable<Layer[]> {
    return this.getWMSCapabilities(workspace).pipe(
      map(capabilities => this.convertCapabilitiesToLayers(capabilities)),
      catchError(error => {
        console.error('Error getting layers:', error);
        return of([]);
      })
    );
  }

  /**
   * Get layer information
   */
  getLayerInfo(layerName: string, workspace?: string): Observable<any> {
    const ws = workspace || this.workspace;
    const url = `${this.baseUrl}/rest/layers/${ws}:${layerName}.json`;

    return this.http.get(url, { headers: this.getAuthHeaders() }).pipe(
      retry(2),
      catchError(this.handleError)
    );
  }

  /**
   * Get features from WFS
   */
  getFeatures(params: WFSGetFeatureParams, workspace?: string): Observable<FeatureCollection> {
    const ws = workspace || this.workspace;
    const url = `${this.baseUrl}/${ws}/wfs`;

    const httpParams = new HttpParams({ fromObject: params as any });

    return this.http.get<FeatureCollection>(url, { 
      params: httpParams,
      headers: this.getAuthHeaders()
    }).pipe(
      retry(2),
      catchError(this.handleError)
    );
  }

  /**
   * Get feature info from WMS
   */
  getFeatureInfo(params: any, workspace?: string): Observable<any> {
    const ws = workspace || this.workspace;
    const url = `${this.baseUrl}/${ws}/wms`;

    const queryParams = {
      ...params,
      service: 'WMS',
      version: '1.3.0',
      request: 'GetFeatureInfo',
      info_format: 'application/json'
    };

    const httpParams = new HttpParams({ fromObject: queryParams });

    return this.http.get(url, { 
      params: httpParams,
      headers: this.getAuthHeaders()
    }).pipe(
      retry(2),
      catchError(this.handleError)
    );
  }

  /**
   * Build WMS GetMap URL
   */
  buildWMSUrl(params: WMSGetMapParams, workspace?: string): string {
    const ws = workspace || this.workspace;
    const baseUrl = `${this.baseUrl}/${ws}/wms`;
    
    const queryParams = new HttpParams({ fromObject: params as any });
    return `${baseUrl}?${queryParams.toString()}`;
  }

  /**
   * Get layer legend URL
   */
  getLegendUrl(layerName: string, style?: string, workspace?: string): string {
    const ws = workspace || this.workspace;
    const baseUrl = `${this.baseUrl}/${ws}/wms`;
    
    let params = new HttpParams()
      .set('service', 'WMS')
      .set('version', '1.3.0')
      .set('request', 'GetLegendGraphic')
      .set('layer', layerName)
      .set('format', 'image/png')
      .set('width', '20')
      .set('height', '20');

    if (style) {
      params = params.set('style', style);
    }

    return `${baseUrl}?${params.toString()}`;
  }

  /**
   * Get available styles for a layer
   */
  getLayerStyles(layerName: string, workspace?: string): Observable<any[]> {
    const ws = workspace || this.workspace;
    const url = `${this.baseUrl}/rest/layers/${ws}:${layerName}/styles.json`;

    return this.http.get<any>(url, { headers: this.getAuthHeaders() }).pipe(
      map(response => response.styles?.style || []),
      retry(2),
      catchError(this.handleError)
    );
  }

  /**
   * Test connection to GeoServer
   */
  testConnection(): Observable<boolean> {
    const url = `${this.baseUrl}/rest/about/version.json`;

    return this.http.get(url, { headers: this.getAuthHeaders() }).pipe(
      map(() => true),
      catchError(() => of(false))
    );
  }

  /**
   * Get authentication headers
   */
  private getAuthHeaders(): { [key: string]: string } {
    const credentials = environment.geoserver.credentials;
    const auth = btoa(`${credentials.username}:${credentials.password}`);
    
    return {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Parse WMS capabilities XML
   */
  private parseWMSCapabilities(xml: string): GeoServerCapabilities {
    // This is a simplified parser. In a real application,
    // you might want to use a proper XML parser library
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, 'text/xml');

    const capability = doc.querySelector('Capability');
    const service = doc.querySelector('Service');
    
    const layers: GeoServerLayer[] = [];
    const layerElements = doc.querySelectorAll('Layer[queryable="1"]');
    
    layerElements.forEach(layerEl => {
      const name = layerEl.querySelector('Name')?.textContent;
      const title = layerEl.querySelector('Title')?.textContent;
      const abstract = layerEl.querySelector('Abstract')?.textContent;
      
      if (name && title) {
        layers.push({
          name,
          title,
          abstract: abstract || '',
          keywords: [],
          crs: ['EPSG:4326', 'EPSG:3857'],
          boundingBox: {
            crs: 'EPSG:4326',
            minx: -180,
            miny: -90,
            maxx: 180,
            maxy: 90
          },
          style: [],
          queryable: true,
          opaque: false,
          noSubsets: false,
          fixedWidth: 0,
          fixedHeight: 0
        });
      }
    });

    return {
      version: '1.3.0',
      title: service?.querySelector('Title')?.textContent || 'GeoServer',
      abstract: service?.querySelector('Abstract')?.textContent || '',
      layers,
      request: {
        getCapabilities: { format: ['text/xml'], dcpType: [] },
        getMap: { format: ['image/png', 'image/jpeg'], dcpType: [] },
        getFeatureInfo: { format: ['application/json', 'text/html'], dcpType: [] }
      }
    };
  }

  /**
   * Parse WFS capabilities XML
   */
  private parseWFSCapabilities(xml: string): any {
    // Simplified WFS capabilities parser
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, 'text/xml');
    
    // Extract feature types
    const featureTypes: any[] = [];
    const featureTypeElements = doc.querySelectorAll('FeatureType');
    
    featureTypeElements.forEach(ft => {
      const name = ft.querySelector('Name')?.textContent;
      const title = ft.querySelector('Title')?.textContent;
      
      if (name && title) {
        featureTypes.push({
          name,
          title,
          defaultCRS: ft.querySelector('DefaultCRS')?.textContent || 'EPSG:4326'
        });
      }
    });

    return {
      version: '2.0.0',
      featureTypes
    };
  }

  /**
   * Convert capabilities to Layer objects
   */
  private convertCapabilitiesToLayers(capabilities: GeoServerCapabilities): Layer[] {
    return capabilities.layers.map((geoLayer, index) => ({
      id: `geoserver_${geoLayer.name}`,
      name: geoLayer.name,
      title: geoLayer.title,
      description: geoLayer.abstract,
      type: LayerType.WMS,
      source: LayerSource.GEOSERVER,
      visible: false,
      opacity: 1,
      zIndex: index + 1,
      projection: geoLayer.crs[0] || 'EPSG:3857',
      extent: [
        geoLayer.boundingBox.minx,
        geoLayer.boundingBox.miny,
        geoLayer.boundingBox.maxx,
        geoLayer.boundingBox.maxy
      ],
      metadata: {
        keywords: geoLayer.keywords,
        abstract: geoLayer.abstract,
        crs: geoLayer.crs,
        legendUrl: this.getLegendUrl(geoLayer.name)
      },
      params: {
        layers: geoLayer.name,
        format: 'image/png',
        transparent: true,
        version: '1.3.0'
      }
    }));
  }

  /**
   * Handle HTTP errors
   */
  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'Error desconocido';
    
    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = `Error: ${error.error.message}`;
    } else {
      // Server-side error
      errorMessage = `Código de error: ${error.status}\nMensaje: ${error.message}`;
    }
    
    console.error('GeoServer Error:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }
}