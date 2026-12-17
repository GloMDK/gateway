import {Component, Input} from '@angular/core';
import {DatePipe, DecimalPipe} from "@angular/common";
import {MatIconModule} from "@angular/material/icon";

export interface ChartPoint {
  timestamp: number;
  value: number;
}

@Component({
  selector: 'app-line-chart',
  standalone: true,
  imports: [DecimalPipe, DatePipe, MatIconModule],
  template: `
    <div class="chart-card">
      <div class="chart-head">
        <div class="chart-legend">
          <span class="chart-dot" [style.background]="color"></span>
          <span class="chart-title">{{ label }}</span>
        </div>
        <span class="chart-value">{{ currentValue() | number:valueFormat }}</span>
      </div>

      @if (points.length > 1) {
        <div class="chart-body">
          <div class="chart-y">
            <span class="chart-tick" [style.top.%]="yPercent(maxValue())">{{ maxValue() | number:valueFormat }}</span>
            <span class="chart-tick" [style.top.%]="yPercent(midValue())">{{ midValue() | number:valueFormat }}</span>
            <span class="chart-tick" [style.top.%]="yPercent(0)">0</span>
          </div>
          <div class="chart-plot">
            <svg class="chart-svg"
                 [attr.viewBox]="'0 0 ' + width + ' ' + height"
                 preserveAspectRatio="none">
              @for (t of gridTicks; track t) {
                <line x1="0" [attr.y1]="t * height" [attr.x2]="width" [attr.y2]="t * height"
                      stroke="#eceff3" stroke-width="1" vector-effect="non-scaling-stroke"/>
              }
              <line x1="0" [attr.y1]="zeroY()" [attr.x2]="width" [attr.y2]="zeroY()"
                    stroke="#c9ced6" stroke-width="1" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>
              <polygon [attr.points]="areaPoints()" [attr.fill]="color" fill-opacity="0.12"/>
              <polyline [attr.points]="polylinePoints()"
                        fill="none"
                        [attr.stroke]="color"
                        stroke-width="2"
                        stroke-linejoin="round"
                        stroke-linecap="round"
                        vector-effect="non-scaling-stroke"/>
            </svg>
            <span class="chart-marker"
                  [style.left.%]="100"
                  [style.top.%]="yPercent(currentValue())"
                  [style.background]="color"></span>
          </div>
          <div class="chart-x">
            <span>{{ startTime() | date:xDateFormat }}</span>
            <span>{{ midTime() | date:xDateFormat }}</span>
            <span>{{ endTime() | date:xDateFormat }}</span>
          </div>
        </div>
      } @else {
        <div class="chart-empty">
          <mat-icon>timeline</mat-icon>
          <span>Ожидание данных…</span>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .chart-card { display: flex; flex-direction: column; gap: 8px; }
    .chart-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
    .chart-legend { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .chart-dot { flex: none; width: 10px; height: 10px; border-radius: 50%; }
    .chart-title { font-size: 13px; color: var(--app-text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .chart-value { font-size: 22px; font-weight: 500; line-height: 1.2; font-variant-numeric: tabular-nums; color: var(--app-text); }
    .chart-body { display: grid; grid-template-columns: 40px 1fr; grid-template-rows: 180px auto; column-gap: 6px; }
    .chart-y { position: relative; height: 180px; grid-column: 1; grid-row: 1; }
    .chart-tick { position: absolute; right: 6px; transform: translateY(-50%); font-size: 11px; color: var(--app-text-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
    .chart-plot { position: relative; height: 180px; grid-column: 2; grid-row: 1; background: var(--app-surface-muted); border-radius: var(--app-radius-sm); box-shadow: inset 0 0 0 1px var(--app-border); }
    .chart-svg { display: block; width: 100%; height: 100%; }
    .chart-marker { position: absolute; width: 9px; height: 9px; border-radius: 50%; border: 2px solid var(--app-surface); box-shadow: 0 0 0 1px rgba(16, 24, 40, 0.18); transform: translate(-50%, -50%); pointer-events: none; }
    .chart-x { grid-column: 2; grid-row: 2; display: flex; justify-content: space-between; padding-top: 4px; font-size: 11px; color: var(--app-text-muted); font-variant-numeric: tabular-nums; }
    .chart-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; height: 200px; border: 1px dashed var(--app-border); border-radius: var(--app-radius-sm); background: var(--app-surface-muted); color: var(--app-text-muted); font-size: 13px; }
    .chart-empty mat-icon { color: var(--app-text-muted); }
  `]
})
export class LineChartComponent {
  @Input() points: ChartPoint[] = [];
  @Input() label: string = '';
  @Input() color: string = '#1976d2';
  @Input() xDateFormat = 'HH:mm:ss';
  @Input() valueFormat = '1.1-1';

  readonly width = 400;
  readonly height = 180;
  readonly gridTicks = [0, 0.25, 0.5, 0.75, 1];

  currentValue(): number {
    if (!this.points || this.points.length === 0) return 0;
    return this.points[this.points.length - 1].value;
  }

  maxValue(): number {
    if (!this.points || this.points.length === 0) return 0;
    return Math.max(...this.points.map(p => p.value));
  }

  minValue(): number {
    if (!this.points || this.points.length === 0) return 0;
    return Math.min(...this.points.map(p => p.value), 0);
  }

  midValue(): number {
    return (this.maxValue() + this.minValue()) / 2;
  }

  polylinePoints(): string {
    if (!this.points || this.points.length < 2) return '';
    return this.points.map((p, i) => {
      const x = (i / (this.points.length - 1)) * this.width;
      const y = this.toY(p.value);
      return `${x},${y}`;
    }).join(' ');
  }

  areaPoints(): string {
    if (!this.points || this.points.length < 2) return '';
    return `${this.polylinePoints()} ${this.width},${this.height} 0,${this.height}`;
  }

  zeroY(): number {
    return this.toY(0);
  }

  yPercent(value: number): number {
    return Math.round((this.toY(value) / this.height) * 1000) / 10;
  }

  startTime(): number {
    return this.points.length > 0 ? this.points[0].timestamp : 0;
  }

  midTime(): number {
    if (this.points.length === 0) return 0;
    return this.points[Math.floor((this.points.length - 1) / 2)].timestamp;
  }

  endTime(): number {
    return this.points.length > 0 ? this.points[this.points.length - 1].timestamp : 0;
  }

  private toY(value: number): number {
    const min = this.minValue();
    const max = this.maxValue();
    const range = max - min || 1;
    return this.height - ((value - min) / range) * this.height;
  }
}
