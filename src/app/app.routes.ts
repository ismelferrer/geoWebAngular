import { Routes } from '@angular/router';

export const routes: Routes = [
  // Default route redirects to map view
  { path: '', redirectTo: '/map', pathMatch: 'full' },
  
  // Main map view (handled by AppComponent)
  { path: 'map', loadComponent: () => import('./app.component').then(m => m.AppComponent) },
  
  // Future routes can be added here
  // { path: 'settings', loadComponent: () => import('./components/settings/settings.component').then(m => m.SettingsComponent) },
  // { path: 'help', loadComponent: () => import('./components/help/help.component').then(m => m.HelpComponent) },
  
  // Wildcard route - must be last
  { path: '**', redirectTo: '/map' }
];