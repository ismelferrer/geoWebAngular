import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Custom validators for geospatial application
 */
export class GeospatialValidators {
  
  /**
   * Validate latitude values (-90 to 90)
   */
  static latitude(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined || control.value === '') {
      return null;
    }
    
    const value = parseFloat(control.value);
    if (isNaN(value)) {
      return { latitude: { message: 'Debe ser un número válido' } };
    }
    
    if (value < -90 || value > 90) {
      return { latitude: { message: 'La latitud debe estar entre -90 y 90 grados' } };
    }
    
    return null;
  }

  /**
   * Validate longitude values (-180 to 180)
   */
  static longitude(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined || control.value === '') {
      return null;
    }
    
    const value = parseFloat(control.value);
    if (isNaN(value)) {
      return { longitude: { message: 'Debe ser un número válido' } };
    }
    
    if (value < -180 || value > 180) {
      return { longitude: { message: 'La longitud debe estar entre -180 y 180 grados' } };
    }
    
    return null;
  }

  /**
   * Validate zoom level (0 to 20)
   */
  static zoomLevel(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined || control.value === '') {
      return null;
    }
    
    const value = parseInt(control.value);
    if (isNaN(value)) {
      return { zoomLevel: { message: 'Debe ser un número entero válido' } };
    }
    
    if (value < 0 || value > 20) {
      return { zoomLevel: { message: 'El nivel de zoom debe estar entre 0 y 20' } };
    }
    
    return null;
  }

  /**
   * Validate opacity values (0 to 1)
   */
  static opacity(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined || control.value === '') {
      return null;
    }
    
    const value = parseFloat(control.value);
    if (isNaN(value)) {
      return { opacity: { message: 'Debe ser un número válido' } };
    }
    
    if (value < 0 || value > 1) {
      return { opacity: { message: 'La opacidad debe estar entre 0 y 1' } };
    }
    
    return null;
  }

  /**
   * Validate URL format
   */
  static url(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined || control.value === '') {
      return null;
    }
    
    try {
      new URL(control.value);
      return null;
    } catch {
      return { url: { message: 'Debe ser una URL válida' } };
    }
  }

  /**
   * Validate WMS layer name format
   */
  static wmsLayerName(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined || control.value === '') {
      return null;
    }
    
    const value = control.value.toString();
    
    // Basic validation for WMS layer names (workspace:layername format)
    if (!/^[a-zA-Z0-9_-]+:[a-zA-Z0-9_-]+$/.test(value)) {
      return { 
        wmsLayerName: { 
          message: 'El nombre de capa debe seguir el formato "workspace:layername"' 
        } 
      };
    }
    
    return null;
  }

  /**
   * Validate CRS/EPSG code format
   */
  static crsCode(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined || control.value === '') {
      return null;
    }
    
    const value = control.value.toString().toUpperCase();
    
    if (!/^EPSG:\d+$/.test(value)) {
      return { 
        crsCode: { 
          message: 'El código CRS debe seguir el formato "EPSG:####"' 
        } 
      };
    }
    
    return null;
  }

  /**
   * Validate extent/bounding box (minx, miny, maxx, maxy)
   */
  static extent(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined || control.value === '') {
      return null;
    }
    
    let extent: number[];
    
    if (typeof control.value === 'string') {
      try {
        extent = control.value.split(',').map(v => parseFloat(v.trim()));
      } catch {
        return { extent: { message: 'Formato de extensión inválido' } };
      }
    } else if (Array.isArray(control.value)) {
      extent = control.value;
    } else {
      return { extent: { message: 'La extensión debe ser un array o string' } };
    }
    
    if (extent.length !== 4) {
      return { 
        extent: { 
          message: 'La extensión debe contener exactamente 4 valores (minx, miny, maxx, maxy)' 
        } 
      };
    }
    
    if (extent.some(v => isNaN(v))) {
      return { extent: { message: 'Todos los valores de extensión deben ser números válidos' } };
    }
    
    const [minx, miny, maxx, maxy] = extent;
    
    if (minx >= maxx) {
      return { extent: { message: 'minx debe ser menor que maxx' } };
    }
    
    if (miny >= maxy) {
      return { extent: { message: 'miny debe ser menor que maxy' } };
    }
    
    return null;
  }

  /**
   * Validate date range (start must be before end)
   */
  static dateRange(startDateKey: string, endDateKey: string): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const startDate = control.get(startDateKey)?.value;
      const endDate = control.get(endDateKey)?.value;
      
      if (!startDate || !endDate) {
        return null;
      }
      
      const start = new Date(startDate);
      const end = new Date(endDate);
      
      if (start >= end) {
        return { 
          dateRange: { 
            message: 'La fecha de inicio debe ser anterior a la fecha de fin' 
          } 
        };
      }
      
      return null;
    };
  }

  /**
   * Validate time format (ISO 8601)
   */
  static isoDateTime(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined || control.value === '') {
      return null;
    }
    
    const value = control.value.toString();
    
    // Basic ISO 8601 format validation
    const iso8601Regex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
    
    if (!iso8601Regex.test(value)) {
      return { 
        isoDateTime: { 
          message: 'Debe seguir el formato ISO 8601 (YYYY-MM-DDTHH:mm:ss.sssZ)' 
        } 
      };
    }
    
    // Validate that the date is actually valid
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return { 
        isoDateTime: { 
          message: 'Fecha y hora no válida' 
        } 
      };
    }
    
    return null;
  }

  /**
   * Validate color hex format
   */
  static hexColor(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined || control.value === '') {
      return null;
    }
    
    const value = control.value.toString();
    
    if (!/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(value)) {
      return { 
        hexColor: { 
          message: 'Debe ser un color hexadecimal válido (#RRGGBB o #RGB)' 
        } 
      };
    }
    
    return null;
  }

  /**
   * Validate JSON format
   */
  static json(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined || control.value === '') {
      return null;
    }
    
    try {
      JSON.parse(control.value);
      return null;
    } catch {
      return { json: { message: 'Debe ser un JSON válido' } };
    }
  }

  /**
   * Validate positive number
   */
  static positiveNumber(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined || control.value === '') {
      return null;
    }
    
    const value = parseFloat(control.value);
    if (isNaN(value)) {
      return { positiveNumber: { message: 'Debe ser un número válido' } };
    }
    
    if (value <= 0) {
      return { positiveNumber: { message: 'Debe ser un número positivo' } };
    }
    
    return null;
  }

  /**
   * Validate port number (1-65535)
   */
  static port(control: AbstractControl): ValidationErrors | null {
    if (control.value === null || control.value === undefined || control.value === '') {
      return null;
    }
    
    const value = parseInt(control.value);
    if (isNaN(value)) {
      return { port: { message: 'Debe ser un número entero válido' } };
    }
    
    if (value < 1 || value > 65535) {
      return { port: { message: 'El puerto debe estar entre 1 y 65535' } };
    }
    
    return null;
  }
}