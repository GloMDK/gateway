import {Component, inject, OnInit} from '@angular/core';
import {DatePipe, DecimalPipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {HttpClient} from '@angular/common/http';
import {
  MatDialog,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle
} from '@angular/material/dialog';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatSnackBar, MatSnackBarModule} from '@angular/material/snack-bar';
import {MatPaginatorModule, PageEvent} from '@angular/material/paginator';

@Component({
  selector: 'app-shop',
  imports: [
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatProgressBarModule,
    MatSnackBarModule,
    MatPaginatorModule
  ],
  templateUrl: './shop.component.html',
  standalone: true,
  styleUrl: './shop.component.css'
})
export class ShopComponent implements OnInit  {
  private http = inject(HttpClient);
  private snackBar = inject(MatSnackBar);
  public transactions: Transaction[] = []
  public loading = false;
  public total = 0;
  public pageIndex = 0;
  public pageSize = 25;
  readonly pageSizeOptions = [10, 25, 50, 100];
  public errorMessage: string | null = null;
  readonly dialog = inject(MatDialog);

  public ngOnInit() {
    this.refreshTransactions()
  }

  pay() {
    const dialogRef = this.dialog.open(PayDialog, { width: '480px', maxWidth: '92vw' })

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        if (result.isNotEmpty()) {
          this.http.post('http://localhost:8080/api/gateway/pay', result, { observe: 'response'}).subscribe(response => {
            if (response.status == 200) {
              this.snackBar.open('Транзакция создана', 'Закрыть', { duration: 3000 })
              this.pageIndex = 0;
              this.refreshTransactions()
            }
          })
        }
      }
    })
  }

  updateStatus(id: number) {
    this.http.get('http://localhost:8080/api/gateway/pay_status/'+id, { observe: 'response', responseType: 'text'}).subscribe(response => {
      if (response.status == 200) {
        const trans = this.transactions.find(t => t.id === id);
        if (trans) {
          trans.status = Number(response.body);
        }
        this.snackBar.open('Статус обновлён', 'Закрыть', { duration: 3000 })
      }
    })
  }

  refreshTransactions() {
    this.loading = true;
    this.errorMessage = null;
    const offset = this.pageIndex * this.pageSize;
    this.http.get<TransactionsPage>(
      `http://localhost:8080/api/transactions/all?limit=${this.pageSize}&offset=${offset}`
    ).subscribe({
      next: page => {
        this.transactions = page.items;
        this.total = page.total;
        this.loading = false;

        const lastPage = Math.max(0, Math.ceil(page.total / this.pageSize) - 1);
        if (this.transactions.length === 0 && this.pageIndex > lastPage) {
          this.pageIndex = lastPage;
          this.refreshTransactions();
        }
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Не удалось загрузить транзакции';
      }
    })
  }

  onPageChange(event: PageEvent) {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.refreshTransactions();
  }

  statusLabel(status: number): string {
    switch (status) {
      case 3:
        return 'Создана';
      case 2:
        return 'В обработке';
      case 1:
        return 'Успех';
      case 0:
        return 'Ошибка';
      default:
        return `Неизвестно (${status})`;
    }
  }

  statusClass(status: number): string {
    switch (status) {
      case 3:
        return 'status-chip--new';
      case 2:
        return 'status-chip--pending';
      case 1:
        return 'status-chip--success';
      case 0:
        return 'status-chip--error';
      default:
        return 'status-chip--neutral';
    }
  }

}

@Component({
  selector: 'pay-dialog',
  template: `
    <h2 mat-dialog-title class="dialog-title">
      <span>Новая оплата</span>
      <button mat-icon-button type="button" (click)="close()" aria-label="Закрыть">
        <mat-icon>close</mat-icon>
      </button>
    </h2>
    <mat-dialog-content>
      <div class="pay-grid">
        <mat-form-field appearance="outline">
          <mat-label>Сумма</mat-label>
          <input matInput type="number" min="0" [(ngModel)]="data.amount" placeholder="1000" autocomplete="off" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Код валюты</mat-label>
          <input matInput type="number" min="0" [(ngModel)]="data.currency_code" placeholder="840" autocomplete="off" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="span-2">
          <mat-label>PAN карты</mat-label>
          <input matInput [(ngModel)]="data.pan" placeholder="0000 0000 0000 0000" maxlength="19"
                 inputmode="numeric" autocomplete="off" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Срок действия</mat-label>
          <input matInput [(ngModel)]="data.expired" placeholder="MM/YY" maxlength="5" autocomplete="off" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>CVV</mat-label>
          <input matInput type="password" [(ngModel)]="data.cvv" placeholder="000" maxlength="3"
                 inputmode="numeric" autocomplete="off" />
          <mat-hint>3 цифры на обороте</mat-hint>
        </mat-form-field>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="close()">Закрыть</button>
      <button mat-flat-button [mat-dialog-close]="returnData()" cdkFocusInitial>
        <mat-icon>payment</mat-icon>
        Оплатить
      </button>
    </mat-dialog-actions>
  `,
  imports: [
    MatFormFieldModule,
    MatInputModule,
    FormsModule,
    MatButtonModule,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatDialogClose,
    MatIconModule
  ],
  styles: [`
    .pay-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0 16px;
      padding-top: 4px;
    }
    .pay-grid .span-2 { grid-column: 1 / -1; }
    @media (max-width: 480px) {
      .pay-grid { grid-template-columns: 1fr; }
    }
  `],
  standalone: true
})
export class PayDialog {
  readonly dialogRef = inject(MatDialogRef<PayDialog>);

  data: PaymentData = new PaymentData(0, 0, "", "", "")

  close(): void {
    this.dialogRef.close();
  }

  returnData(): PaymentData {
    this.data.amount = Number(this.data.amount);
    this.data.currency_code = Number(this.data.currency_code);
    return this.data;
  }
}

export interface Transaction {
  id: number;
  currency_code: number;
  amount: number;
  bank_name: string;
  status: number;
  created_at: string;
}

export interface TransactionsPage {
  items: Transaction[];
  total: number;
  limit: number;
  offset: number;
}

export class PaymentData {
  constructor(
    public amount: number,
    public currency_code: number,
    public pan: string,
    public expired: string,
    public cvv: string,
  ) {}
  public isNotEmpty(): boolean {
    return (
      this.amount != 0 && this.currency_code != 0 && this.pan != "" && this.expired != "" && this.cvv != ""
    );
  }
}

