import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of } from 'rxjs';

export interface ErrorInfo {
  message: string;
  details?: string;
  code?: string | number;
  timestamp: Date;
  context?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ErrorHandlerService {
  private errorLog: ErrorInfo[] = [];
  private readonly MAX_LOG_SIZE = 100;

  constructor(private snackBar: MatSnackBar) {}

  /**
   * Handle HTTP errors
   */
  handleHttpError(error: HttpErrorResponse, context?: string): Observable<never> {
    const errorInfo = this.createErrorInfo(error, context);
    this.logError(errorInfo);
    this.showErrorMessage(errorInfo);
    
    throw error;
  }

  /**
   * Handle general errors
   */
  handleError(error: Error, context?: string): void {
    const errorInfo: ErrorInfo = {
      message: error.message,
      details: error.stack,
      timestamp: new Date(),
      context
    };
    
    this.logError(errorInfo);
    this.showErrorMessage(errorInfo);
  }

  /**
   * Handle validation errors
   */
  handleValidationError(message: string, details?: string, context?: string): void {
    const errorInfo: ErrorInfo = {
      message,
      details,
      code: 'VALIDATION_ERROR',
      timestamp: new Date(),
      context
    };
    
    this.logError(errorInfo);
    this.showErrorMessage(errorInfo, 'warning');
  }

  /**
   * Handle network/connection errors
   */
  handleConnectionError(service: string, url?: string): void {
    const errorInfo: ErrorInfo = {
      message: `Error de conexión con ${service}`,
      details: url ? `URL: ${url}` : undefined,
      code: 'CONNECTION_ERROR',
      timestamp: new Date(),
      context: 'network'
    };
    
    this.logError(errorInfo);
    this.showErrorMessage(errorInfo, 'error');
  }

  /**
   * Handle geospatial service errors
   */
  handleGeospatialError(service: 'geoserver' | 'arcgis', operation: string, error: any): void {
    const errorInfo: ErrorInfo = {
      message: `Error en ${service}: ${operation}`,
      details: this.extractErrorDetails(error),
      code: error.status || 'GEOSPATIAL_ERROR',
      timestamp: new Date(),
      context: service
    };
    
    this.logError(errorInfo);
    this.showErrorMessage(errorInfo);
  }

  /**
   * Show success message
   */
  showSuccess(message: string, duration = 3000): void {
    this.snackBar.open(message, 'Cerrar', {
      duration,
      panelClass: ['success-snackbar']
    });
  }

  /**
   * Show warning message
   */
  showWarning(message: string, duration = 5000): void {
    this.snackBar.open(message, 'Cerrar', {
      duration,
      panelClass: ['warning-snackbar']
    });
  }

  /**
   * Show info message
   */
  showInfo(message: string, duration = 3000): void {
    this.snackBar.open(message, 'Cerrar', {
      duration,
      panelClass: ['info-snackbar']
    });
  }

  /**
   * Get error log
   */
  getErrorLog(): ErrorInfo[] {
    return [...this.errorLog];
  }

  /**
   * Clear error log
   */
  clearErrorLog(): void {
    this.errorLog = [];
  }

  /**
   * Get errors by context
   */
  getErrorsByContext(context: string): ErrorInfo[] {
    return this.errorLog.filter(error => error.context === context);
  }

  /**
   * Create a safe error handler that returns a fallback value
   */
  createSafeHandler<T>(fallbackValue: T, context?: string): (error: any) => Observable<T> {
    return (error: any) => {
      this.handleError(error, context);
      return of(fallbackValue);
    };
  }

  /**
   * Create error info from HTTP error
   */
  private createErrorInfo(error: HttpErrorResponse, context?: string): ErrorInfo {
    let message = 'Error desconocido';
    let details = '';

    if (error.error instanceof ErrorEvent) {
      // Client-side error
      message = `Error de cliente: ${error.error.message}`;
      details = error.error.message;
    } else {
      // Server-side error
      message = this.getServerErrorMessage(error);
      details = this.getServerErrorDetails(error);
    }

    return {
      message,
      details,
      code: error.status,
      timestamp: new Date(),
      context
    };
  }

  /**
   * Get server error message
   */
  private getServerErrorMessage(error: HttpErrorResponse): string {
    switch (error.status) {
      case 400:
        return 'Solicitud incorrecta';
      case 401:
        return 'No autorizado';
      case 403:
        return 'Acceso prohibido';
      case 404:
        return 'Recurso no encontrado';
      case 408:
        return 'Tiempo de espera agotado';
      case 500:
        return 'Error interno del servidor';
      case 502:
        return 'Puerta de enlace incorrecta';
      case 503:
        return 'Servicio no disponible';
      case 504:
        return 'Tiempo de espera de puerta de enlace agotado';
      default:
        return `Error del servidor (${error.status})`;
    }
  }

  /**
   * Get server error details
   */
  private getServerErrorDetails(error: HttpErrorResponse): string {
    if (error.error) {
      if (typeof error.error === 'string') {
        return error.error;
      } else if (error.error.message) {
        return error.error.message;
      } else if (error.error.error) {
        return error.error.error;
      }
    }
    
    return error.message || 'Sin detalles adicionales';
  }

  /**
   * Extract error details from various error types
   */
  private extractErrorDetails(error: any): string {
    if (typeof error === 'string') {
      return error;
    }
    
    if (error.message) {
      return error.message;
    }
    
    if (error.error && error.error.message) {
      return error.error.message;
    }
    
    return JSON.stringify(error);
  }

  /**
   * Log error to internal log
   */
  private logError(errorInfo: ErrorInfo): void {
    console.error('Error logged:', errorInfo);
    
    this.errorLog.unshift(errorInfo);
    
    // Keep log size under control
    if (this.errorLog.length > this.MAX_LOG_SIZE) {
      this.errorLog = this.errorLog.slice(0, this.MAX_LOG_SIZE);
    }
  }

  /**
   * Show error message to user
   */
  private showErrorMessage(errorInfo: ErrorInfo, type: 'error' | 'warning' = 'error'): void {
    const panelClass = type === 'error' ? ['error-snackbar'] : ['warning-snackbar'];
    const duration = type === 'error' ? 5000 : 4000;
    
    this.snackBar.open(errorInfo.message, 'Cerrar', {
      duration,
      panelClass
    });
  }
}