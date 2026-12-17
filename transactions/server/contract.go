package server

import "time"

const (
	defaultTransactionsLimit = 50
	maxTransactionsLimit     = 200
	defaultAnalyticsDays     = 7
	maxAnalyticsDays         = 90
)

type Transactions struct {
	ID           uint      `gorm:"primaryKey;type:serial;" json:"id"`
	CurrencyCode uint16    `gorm:"type:integer;" json:"currency_code"`
	Amount       float64   `json:"amount"`
	BankName     string    `json:"bank_name"`
	Status       uint8     `gorm:"type:smallint;" json:"status"`
	CreatedAt    time.Time `gorm:"type:timestamp;" json:"created_at"`
}

type UpdateRequest struct {
	Status uint8 `json:"status"`
}

type TransactionsPage struct {
	Items  []Transactions `json:"items"`
	Total  int64          `json:"total"`
	Limit  int            `json:"limit"`
	Offset int            `json:"offset"`
}

type AnalyticsDay struct {
	Date          string  `gorm:"column:date" json:"date"`
	Count         int64   `gorm:"column:count" json:"count"`
	SuccessCount  int64   `gorm:"column:success_count" json:"success_count"`
	FailedCount   int64   `gorm:"column:failed_count" json:"failed_count"`
	SuccessAmount float64 `gorm:"column:success_amount" json:"success_amount"`
}

type AnalyticsStatusCount struct {
	Status uint8 `gorm:"column:status" json:"status"`
	Count  int64 `gorm:"column:count" json:"count"`
}

type Analytics struct {
	PeriodDays    int                    `json:"period_days"`
	Total         int64                  `json:"total"`
	SuccessCount  int64                  `json:"success_count"`
	FailedCount   int64                  `json:"failed_count"`
	SuccessAmount float64                `json:"success_amount"`
	Series        []AnalyticsDay         `json:"series"`
	ByStatus      []AnalyticsStatusCount `json:"by_status"`
}
