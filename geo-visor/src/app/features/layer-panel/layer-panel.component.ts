import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-layer-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="panel">
      <h3>Capas</h3>
      <div class="hint">Las capas de ejemplo se cargan desde <code>assets/layers.json</code>.</div>
      <div class="form-row">
        <label>
          <input type="checkbox" [(ngModel)]="showBasemap" (change)="toggleBasemap()" />
          Base ArcGIS Topo
        </label>
      </div>
      <div class="form-row">
        <label>Opacidad base</label>
        <input type="range" min="0" max="1" step="0.05" [(ngModel)]="basemapOpacity" (input)="changeBasemapOpacity()" />
        <span>{{ basemapOpacity | number: '1.0-2' }}</span>
      </div>
    </div>
  `,
  styles: `
    .panel { padding: 0.5rem 0.75rem; background: #ffffffea; backdrop-filter: blur(4px); border: 1px solid #e5e7eb; border-radius: 8px; width: 280px; }
    h3 { margin: 0 0 0.5rem; font-size: 1rem; }
    .hint { color: #64748b; font-size: 12px; margin-bottom: 0.5rem; }
    .form-row { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; }
    label { display: flex; align-items: center; gap: 0.5rem; }
    input[type="range"] { flex: 1; }
  `
})
export class LayerPanelComponent {
  @Output() basemapVisibilityChange = new EventEmitter<boolean>();
  @Output() basemapOpacityChange = new EventEmitter<number>();

  showBasemap = true;
  basemapOpacity = 1;

  toggleBasemap() {
    this.basemapVisibilityChange.emit(this.showBasemap);
  }

  changeBasemapOpacity() {
    this.basemapOpacityChange.emit(this.basemapOpacity);
  }
}
