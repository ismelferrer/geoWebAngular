import { FormControl, FormGroup } from '@angular/forms';
import { GeospatialValidators } from './validators';

describe('GeospatialValidators', () => {
  
  describe('latitude', () => {
    it('should accept valid latitude values', () => {
      const control = new FormControl(45.5);
      expect(GeospatialValidators.latitude(control)).toBeNull();
    });

    it('should accept boundary latitude values', () => {
      const controlMin = new FormControl(-90);
      const controlMax = new FormControl(90);
      expect(GeospatialValidators.latitude(controlMin)).toBeNull();
      expect(GeospatialValidators.latitude(controlMax)).toBeNull();
    });

    it('should reject latitude values outside range', () => {
      const controlTooLow = new FormControl(-91);
      const controlTooHigh = new FormControl(91);
      expect(GeospatialValidators.latitude(controlTooLow)).toBeTruthy();
      expect(GeospatialValidators.latitude(controlTooHigh)).toBeTruthy();
    });

    it('should reject non-numeric values', () => {
      const control = new FormControl('not a number');
      expect(GeospatialValidators.latitude(control)).toBeTruthy();
    });

    it('should accept empty values', () => {
      const control = new FormControl('');
      expect(GeospatialValidators.latitude(control)).toBeNull();
    });
  });

  describe('longitude', () => {
    it('should accept valid longitude values', () => {
      const control = new FormControl(-74.006);
      expect(GeospatialValidators.longitude(control)).toBeNull();
    });

    it('should accept boundary longitude values', () => {
      const controlMin = new FormControl(-180);
      const controlMax = new FormControl(180);
      expect(GeospatialValidators.longitude(controlMin)).toBeNull();
      expect(GeospatialValidators.longitude(controlMax)).toBeNull();
    });

    it('should reject longitude values outside range', () => {
      const controlTooLow = new FormControl(-181);
      const controlTooHigh = new FormControl(181);
      expect(GeospatialValidators.longitude(controlTooLow)).toBeTruthy();
      expect(GeospatialValidators.longitude(controlTooHigh)).toBeTruthy();
    });
  });

  describe('zoomLevel', () => {
    it('should accept valid zoom levels', () => {
      const control = new FormControl(10);
      expect(GeospatialValidators.zoomLevel(control)).toBeNull();
    });

    it('should reject zoom levels outside range', () => {
      const controlTooLow = new FormControl(-1);
      const controlTooHigh = new FormControl(21);
      expect(GeospatialValidators.zoomLevel(controlTooLow)).toBeTruthy();
      expect(GeospatialValidators.zoomLevel(controlTooHigh)).toBeTruthy();
    });

    it('should reject non-integer values', () => {
      const control = new FormControl(10.5);
      expect(GeospatialValidators.zoomLevel(control)).toBeTruthy();
    });
  });

  describe('opacity', () => {
    it('should accept valid opacity values', () => {
      const control = new FormControl(0.5);
      expect(GeospatialValidators.opacity(control)).toBeNull();
    });

    it('should accept boundary opacity values', () => {
      const controlMin = new FormControl(0);
      const controlMax = new FormControl(1);
      expect(GeospatialValidators.opacity(controlMin)).toBeNull();
      expect(GeospatialValidators.opacity(controlMax)).toBeNull();
    });

    it('should reject opacity values outside range', () => {
      const controlTooLow = new FormControl(-0.1);
      const controlTooHigh = new FormControl(1.1);
      expect(GeospatialValidators.opacity(controlTooLow)).toBeTruthy();
      expect(GeospatialValidators.opacity(controlTooHigh)).toBeTruthy();
    });
  });

  describe('url', () => {
    it('should accept valid URLs', () => {
      const control = new FormControl('https://example.com');
      expect(GeospatialValidators.url(control)).toBeNull();
    });

    it('should accept URLs with different protocols', () => {
      const httpControl = new FormControl('http://example.com');
      const httpsControl = new FormControl('https://example.com');
      expect(GeospatialValidators.url(httpControl)).toBeNull();
      expect(GeospatialValidators.url(httpsControl)).toBeNull();
    });

    it('should reject invalid URLs', () => {
      const control = new FormControl('not a url');
      expect(GeospatialValidators.url(control)).toBeTruthy();
    });
  });

  describe('wmsLayerName', () => {
    it('should accept valid WMS layer names', () => {
      const control = new FormControl('workspace:layername');
      expect(GeospatialValidators.wmsLayerName(control)).toBeNull();
    });

    it('should accept layer names with underscores and hyphens', () => {
      const control = new FormControl('my_workspace:my-layer_name');
      expect(GeospatialValidators.wmsLayerName(control)).toBeNull();
    });

    it('should reject invalid WMS layer names', () => {
      const controlNoColon = new FormControl('workspacelayername');
      const controlMultipleColons = new FormControl('workspace:layer:extra');
      expect(GeospatialValidators.wmsLayerName(controlNoColon)).toBeTruthy();
      expect(GeospatialValidators.wmsLayerName(controlMultipleColons)).toBeTruthy();
    });
  });

  describe('crsCode', () => {
    it('should accept valid EPSG codes', () => {
      const control = new FormControl('EPSG:4326');
      expect(GeospatialValidators.crsCode(control)).toBeNull();
    });

    it('should accept lowercase epsg codes', () => {
      const control = new FormControl('epsg:3857');
      expect(GeospatialValidators.crsCode(control)).toBeNull();
    });

    it('should reject invalid CRS codes', () => {
      const controlNoPrefix = new FormControl('4326');
      const controlWrongPrefix = new FormControl('SRS:4326');
      expect(GeospatialValidators.crsCode(controlNoPrefix)).toBeTruthy();
      expect(GeospatialValidators.crsCode(controlWrongPrefix)).toBeTruthy();
    });
  });

  describe('extent', () => {
    it('should accept valid extent arrays', () => {
      const control = new FormControl([-180, -90, 180, 90]);
      expect(GeospatialValidators.extent(control)).toBeNull();
    });

    it('should accept valid extent strings', () => {
      const control = new FormControl('-180,-90,180,90');
      expect(GeospatialValidators.extent(control)).toBeNull();
    });

    it('should reject extent with wrong number of values', () => {
      const control = new FormControl([1, 2, 3]);
      expect(GeospatialValidators.extent(control)).toBeTruthy();
    });

    it('should reject extent with invalid bounds', () => {
      const controlInvalidX = new FormControl([180, -90, -180, 90]); // minx > maxx
      const controlInvalidY = new FormControl([-180, 90, 180, -90]); // miny > maxy
      expect(GeospatialValidators.extent(controlInvalidX)).toBeTruthy();
      expect(GeospatialValidators.extent(controlInvalidY)).toBeTruthy();
    });
  });

  describe('dateRange', () => {
    it('should accept valid date ranges', () => {
      const formGroup = new FormGroup({
        startDate: new FormControl(new Date('2023-01-01')),
        endDate: new FormControl(new Date('2023-12-31'))
      });
      
      const validator = GeospatialValidators.dateRange('startDate', 'endDate');
      expect(validator(formGroup)).toBeNull();
    });

    it('should reject invalid date ranges', () => {
      const formGroup = new FormGroup({
        startDate: new FormControl(new Date('2023-12-31')),
        endDate: new FormControl(new Date('2023-01-01'))
      });
      
      const validator = GeospatialValidators.dateRange('startDate', 'endDate');
      expect(validator(formGroup)).toBeTruthy();
    });
  });

  describe('isoDateTime', () => {
    it('should accept valid ISO 8601 dates', () => {
      const control = new FormControl('2023-06-15T12:30:45Z');
      expect(GeospatialValidators.isoDateTime(control)).toBeNull();
    });

    it('should accept ISO dates with milliseconds', () => {
      const control = new FormControl('2023-06-15T12:30:45.123Z');
      expect(GeospatialValidators.isoDateTime(control)).toBeNull();
    });

    it('should reject invalid ISO dates', () => {
      const control = new FormControl('2023-06-15 12:30:45');
      expect(GeospatialValidators.isoDateTime(control)).toBeTruthy();
    });
  });

  describe('hexColor', () => {
    it('should accept valid hex colors', () => {
      const control6 = new FormControl('#FF0000');
      const control3 = new FormControl('#F00');
      expect(GeospatialValidators.hexColor(control6)).toBeNull();
      expect(GeospatialValidators.hexColor(control3)).toBeNull();
    });

    it('should reject invalid hex colors', () => {
      const controlNoHash = new FormControl('FF0000');
      const controlInvalidChars = new FormControl('#GG0000');
      expect(GeospatialValidators.hexColor(controlNoHash)).toBeTruthy();
      expect(GeospatialValidators.hexColor(controlInvalidChars)).toBeTruthy();
    });
  });

  describe('json', () => {
    it('should accept valid JSON', () => {
      const control = new FormControl('{"key": "value"}');
      expect(GeospatialValidators.json(control)).toBeNull();
    });

    it('should reject invalid JSON', () => {
      const control = new FormControl('{key: value}');
      expect(GeospatialValidators.json(control)).toBeTruthy();
    });
  });

  describe('positiveNumber', () => {
    it('should accept positive numbers', () => {
      const control = new FormControl(5.5);
      expect(GeospatialValidators.positiveNumber(control)).toBeNull();
    });

    it('should reject zero and negative numbers', () => {
      const controlZero = new FormControl(0);
      const controlNegative = new FormControl(-1);
      expect(GeospatialValidators.positiveNumber(controlZero)).toBeTruthy();
      expect(GeospatialValidators.positiveNumber(controlNegative)).toBeTruthy();
    });
  });

  describe('port', () => {
    it('should accept valid port numbers', () => {
      const control = new FormControl(8080);
      expect(GeospatialValidators.port(control)).toBeNull();
    });

    it('should accept boundary port numbers', () => {
      const controlMin = new FormControl(1);
      const controlMax = new FormControl(65535);
      expect(GeospatialValidators.port(controlMin)).toBeNull();
      expect(GeospatialValidators.port(controlMax)).toBeNull();
    });

    it('should reject invalid port numbers', () => {
      const controlTooLow = new FormControl(0);
      const controlTooHigh = new FormControl(65536);
      expect(GeospatialValidators.port(controlTooLow)).toBeTruthy();
      expect(GeospatialValidators.port(controlTooHigh)).toBeTruthy();
    });
  });
});