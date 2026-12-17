import {Component, Input} from '@angular/core';
import {DecimalPipe} from '@angular/common';

export interface StatusBarItem {
  label: string;
  value: number;
  color: string;
  percent: number; // доля от общего количества, 0..100
}

@Component({
  selector: 'app-status-bar-chart',
  standalone: true,
  imports: [DecimalPipe],
  template: `
    <div class="bars">
      @for (item of items; track item.label) {
        <div class="bar">
          <span class="label">{{ item.label }}</span>
          <div class="track">
            <div class="fill" [style.width.%]="width(item)" [style.background]="item.color"></div>
          </div>
          <span class="value">{{ item.value }}</span>
          <span class="percent">{{ item.percent | number:'1.0-0' }}%</span>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .bars { display: flex; flex-direction: column; gap: 12px; }
    .bar { display: grid; grid-template-columns: minmax(110px, 160px) 1fr auto auto; align-items: center; gap: 12px; }
    .label { font-size: 13px; color: var(--app-text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .track { height: 10px; border-radius: 999px; background: var(--app-surface-muted); box-shadow: inset 0 0 0 1px var(--app-border); overflow: hidden; }
    .fill { height: 100%; border-radius: 999px; }
    .value { font-size: 13px; font-weight: 500; font-variant-numeric: tabular-nums; min-width: 48px; text-align: right; }
    .percent { font-size: 12px; color: var(--app-text-muted); font-variant-numeric: tabular-nums; min-width: 40px; text-align: right; }
  `]
})
export class StatusBarChartComponent {
  @Input() items: StatusBarItem[] = [];

  width(item: StatusBarItem): number {
    return Math.max(0, Math.min(100, item.percent));
  }
}