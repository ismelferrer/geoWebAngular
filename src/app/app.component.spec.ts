import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { MatSnackBarModule } from '@angular/material/snack-bar';

import { AppComponent } from './app.component';
import { ConfigService } from './services/config/config.service';
import { GeoServerService } from './services/geoserver/geoserver.service';
import { ArcGISService } from './services/arcgis/arcgis.service';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        AppComponent,
        NoopAnimationsModule,
        HttpClientTestingModule,
        MatSnackBarModule
      ],
      providers: [
        ConfigService,
        GeoServerService,
        ArcGISService
      ]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should initialize with default values', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    
    expect(app.currentConfig).toBeNull();
    expect(app.map).toBeNull();
    expect(app.loading).toBe(false);
    expect(app.showNavigationTools).toBe(true);
    expect(app.geoserverConnected).toBe(false);
    expect(app.arcgisConnected).toBe(false);
  });

  it('should render toolbar with title', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.app-title')?.textContent).toContain('Geospatial Viewer');
  });

  it('should toggle navigation tools', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    
    const initialState = app.showNavigationTools;
    app.toggleNavigationTools();
    expect(app.showNavigationTools).toBe(!initialState);
  });

  it('should handle layer visibility change', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    
    const mockLayer = {
      id: 'test-layer',
      name: 'test',
      title: 'Test Layer',
      type: 'wms' as any,
      source: 'geoserver' as any,
      visible: true,
      opacity: 1,
      zIndex: 1
    };

    // Should not throw error even without map component
    expect(() => {
      app.onLayerVisibilityChanged({ layer: mockLayer, visible: false });
    }).not.toThrow();
  });

  it('should handle layer opacity change', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    
    const mockLayer = {
      id: 'test-layer',
      name: 'test',
      title: 'Test Layer',
      type: 'wms' as any,
      source: 'geoserver' as any,
      visible: true,
      opacity: 1,
      zIndex: 1
    };

    // Should not throw error even without map component
    expect(() => {
      app.onLayerOpacityChanged({ layer: mockLayer, opacity: 0.5 });
    }).not.toThrow();
  });

  it('should get visible layers', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    
    // Initially should return empty array
    const visibleLayers = app.getVisibleLayers();
    expect(visibleLayers).toEqual([]);
  });

  it('should handle map ready event', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    
    const mockMap = {} as any; // Mock OpenLayers Map
    
    app.onMapReady(mockMap);
    expect(app.map).toBe(mockMap);
  });

  it('should handle time change event', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    
    const mockLayer = {
      id: 'temporal-layer',
      name: 'temporal',
      title: 'Temporal Layer',
      type: 'wms' as any,
      source: 'geoserver' as any,
      visible: true,
      opacity: 1,
      zIndex: 1,
      temporal: {
        enabled: true,
        timeParameter: 'time',
        timeFormat: 'ISO8601',
        timeRange: {
          start: new Date('2023-01-01'),
          end: new Date('2023-12-31')
        },
        currentTime: new Date('2023-06-15')
      }
    };

    const testTime = new Date('2023-06-15');
    
    app.onTimeChanged({ layer: mockLayer, time: testTime });
    expect(mockLayer.temporal?.currentTime).toBe(testTime);
  });
});