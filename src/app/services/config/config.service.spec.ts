import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ConfigService } from './config.service';
import { MapConfig, LayerType, LayerSource } from '../../models/layer.model';

describe('ConfigService', () => {
  let service: ConfigService;
  let httpMock: HttpTestingController;

  const mockConfig: MapConfig = {
    id: 'test',
    name: 'test',
    title: 'Test Configuration',
    center: [0, 0],
    zoom: 5,
    projection: 'EPSG:3857',
    baseLayers: [
      {
        id: 'osm',
        name: 'osm',
        title: 'OpenStreetMap',
        type: LayerType.XYZ,
        source: LayerSource.OSM,
        visible: true,
        opacity: 1,
        zIndex: 0
      }
    ],
    overlayLayers: [],
    controls: {
      zoom: true,
      attribution: true,
      scaleLine: true,
      mousePosition: true,
      fullScreen: true,
      overviewMap: false
    }
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ConfigService]
    });
    
    service = TestBed.inject(ConfigService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should load configurations', () => {
    const mockConfigs = [mockConfig];

    service.loadConfigs().subscribe(configs => {
      expect(configs).toEqual(mockConfigs);
      expect(configs.length).toBe(1);
    });

    const req = httpMock.expectOne('assets/config/map-configs.json');
    expect(req.request.method).toBe('GET');
    req.flush(mockConfigs);
  });

  it('should load specific configuration', () => {
    service.loadConfig('test').subscribe(config => {
      expect(config).toEqual(mockConfig);
    });

    const req = httpMock.expectOne('assets/config/test.json');
    expect(req.request.method).toBe('GET');
    req.flush(mockConfig);
  });

  it('should update layer visibility', () => {
    service['currentConfigSubject'].next(mockConfig);
    
    service.updateLayerVisibility('osm', false);
    
    const currentConfig = service.getCurrentConfig();
    expect(currentConfig?.baseLayers[0].visible).toBe(false);
  });

  it('should update layer opacity', () => {
    service['currentConfigSubject'].next(mockConfig);
    
    service.updateLayerOpacity('osm', 0.5);
    
    const currentConfig = service.getCurrentConfig();
    expect(currentConfig?.baseLayers[0].opacity).toBe(0.5);
  });

  it('should handle configuration loading errors gracefully', () => {
    service.loadConfigs().subscribe(configs => {
      expect(configs.length).toBeGreaterThan(0);
      expect(configs[0].id).toBe('default');
    });

    const req = httpMock.expectOne('assets/config/map-configs.json');
    req.error(new ErrorEvent('Network error'));
  });

  it('should save configuration', () => {
    service.saveConfig(mockConfig).subscribe(result => {
      expect(result).toBe(true);
    });

    const currentConfig = service.getCurrentConfig();
    expect(currentConfig).toEqual(mockConfig);
  });

  it('should add new layer', () => {
    const newLayer = {
      id: 'new-layer',
      name: 'new-layer',
      title: 'New Layer',
      type: LayerType.WMS,
      source: LayerSource.GEOSERVER,
      visible: false,
      opacity: 1,
      zIndex: 10
    };

    service['currentConfigSubject'].next(mockConfig);
    service.addLayer(newLayer);

    const currentConfig = service.getCurrentConfig();
    expect(currentConfig?.overlayLayers.length).toBeGreaterThan(0);
  });

  it('should remove layer', () => {
    service['currentConfigSubject'].next(mockConfig);
    service.removeLayer('osm');

    const currentConfig = service.getCurrentConfig();
    expect(currentConfig?.baseLayers.length).toBe(0);
  });
});