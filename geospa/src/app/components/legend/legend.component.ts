import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfigService } from '../../core/services/config.service';
import { GeoServerService } from '../../core/services/geoserver.service';
import { WmsLikeConfig } from '../../core/models/layer-config';

@Component({
  selector: 'app-legend',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './legend.component.html'
})
export class LegendComponent implements OnChanges {
  @Input() layer?: any;
  legendUrl?: string;

  constructor(private cfg: ConfigService, private gs: GeoServerService) {}

  ngOnChanges(): void {
    if (!this.layer) return;
    const c = (this.layer as any).__cfg as WmsLikeConfig;
    if (!c || (c.type !== 'wms' && c.type !== 'wmst')) {
      this.legendUrl = undefined;
      return;
    }
    const server = this.cfg.getServerById(c.serverId);
    const layerName = `${c.workspace}:${c.name}`;
    this.legendUrl = this.gs.legendUrl(server, layerName, c.defaultStyle);
  }
}
