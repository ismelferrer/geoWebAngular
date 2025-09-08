export const environment = {
  production: true,
  geoserver: {
    baseUrl: 'https://your-production-geoserver.com/geoserver',
    workspace: 'production',
    credentials: {
      username: 'admin',
      password: 'your-production-password'
    }
  },
  arcgis: {
    baseUrl: 'https://services.arcgisonline.com/ArcGIS/rest/services',
    apiKey: 'your-production-arcgis-api-key'
  },
  map: {
    defaultCenter: [-74.006, 40.7128],
    defaultZoom: 10,
    maxZoom: 20,
    minZoom: 2
  }
};