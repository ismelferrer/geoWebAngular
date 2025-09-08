import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, of } from 'rxjs';
import { catchError, map, retry } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { 
  ArcGISService as ArcGISServiceModel, 
  ArcGISLayer, 
  ArcGISExportParams 
} from '../../models/arcgis.model';
import { Layer, LayerType, LayerSource } from '../../models/layer.model';

@Injectable({
  providedIn: 'root'
})
export class ArcGISService {
  private baseUrl = environment.arcgis.baseUrl;
  private apiKey = environment.arcgis.apiKey;

  constructor(private http: HttpClient) {}

  /**
   * Get service information from ArcGIS REST endpoint
   */
  getServiceInfo(serviceUrl: string): Observable<ArcGISServiceModel> {
    const url = `${serviceUrl}?f=json`;
    const params = this.apiKey ? new HttpParams().set('token', this.apiKey) : new HttpParams();

    return this.http.get<ArcGISServiceModel>(url, { params }).pipe(
      retry(2),
      catchError(this.handleError)
    );
  }

  /**
   * Get layer information from ArcGIS service
   */
  getLayerInfo(serviceUrl: string, layerId: number): Observable<ArcGISLayer> {
    const url = `${serviceUrl}/${layerId}?f=json`;
    const params = this.apiKey ? new HttpParams().set('token', this.apiKey) : new HttpParams();

    return this.http.get<ArcGISLayer>(url, { params }).pipe(
      retry(2),
      catchError(this.handleError)
    );
  }

  /**
   * Get available layers from ArcGIS service
   */
  getLayers(serviceUrl: string): Observable<Layer[]> {
    return this.getServiceInfo(serviceUrl).pipe(
      map(serviceInfo => this.convertArcGISLayersToLayers(serviceInfo, serviceUrl)),
      catchError(error => {
        console.error('Error getting ArcGIS layers:', error);
        return of([]);
      })
    );
  }

  /**
   * Build ArcGIS export map URL
   */
  buildExportMapUrl(serviceUrl: string, params: ArcGISExportParams): string {
    const exportUrl = `${serviceUrl}/export`;
    const queryParams = new HttpParams({ fromObject: { ...params, f: 'image' } as any });
    
    if (this.apiKey) {
      queryParams.set('token', this.apiKey);
    }
    
    return `${exportUrl}?${queryParams.toString()}`;
  }

  /**
   * Query features from ArcGIS layer
   */
  queryFeatures(serviceUrl: string, layerId: number, queryParams: any): Observable<any> {
    const url = `${serviceUrl}/${layerId}/query`;
    
    let params = new HttpParams({ fromObject: { ...queryParams, f: 'json' } });
    if (this.apiKey) {
      params = params.set('token', this.apiKey);
    }

    return this.http.get(url, { params }).pipe(
      retry(2),
      catchError(this.handleError)
    );
  }

  /**
   * Identify features at a point
   */
  identify(serviceUrl: string, geometry: any, options: any = {}): Observable<any> {
    const url = `${serviceUrl}/identify`;
    
    const defaultOptions = {
      geometry: JSON.stringify(geometry),
      geometryType: 'esriGeometryPoint',
      sr: '4326',
      layers: 'all',
      tolerance: 3,
      mapExtent: '',
      imageDisplay: '400,400,96',
      returnGeometry: true,
      f: 'json'
    };

    let params = new HttpParams({ fromObject: { ...defaultOptions, ...options } });
    if (this.apiKey) {
      params = params.set('token', this.apiKey);
    }

    return this.http.get(url, { params }).pipe(
      retry(2),
      catchError(this.handleError)
    );
  }

  /**
   * Get legend information
   */
  getLegend(serviceUrl: string): Observable<any> {
    const url = `${serviceUrl}/legend`;
    let params = new HttpParams().set('f', 'json');
    
    if (this.apiKey) {
      params = params.set('token', this.apiKey);
    }

    return this.http.get(url, { params }).pipe(
      retry(2),
      catchError(this.handleError)
    );
  }

  /**
   * Test connection to ArcGIS service
   */
  testConnection(serviceUrl: string): Observable<boolean> {
    return this.getServiceInfo(serviceUrl).pipe(
      map(() => true),
      catchError(() => of(false))
    );
  }

