import {Component, inject, OnInit} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {DecimalPipe} from '@angular/common';
import {MatButtonModule} from '@angular/material/button';
import {MatCardModule} from '@angular/material/card';
import {MatIconModule} from '@angular/material/icon';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatTooltipModule} from '@angular/material/tooltip';
import {ChartPoint, LineChartComponent} from '../research/line-chart.component';
import {StatusBarChartComponent, StatusBarItem} from './status-bar-chart.component';

interface AnalyticsDay {
  date: string;            // YYYY-MM-DD
  count: number;
  success_count: number;
  failed_count: number;
  success_amount: number;
}

interface AnalyticsStatusCount {
  status: number;
  count: number;
}

interface AnalyticsResponse {
  period_days: number;
  total: number;
  success_count: number;
  failed_count: number;
  success_amount: number;
  series: AnalyticsDay[];
  by_status: AnalyticsStatusCount[];
}

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [
    DecimalPipe,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    MatTooltipModule,
    LineChartComponent,
    StatusBarChartComponent
  ],
  templateUrl: './analytics.component.html',
  styleUrl: './analytics.component.css'
})
export class AnalyticsComponent implements OnInit {
  private http = inject(HttpClient);

  readonly periods = [
    {days: 7, label: '7 дней'},
    {days: 30, label: '30 дней'}
  ];

  periodDays = 7;
  loading = false;
  errorMessage: string | null = null;
  analytics: AnalyticsResponse | null = null;

  countPoints: ChartPoint[] = [];
  amountPoints: ChartPoint[] = [];
  statusItems: StatusBarItem[] = [];

  ngOnInit(): void {
    this.loadAnalytics();
  }

  loadAnalytics(): void {
    this.loading = true;
    this.errorMessage = null;
    this.http.get<AnalyticsResponse>(
      `http://localhost:8080/api/transactions/analytics?days=${this.periodDays}`
    ).subscribe({
      next: data => {
        this.analytics = data;
        this.countPoints = this.toPoints(data.series, d => d.count);
        this.amountPoints = this.toPoints(data.series, d => d.success_amount);
        this.statusItems = this.buildStatusItems(data.by_status, data.total);
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Не удалось загрузить аналитику';
      }
    });
  }

  setPeriod(days: number): void {
    if (this.periodDays === days) return;
    this.periodDays = days;
    this.loadAnalytics();
  }

  successShare(): number {
    if (!this.analytics || this.analytics.total === 0) return 0;
    return (this.analytics.success_count / this.analytics.total) * 100;
  }

  private toPoints(series: AnalyticsDay[], pick: (d: AnalyticsDay) => number): ChartPoint[] {
    return series.map(d => ({
      // 'T00:00:00' — чтобы дата парсилась как локальная полночь, а не UTC
      timestamp: new Date(d.date + 'T00:00:00').getTime(),
      value: pick(d)
    }));
  }

  private statusMeta(status: number): {label: string; color: string} {
    switch (status) {
      case 1: return {label: 'Успех', color: 'var(--app-success)'};
      case 2: return {label: 'В обработке', color: 'var(--app-pending)'};
      case 3: return {label: 'Создана', color: 'var(--app-new)'};
      case 0: return {label: 'Ошибка', color: 'var(--app-error)'};
      default: return {label: `Неизвестно (${status})`, color: 'var(--app-neutral)'};
    }
  }

  private buildStatusItems(byStatus: AnalyticsStatusCount[], total: number): StatusBarItem[] {
    const order = [1, 2, 3, 0]; // Успех, В обработке, Создана, Ошибка; неизвестные — в конце
    const rank = (status: number) => {
      const index = order.indexOf(status);
      return index === -1 ? order.length : index;
    };
    return byStatus
      .filter(s => s.count > 0)
      .sort((a, b) => rank(a.status) - rank(b.status) || a.status - b.status)
      .map(s => ({
        ...this.statusMeta(s.status),
        value: s.count,
        percent: total > 0 ? (s.count / total) * 100 : 0
      }));
  }
}