import {Component, Input} from '@angular/core';
import {DecimalPipe} from "@angular/common";

export interface ChartPoint {
  timestamp: number;
  value: number;
}

@Component({
  selector: 'app-line-chart',
  standalone: true,
  imports: [DecimalPipe],
  template: `
    <div class="chart-wrapper">
      <div class="chart-label">
        {{ label }}: <strong>{{ currentValue() | number:'1.1-1' }}</strong>
      </div>
      @if (points.length > 1) {
        <svg class="chart-svg"
             [attr.viewBox]="'0 0 ' + width + ' ' + height"
             [attr.preserveAspectRatio]="'none'">
          <line x1="0" [attr.y1]="height" [attr.x2]="width" [attr.y2]="height"
                stroke="#e0e0e0" stroke-width="1" vector-effect="non-scaling-stroke"/>
          <line x1="0" y1="0" [attr.x2]="width" y2="0"
                stroke="#f0f0f0" stroke-width="1" vector-effect="non-scaling-stroke"/>
          <polyline
            [attr.points]="polylinePoints()"
            fill="none"
            [attr.stroke]="color"
            stroke-width="2"
            vector-effect="non-scaling-stroke"/>
        </svg>
      } @else {
        <div class="empty">Ожидание данных...</div>
      }
    </div>
  `,
  styles: [`
    .chart-wrapper {
      width: 100%;
      margin-bottom: 16px;
    }
    .chart-label {
      margin-bottom: 4px;
      font-size: 14px;
    }
    .chart-svg {
      width: 100%;
      height: 180px;
      display: block;
      border: 1px solid #e0e0e0;
    }
    .empty {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 180px;
      border: 1px solid #e0e0e0;
      color: #999;
      font-size: 14px;
    }
  `]
})
export class LineChartComponent {
  @Input() points: ChartPoint[] = [];
  @Input() label: string = '';
  @Input() color: string = '#1976d2';

  readonly width = 400;
  readonly height = 180;

  currentValue(): number {
    if (!this.points || this.points.length === 0) return 0;
    return this.points[this.points.length - 1].value;
  }

  polylinePoints(): string {
    if (!this.points || this.points.length < 2) return '';
    const values = this.points.map(p => p.value);
    const max = Math.max(...values);
    const min = Math.min(...values, 0);
    const range = max - min || 1;

    const points = this.points.map((p, i) => {
      const x = (i / (this.points.length - 1)) * this.width;
      const y = this.height - ((p.value - min) / range) * this.height;
      return `${x},${y}`;
    });

    return points.join(' ');
  }
}