  /**
   * Get popular ArcGIS Online basemaps
   */
  getBasemaps(): Layer[] {
    return [
      {
        id: 'arcgis_world_imagery',
        name: 'World_Imagery',
        title: 'World Imagery',
        description: 'World Imagery provides one meter or better satellite and aerial imagery in many parts of the world and lower resolution satellite imagery worldwide.',
        type: LayerType.XYZ,
        source: LayerSource.ARCGIS,
        visible: false,
        opacity: 1,
        zIndex: 0,
        params: {
          url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        }
      },
      {
        id: 'arcgis_world_street_map',
        name: 'World_Street_Map',
        title: 'World Street Map',
        description: 'This worldwide street map presents highway-level data for the world.',
        type: LayerType.XYZ,
        source: LayerSource.ARCGIS,
        visible: false,
        opacity: 1,
        zIndex: 0,
        params: {
          url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}'
        }
      },
      {
        id: 'arcgis_world_topographic',
        name: 'World_Topo_Map',
        title: 'World Topographic Map',
        description: 'This map is designed to be used as a basemap by GIS professionals and as a reference map by anyone.',
        type: LayerType.XYZ,
        source: LayerSource.ARCGIS,
        visible: false,
        opacity: 1,
        zIndex: 0,
        params: {
          url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}'
        }
      },
      {
        id: 'arcgis_world_terrain',
        name: 'World_Terrain_Base',
        title: 'World Terrain Base',
        description: 'This map is designed to be used as a basemap by GIS professionals and as a reference map by anyone.',
        type: LayerType.XYZ,
        source: LayerSource.ARCGIS,
        visible: false,
        opacity: 1,
        zIndex: 0,
        params: {
          url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Terrain_Base/MapServer/tile/{z}/{y}/{x}'
        }
      }
    ];
  }

  /**
   * Convert ArcGIS service layers to Layer objects
   */
  private convertArcGISLayersToLayers(serviceInfo: ArcGISServiceModel, serviceUrl: string): Layer[] {
    if (!serviceInfo.layers) {
      return [];
    }

    return serviceInfo.layers.map(arcgisLayer => ({
      id: `arcgis_${serviceUrl.replace(/[^a-zA-Z0-9]/g, '_')}_${arcgisLayer.id}`,
      name: arcgisLayer.name,
      title: arcgisLayer.name,
      description: arcgisLayer.description,
      type: LayerType.WMS, // ArcGIS services can be consumed as WMS-like
      source: LayerSource.ARCGIS,
      visible: arcgisLayer.defaultVisibility,
      opacity: 1,
      zIndex: arcgisLayer.id + 1,
      minZoom: this.scaleToZoom(arcgisLayer.maxScale),
      maxZoom: this.scaleToZoom(arcgisLayer.minScale),
      extent: arcgisLayer.extent ? [
        arcgisLayer.extent.xmin,
        arcgisLayer.extent.ymin,
        arcgisLayer.extent.xmax,
        arcgisLayer.extent.ymax
      ] : undefined,
      projection: `EPSG:${arcgisLayer.extent?.spatialReference?.wkid || 4326}`,
      metadata: {
        abstract: arcgisLayer.description,
        attribution: serviceInfo.copyrightText,
        crs: [`EPSG:${arcgisLayer.extent?.spatialReference?.wkid || 4326}`]
      },
      params: {
        serviceUrl,
        layerId: arcgisLayer.id,
        format: 'png32',
        transparent: true,
        bboxSR: arcgisLayer.extent?.spatialReference?.wkid || 4326,
        imageSR: arcgisLayer.extent?.spatialReference?.wkid || 4326
      }
    }));
  }

  /**
   * Convert scale to approximate zoom level
   */
  private scaleToZoom(scale: number): number | undefined {
    if (!scale || scale === 0) return undefined;
    
    // Approximate conversion from scale to zoom level
    // This is a rough approximation and may vary based on projection
    const zoom = Math.round(Math.log2(591657527.591555 / scale));
    return Math.max(0, Math.min(20, zoom));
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
      if (error.error && error.error.error) {
        errorMessage = `ArcGIS Error: ${error.error.error.message} (Code: ${error.error.error.code})`;
      } else {
        errorMessage = `Código de error: ${error.status}\nMensaje: ${error.message}`;
      }
    }
    
    console.error('ArcGIS Error:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }
}