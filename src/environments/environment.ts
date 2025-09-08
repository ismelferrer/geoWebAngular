export const environment = {
  production: false,
  geoserver: {
    baseUrl: 'http://localhost:8080/geoserver',
    workspace: 'default',
    credentials: {
      username: 'admin',
      password: 'geoserver'
    }
  },
  arcgis: {
    baseUrl: 'https://services.arcgisonline.com/ArcGIS/rest/services',
    apiKey: '' // Add your ArcGIS API key here
  },
  map: {
    defaultCenter: [-74.006, 40.7128], // New York coordinates
    defaultZoom: 10,
    maxZoom: 20,
    minZoom: 2
  }
};