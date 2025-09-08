import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { GeoServerService } from '../geoserver.service';
import { GeoServerRef } from '../../models/layer-config';

describe('GeoServerService', () => {
  let service: GeoServerService;
  const server: GeoServerRef = {
    id: 'main', baseUrl: 'https://example.com/geoserver', wmsPath: '/wms', wfsPath: '/wfs'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(GeoServerService);
  });

  it('should build WMS base URL', () => {
    expect(service.wmsBaseUrl(server)).toBe('https://example.com/geoserver/wms');
  });

  it('should build legend URL', () => {
    const url = service.legendUrl(server, 'topp:states', 'polygon', 50000);
    expect(url).toContain('GetLegendGraphic');
    expect(url).toContain('topp%3Astates');
    expect(url).toContain('STYLE=polygon');
    expect(url).toContain('SCALE=50000');
  });
});
