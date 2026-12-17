import {Component, inject, Injectable, OnInit} from '@angular/core';
import {DecimalPipe, KeyValuePipe} from '@angular/common';
import {HttpClient} from "@angular/common/http";
import {MatCardModule} from '@angular/material/card';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatSnackBar, MatSnackBarModule} from '@angular/material/snack-bar';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle
} from '@angular/material/dialog';
import {MatInputModule} from '@angular/material/input';
import {MatFormFieldModule} from '@angular/material/form-field';
import {FormsModule} from '@angular/forms';

@Injectable({providedIn: 'root'})

@Component({
  selector: 'app-rates',
  templateUrl: './rates.component.html',
  standalone: true,
  styleUrl: './rates.component.css',
  imports: [
    KeyValuePipe,
    DecimalPipe,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatSnackBarModule
  ]
})
export class RatesComponent implements OnInit {
  private http = inject(HttpClient);
  private snackBar = inject(MatSnackBar);
  public rates: Map<string, Bank[]> = new Map<string, Bank[]>([]).set("", []);

  readonly dialog = inject(MatDialog);

  public ngOnInit() {
    this.http.get<Rates>('http://localhost:8080/api/rates/param').subscribe(rates => {
      this.rates = new Map(Object.entries(rates.rates));
    })
  }

  deleteBank(key: string, index: number) {
    let banks = this.rates.get(key);
    if (banks) {
      delete banks[index];
      this.rates.set(key, banks);
    }
  }

  editBank(key: string, index: number) {
    let banks = this.rates.get(key)
    let bank: Bank | null
    if (banks) {
      bank = banks[index]
    } else {
      return
    }

    const dialogRef = this.dialog.open(EditBankDialog, {
      data: bank,
      width: '440px',
      maxWidth: '92vw',
    })

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        let newBank: Bank = result
        let banks = this.rates.get(key);
        if (banks) {
          banks[index] = newBank;
          this.rates.set(key, banks);
        }
      }
    })
  }

  editRate(key: string) {
    const dialogRef = this.dialog.open(EditRateNameDialog, {
      data: key,
      width: '440px',
      maxWidth: '92vw',
    })

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        let banks = this.rates.get(key)
        if (banks) {
          this.rates.set(result, banks)
          this.rates.delete(key)
        }
      }
    })
  }

  deleteRate(key: string) {
    this.rates.delete(key);
  }

  save() {
    const objFromMap = Object.fromEntries(this.rates);
    this.http.patch('http://localhost:8080/api/rates/param', {"rates": objFromMap}, { observe: 'response' , responseType: 'text'}).subscribe({
      next: response => {
        if (response.status != 200) {
          console.error('Error occurred while saving rates.');
          this.snackBar.open('Не удалось сохранить курсы', 'Закрыть', { duration: 3000 });
        } else {
          this.snackBar.open('Курсы сохранены', 'Закрыть', { duration: 3000 });
        }
      },
      error: () => {
        this.snackBar.open('Не удалось сохранить курсы', 'Закрыть', { duration: 3000 });
      }
    })
  }

  addRate() {
    const dialogRef = this.dialog.open(AddRateNameDialog, {
      width: '440px',
      maxWidth: '92vw',
    })

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        if (!this.rates.has(result)) {
          this.rates.set(result, [])
        }
      }
    })
  }

  addBank(key: string) {
    const dialogRef = this.dialog.open(AddBankDialog, {
      width: '440px',
      maxWidth: '92vw',
    })

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        let newBank: Bank = result
        let banks = this.rates.get(key);
        if (banks) {
          banks.push(newBank);
          this.rates.set(key, banks);
        }
      }
    })
  }

  minRate(banks: Bank[]): number | null {
    let min: number | null = null;
    for (const bank of banks) {
      if (!bank) {
        continue;
      }
      if (min === null || bank.rate_value < min) {
        min = bank.rate_value;
      }
    }
    return min;
  }

  hasBanks(banks: Bank[]): boolean {
    return banks.some(bank => !!bank);
  }
}

export interface Rates {
  rates: Map<string, Bank[]>;
}

export interface Bank {
  bank_name: string;
  rate_value: number;
}

