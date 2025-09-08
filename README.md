# Geospatial Viewer

Una aplicación web Angular moderna para la visualización dinámica de mapas y capas geoespaciales desde GeoServer y ArcGIS.

## 🌟 Características Principales

### 🧭 Funcionalidad Principal
- ✅ **Integración con GeoServer**: Servicios WMS, WFS y WMTS
- ✅ **Integración con ArcGIS**: Servicios REST y mapas base
- ✅ **Control de Capas**: Selección, activación/desactivación dinámica
- ✅ **Múltiples Formatos**: Soporte para capas raster, vectoriales y temporales
- ✅ **Estilos Personalizados**: Soporte para SLD y estilos dinámicos

### 🧰 Interfaz de Usuario
- ✅ **UI Modular y Responsiva**: Diseño con Angular Material
- ✅ **Panel de Control**: Gestión completa de capas
- ✅ **Formularios Dinámicos**: Configuración de parámetros en tiempo real
- ✅ **Herramientas de Navegación**: Zoom, pan, geolocalización, leyenda, escala
- ✅ **Control Temporal**: Time slider para capas WMTS con dimensión temporal

### ⚙️ Arquitectura
- ✅ **Servicios Desacoplados**: Arquitectura modular con servicios independientes
- ✅ **Configuración JSON**: Sistema extensible basado en archivos de configuración
- ✅ **Carga Asíncrona**: Gestión tolerante a fallos
- ✅ **Extensibilidad**: Preparado para integración con otros servicios geoespaciales

### 🧪 Calidad y Pruebas
- ✅ **Validaciones**: Formularios con validación completa
- ✅ **Manejo de Errores**: Sistema robusto de gestión de errores
- ✅ **Componentes Reutilizables**: Diseño modular y reutilizable
- ✅ **Testing**: Configuración para pruebas unitarias e integración

## 🚀 Inicio Rápido

### Prerrequisitos
- Node.js (v18 o superior)
- npm (v9 o superior)
- Angular CLI (v17 o superior)

### Instalación
```bash
# Clonar el repositorio
git clone https://github.com/tu-usuario/geospatial-viewer.git
cd geospatial-viewer

# Instalar dependencias
npm install

# Ejecutar en modo desarrollo
npm start
```

La aplicación estará disponible en `http://localhost:4200`

### Configuración de Servicios

#### GeoServer
Edita `src/environments/environment.ts`:
```typescript
geoserver: {
  baseUrl: 'http://tu-geoserver:8080/geoserver',
  workspace: 'tu-workspace',
  credentials: {
    username: 'admin',
    password: 'tu-password'
  }
}
```

#### ArcGIS
```typescript
arcgis: {
  baseUrl: 'https://services.arcgisonline.com/ArcGIS/rest/services',
  apiKey: 'tu-api-key' // Opcional para servicios públicos
}
```

## 📁 Estructura del Proyecto

```
src/
├── app/
│   ├── components/           # Componentes de la aplicación
│   │   ├── map/             # Componente principal del mapa
│   │   ├── layer-panel/     # Panel de control de capas
│   │   ├── navigation-tools/ # Herramientas de navegación
│   │   ├── temporal-control/ # Control temporal
│   │   └── dynamic-forms/   # Formularios dinámicos
│   ├── services/            # Servicios de la aplicación
│   │   ├── geoserver/       # Servicio GeoServer
│   │   ├── arcgis/          # Servicio ArcGIS
│   │   └── config/          # Servicio de configuración
│   ├── models/              # Modelos de datos
│   ├── shared/              # Componentes y servicios compartidos
│   └── core/                # Módulos core
├── assets/
│   ├── config/              # Archivos de configuración JSON
│   └── images/              # Recursos de imagen
└── environments/            # Configuraciones de entorno
```

## 🗺️ Configuración de Mapas

### Archivo de Configuración
Los mapas se configuran mediante archivos JSON en `src/assets/config/`:

```json
{
  "id": "default",
  "name": "default",
  "title": "Configuración por Defecto",
  "center": [-74.006, 40.7128],
  "zoom": 10,
  "projection": "EPSG:3857",
  "baseLayers": [...],
  "overlayLayers": [...],
  "controls": {...}
}
```

### Tipos de Capas Soportadas

#### WMS (Web Map Service)
```json
{
  "type": "wms",
  "source": "geoserver",
  "params": {
    "layers": "workspace:layername",
    "format": "image/png",
    "transparent": true,
    "version": "1.3.0"
  }
}
```

#### WFS (Web Feature Service)
```json
{
  "type": "wfs",
  "source": "geoserver",
  "params": {
    "typeName": "workspace:layername",
    "outputFormat": "application/json"
  }
}
```

#### XYZ Tiles
```json
{
  "type": "xyz",
  "params": {
    "url": "https://example.com/tiles/{z}/{x}/{y}.png"
  }
}
```

### Capas Temporales
```json
{
  "temporal": {
    "enabled": true,
    "timeParameter": "time",
    "timeFormat": "ISO8601",
    "timeRange": {
      "start": "2023-01-01T00:00:00Z",
      "end": "2023-12-31T23:59:59Z"
    }
  }
}
```

## 🛠️ Desarrollo

### Comandos Disponibles
```bash
# Desarrollo
npm start                 # Servidor de desarrollo
npm run build            # Build de producción
npm run build:dev        # Build de desarrollo
npm run watch            # Build con watch mode

# Testing
npm test                 # Pruebas unitarias
npm run test:watch       # Pruebas con watch mode
npm run e2e              # Pruebas end-to-end

# Calidad de código
npm run lint             # Linting
npm run lint:fix         # Fix automático de linting
```

