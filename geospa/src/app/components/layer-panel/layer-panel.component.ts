import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSliderModule } from '@angular/material/slider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { FormBuilder } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ConfigService } from '../../core/services/config.service';
import { LayerConfig, WmsLikeConfig } from '../../core/models/layer-config';
import { Layer } from 'ol/layer';
import TileWMS from 'ol/source/TileWMS';
import ImageWMS from 'ol/source/ImageWMS';
import { MapStateService } from '../../core/services/map-state.service';

@Component({
  selector: 'app-layer-panel',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatExpansionModule,
    MatSlideToggleModule,
    MatSliderModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonModule
  ],
  templateUrl: './layer-panel.component.html',
  styleUrls: ['./layer-panel.component.scss']
})
export class LayerPanelComponent implements OnInit {
  layers: Layer[] = [];
  forms: Record<string, any> = {};

  constructor(
    private fb: FormBuilder,
    private cfg: ConfigService,
    private mapState: MapStateService,
    private snack: MatSnackBar
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      await this.cfg.load();
      this.layers = this.mapState.getLayers();
      if (!this.layers.length) {
        // Map not initialized yet; wait briefly for map to set layers
        this.mapState.layers$.subscribe(ls => {
          if (ls && ls.length) {
            this.layers = ls;
            this.initForms();
          }
        });
      } else {
        this.initForms();
      }
    } catch (e: any) {
      this.snack.open(e.message || 'Error loading config', 'Close', { duration: 4000 });
    }
  }

  private initForms(): void {
    this.layers.forEach(layer => {
      const cfg = (layer as any).__cfg as LayerConfig;
      if (!cfg) return;
      this.forms[cfg.id] = this.fb.group({
        visible: [cfg.visible],
        opacity: [cfg.opacity],
        style: [(cfg as WmsLikeConfig).defaultStyle || ''],
        timeStart: [null],
        timeEnd: [null]
      });
    });
  }

  onToggleVisible(layer: Layer, checked: boolean) {
    layer.setVisible(checked);
  }

  onOpacity(layer: Layer, val: number) {
    layer.setOpacity(val);
  }

  onStyle(layer: Layer, style: string) {
    const cfg = (layer as any).__cfg as WmsLikeConfig;
    if (!cfg || (cfg.type !== 'wms' && cfg.type !== 'wmst')) return;
    const src = (layer as any).getSource() as TileWMS | ImageWMS;
    const params = src.getParams();
    params.STYLES = style || '';
    src.updateParams(params);
  }

  onApplyTime(layer: Layer, start?: Date | null, end?: Date | null) {
    const cfg = (layer as any).__cfg as WmsLikeConfig;
    if (!cfg || cfg.type !== 'wmst') return;
    const src = (layer as any).getSource() as TileWMS | ImageWMS;
    const params = src.getParams();
    if (start && end) {
      params.TIME = `${start.toISOString().split('T')[0]}/${end.toISOString().split('T')[0]}`;
    } else if (start) {
      params.TIME = start.toISOString().split('T')[0];
    } else {
      delete params.TIME;
    }
    src.updateParams(params);
  }
}
