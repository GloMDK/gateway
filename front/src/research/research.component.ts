import {Component, inject, OnDestroy, OnInit} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {FormsModule} from "@angular/forms";
import {MatFormFieldModule} from "@angular/material/form-field";
import {MatInputModule} from "@angular/material/input";
import {MatButtonModule} from "@angular/material/button";
import {MatCardModule} from "@angular/material/card";
import {MatIconModule} from "@angular/material/icon";
import {MatProgressBarModule} from "@angular/material/progress-bar";
import {DatePipe, DecimalPipe} from "@angular/common";
import {LineChartComponent, ChartPoint} from './line-chart.component';

interface LoadTestConfig {
  operation: string;
  concurrency: number;
  duration_seconds: number;
  spread_days: number;
}

interface LoadTestMetrics {
  test_id: string;
  status: 'running' | 'stopping' | 'completed' | 'stopped' | 'failed';
  elapsed_seconds: number;
  total_requests: number;
  success_requests: number;
  failed_requests: number;
  current_rps: number;
  latency_ms: {
    min: number;
    avg: number;
    p50: number;
    p95: number;
    p99: number;
    max: number;
  };
  errors?: Array<{type: string; count: number}>;
}

interface LoadTestSummary {
  test_id: string;
  operation: string;
  concurrency: number;
  duration_seconds: number;
  spread_days?: number;
  started_at: string;
  completed_at: string;
  total_requests: number;
  failed_requests: number;
  avg_rps: number;
  latency_ms: {
    min: number;
    avg: number;
    p50: number;
    p95: number;
    p99: number;
    max: number;
  };
}

@Component({
  selector: 'app-research',
  standalone: true,
  imports: [
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    DecimalPipe,
    DatePipe,
    LineChartComponent
  ],
  templateUrl: './research.component.html',
  styleUrl: './research.component.css'
})
export class ResearchComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private readonly API = 'http://localhost:8080/api/gateway/loadtest';

  config: LoadTestConfig = {
    operation: 'pay',
    concurrency: 10,
    duration_seconds: 30,
    spread_days: 1
  };

  operations = [
    {value: 'pay', label: 'Создание платежа (gateway → rates + transactions)'},
    {value: 'rates', label: 'Запрос курсов (напрямую к rates)'},
    {value: 'transactions', label: 'Запрос транзакций (напрямую к transactions)'},
    {value: 'health', label: 'Health-check всех сервисов'}
  ];

  activeTestId: string | null = null;
  metrics: LoadTestMetrics | null = null;
  history: LoadTestSummary[] = [];
  errorMessage: string | null = null;

  rpsPoints: ChartPoint[] = [];
  latencyPoints: ChartPoint[] = [];

  private pollTimer: any = null;

  ngOnInit(): void {
    this.loadHistory();
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }

  startTest(): void {
    this.errorMessage = null;
    this.metrics = null;
    this.rpsPoints = [];
    this.latencyPoints = [];

    const body: LoadTestConfig = {
      operation: this.config.operation,
      concurrency: Number(this.config.concurrency),
      duration_seconds: Number(this.config.duration_seconds),
      spread_days: Number(this.config.spread_days)
    };

    this.http.post<{test_id: string}>(`${this.API}/start`, body).subscribe({
      next: (resp) => {
        this.activeTestId = resp.test_id;
        this.startPolling();
      },
      error: (err) => {
        this.errorMessage = `Ошибка запуска: ${err.message}`;
      }
    });
  }

  stopTest(): void {
    if (!this.activeTestId) return;

    this.http.post(`${this.API}/stop`, {test_id: this.activeTestId}).subscribe({
      next: () => {
        this.stopPolling();
        this.loadHistory();
      },
      error: (err) => {
        this.errorMessage = `Ошибка остановки: ${err.message}`;
      }
    });
  }

  private startPolling(): void {
    this.stopPolling();
    this.pollTimer = setInterval(() => this.pollStatus(), 1000);
    this.pollStatus();
  }

  private stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private pollStatus(): void {
    if (!this.activeTestId) return;

    this.http.get<LoadTestMetrics>(`${this.API}/status/${this.activeTestId}`).subscribe({
      next: (m) => {
        this.metrics = m;
        const now = Date.now();
        this.rpsPoints = [...this.rpsPoints, {timestamp: now, value: m.current_rps}];
        this.latencyPoints = [...this.latencyPoints, {timestamp: now, value: m.latency_ms.p95}];
        if (m.status === 'completed' || m.status === 'stopped' || m.status === 'failed') {
          this.stopPolling();
          this.activeTestId = null;
          this.loadHistory();
        }
      },
      error: (err) => {
        this.errorMessage = `Ошибка получения статуса: ${err.message}`;
        this.stopPolling();
      }
    });
  }

  loadHistory(): void {
    this.http.get<LoadTestSummary[]>(`${this.API}/history`).subscribe({
      next: (h) => this.history = h,
      error: () => {}
    });
  }

  exportResults(): void {
    if (!this.metrics) return;
    const payload = {
      config: this.config,
      metrics: this.metrics,
      timeSeries: {
        rps: this.rpsPoints,
        latency_p95_ms: this.latencyPoints
      }
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `loadtest-${this.metrics.test_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  statusLabel(status: LoadTestMetrics['status']): string {
    switch (status) {
      case 'running':
        return 'выполняется';
      case 'stopping':
        return 'останавливается';
      case 'completed':
        return 'завершено';
      case 'stopped':
        return 'остановлено';
      case 'failed':
        return 'ошибка';
      default:
        return status;
    }
  }

  statusClass(status: LoadTestMetrics['status']): string {
    switch (status) {
      case 'running':
      case 'stopping':
        return 'status-chip--new';
      case 'completed':
        return 'status-chip--success';
      case 'stopped':
        return 'status-chip--neutral';
      case 'failed':
        return 'status-chip--error';
      default:
        return 'status-chip--neutral';
    }
  }

  private readonly operationTitles: Record<string, string> = {
    pay: 'Платёж',
    rates: 'Курсы',
    transactions: 'Транзакции',
    health: 'Health-check'
  };

  operationLabel(operation: string): string {
    return this.operationTitles[operation] ?? operation;
  }

  progressPercent(): number {
    if (!this.metrics) {
      return 0;
    }
    const duration = Number(this.config.duration_seconds);
    if (!duration || duration <= 0) {
      return 0;
    }
    const percent = (this.metrics.elapsed_seconds / duration) * 100;
    return Math.min(100, Math.max(0, percent));
  }
}