### Estructura de Componentes

#### MapComponent
Componente principal que maneja el mapa OpenLayers:
- Inicialización del mapa
- Gestión de capas
- Eventos de interacción
- Controles de navegación

#### LayerPanelComponent
Panel de control para gestión de capas:
- Lista jerárquica de capas
- Controles de visibilidad y opacidad
- Reordenamiento de capas
- Gestión de grupos

#### TemporalControlComponent
Control para capas temporales:
- Time slider interactivo
- Controles de reproducción
- Configuración de intervalos temporales
- Navegación temporal

### Servicios Principales

#### ConfigService
Gestión de configuraciones:
```typescript
// Cargar configuración
this.configService.loadConfig('default').subscribe(config => {
  // Usar configuración
});

// Actualizar visibilidad de capa
this.configService.updateLayerVisibility('layerId', true);
```

#### GeoServerService
Integración con GeoServer:
```typescript
// Obtener capacidades WMS
this.geoServerService.getWMSCapabilities().subscribe(capabilities => {
  // Procesar capacidades
});

// Obtener features WFS
this.geoServerService.getFeatures(params).subscribe(features => {
  // Procesar features
});
```

#### ArcGISService
Integración con ArcGIS:
```typescript
// Obtener información del servicio
this.arcgisService.getServiceInfo(serviceUrl).subscribe(info => {
  // Procesar información
});

// Query de features
this.arcgisService.queryFeatures(serviceUrl, layerId, params).subscribe(features => {
  // Procesar resultados
});
```

## 🔧 Configuración Avanzada

### Variables de Entorno
```typescript
// environment.ts
export const environment = {
  production: false,
  geoserver: {
    baseUrl: 'http://localhost:8080/geoserver',
    workspace: 'default',
    credentials: { username: 'admin', password: 'geoserver' }
  },
  arcgis: {
    baseUrl: 'https://services.arcgisonline.com/ArcGIS/rest/services',
    apiKey: ''
  },
  map: {
    defaultCenter: [-74.006, 40.7128],
    defaultZoom: 10,
    maxZoom: 20,
    minZoom: 2
  }
};
```

### Personalización de Estilos
Los estilos se pueden personalizar modificando:
- `src/styles.scss` - Estilos globales
- Archivos de componentes `.scss` - Estilos específicos

### Agregando Nuevos Servicios Geoespaciales
1. Crear servicio en `src/app/services/`
2. Implementar interfaces necesarias
3. Agregar al sistema de configuración
4. Actualizar modelos de datos

## 📊 Monitoreo y Logs

### Sistema de Errores
El `ErrorHandlerService` proporciona:
- Logging centralizado
- Notificaciones de usuario
- Categorización de errores
- Historial de errores

### Métricas de Rendimiento
- Tiempo de carga de capas
- Respuesta de servicios
- Uso de memoria del mapa

## 🚀 Despliegue

### Build de Producción
```bash
npm run build
```
Los archivos se generan en `dist/geospatial-viewer/`

### Variables de Entorno de Producción
Actualizar `src/environments/environment.prod.ts` con:
- URLs de servicios de producción
- Credenciales seguras
- Configuraciones optimizadas

### Servidor Web
La aplicación es compatible con:
- Apache HTTP Server
- Nginx
- Node.js servers
- Servicios cloud (AWS S3, Azure Blob, etc.)

## 🤝 Contribución

### Proceso de Desarrollo
1. Fork del repositorio
2. Crear rama de feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit de cambios (`git commit -am 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Crear Pull Request

### Estándares de Código
- Seguir las convenciones de Angular
- Usar TypeScript estricto
- Documentar funciones públicas
- Escribir pruebas para nuevas funcionalidades

## 📝 Licencia

Este proyecto está licenciado bajo la Licencia ISC - ver el archivo [LICENSE](LICENSE) para detalles.

## 🆘 Soporte

### Problemas Comunes

#### Error de conexión con GeoServer
- Verificar URL y credenciales
- Comprobar CORS en GeoServer
- Revisar logs del servidor

#### Capas no se cargan
- Verificar configuración de capa
- Comprobar permisos de servicio
- Revisar formato de parámetros

#### Problemas de rendimiento
- Reducir número de capas visibles
- Optimizar resolución de imágenes
- Usar caché de tiles

### Recursos Adicionales
- [Documentación de OpenLayers](https://openlayers.org/)
- [GeoServer Documentation](http://docs.geoserver.org/)
- [ArcGIS REST API](https://developers.arcgis.com/rest/)
- [Angular Material](https://material.angular.io/)

## 📈 Roadmap

### Próximas Funcionalidades
- [ ] Editor de geometrías
- [ ] Análisis espacial básico
- [ ] Exportación de mapas
- [ ] Integración con QGIS Server
- [ ] Soporte para 3D
- [ ] Modo offline
- [ ] Autenticación avanzada
- [ ] Dashboard de administración

### Mejoras Técnicas
- [ ] Progressive Web App (PWA)
- [ ] Optimización de bundle size
- [ ] Server-side rendering (SSR)
- [ ] Internacionalización (i18n)
- [ ] Accesibilidad mejorada (a11y)

---

**Desarrollado con ❤️ usando Angular, OpenLayers y Angular Material**