@Component({
  selector: 'edit-bank-dialog',
  template: `
    <h2 mat-dialog-title class="dialog-title">
      <span>Редактировать банк</span>
      <button mat-icon-button type="button" (click)="close()" aria-label="Закрыть">
        <mat-icon>close</mat-icon>
      </button>
    </h2>
    <mat-dialog-content>
      <div class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Название банка</mat-label>
          <input matInput [(ngModel)]="newBankName" autocomplete="off" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Значение курса</mat-label>
          <input matInput type="number" step="0.0001" [(ngModel)]="newRate" autocomplete="off" />
        </mat-form-field>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="close()">Отмена</button>
      <button mat-flat-button [mat-dialog-close]="returnNewBank()" cdkFocusInitial>Сохранить</button>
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
  standalone: true
})
export class EditBankDialog {
  readonly dialogRef = inject(MatDialogRef<EditBankDialog>);
  readonly oldBank = inject<Bank>(MAT_DIALOG_DATA);

  newBankName: string = this.oldBank.bank_name
  newRate: number = this.oldBank.rate_value

  close(): void {
    this.dialogRef.close();
  }

  returnNewBank(): Bank {
    return {"bank_name": this.newBankName, "rate_value": Number(this.newRate)}
  }
}

@Component({
  selector: 'edit-rate-dialog',
  template: `
    <h2 mat-dialog-title class="dialog-title">
      <span>Переименовать валюту</span>
      <button mat-icon-button type="button" (click)="close()" aria-label="Закрыть">
        <mat-icon>close</mat-icon>
      </button>
    </h2>
    <mat-dialog-content>
      <div class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Название валюты</mat-label>
          <input matInput [(ngModel)]="newRateName" autocomplete="off" />
        </mat-form-field>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="close()">Отмена</button>
      <button mat-flat-button [mat-dialog-close]="returnNewRateName()" cdkFocusInitial>Сохранить</button>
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
  standalone: true
})
export class EditRateNameDialog {
  readonly dialogRef = inject(MatDialogRef<EditRateNameDialog>);
  readonly oldRateName: string = inject<string>(MAT_DIALOG_DATA);

  newRateName: string = this.oldRateName

  close(): void {
    this.dialogRef.close();
  }

  returnNewRateName(): string {
    return this.newRateName
  }
}

@Component({
  selector: 'add-rate-dialog',
  template: `
    <h2 mat-dialog-title class="dialog-title">
      <span>Новая валюта</span>
      <button mat-icon-button type="button" (click)="close()" aria-label="Закрыть">
        <mat-icon>close</mat-icon>
      </button>
    </h2>
    <mat-dialog-content>
      <div class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Название валюты</mat-label>
          <input matInput [(ngModel)]="newRateName" placeholder="USD" autocomplete="off" />
        </mat-form-field>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="close()">Отмена</button>
      <button mat-flat-button [mat-dialog-close]="returnNewRateName()" cdkFocusInitial>Сохранить</button>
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
  standalone: true
})
export class AddRateNameDialog {
  readonly dialogRef = inject(MatDialogRef<AddRateNameDialog>);
  newRateName: string = ""

  close(): void {
    this.dialogRef.close();
  }

  returnNewRateName(): string {
    return this.newRateName
  }
}

@Component({
  selector: 'add-bank-dialog',
  template: `
    <h2 mat-dialog-title class="dialog-title">
      <span>Новый банк</span>
      <button mat-icon-button type="button" (click)="close()" aria-label="Закрыть">
        <mat-icon>close</mat-icon>
      </button>
    </h2>
    <mat-dialog-content>
      <div class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Название банка</mat-label>
          <input matInput [(ngModel)]="newBankName" autocomplete="off" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Значение курса</mat-label>
          <input matInput type="number" step="0.0001" [(ngModel)]="newRate" autocomplete="off" />
        </mat-form-field>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="close()">Отмена</button>
      <button mat-flat-button [mat-dialog-close]="returnNewBank()" cdkFocusInitial>Сохранить</button>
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
  standalone: true
})
export class AddBankDialog {
  readonly dialogRef = inject(MatDialogRef<AddBankDialog>);

  newBankName: string = ""
  newRate: number = 0

  close(): void {
    this.dialogRef.close();
  }

  returnNewBank(): Bank {
    return {"bank_name": this.newBankName, "rate_value": Number(this.newRate)}
  }
}

