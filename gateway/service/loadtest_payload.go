package service

import (
	"fmt"
	"math"
	"math/rand/v2"
	"strings"
	"time"
)

// Профили валют синхронизированы с seed-деревом rates/cache_client/client.go:
// коды валют должны там присутствовать, а минимальный курс — быть у FastBank/SlowBank.
type loadTestCurrencyProfile struct {
	CurrencyCode uint16
	MinAmount    float64
	MaxAmount    float64
}

var loadTestCurrencyProfiles = []loadTestCurrencyProfile{
	{CurrencyCode: 643, MinAmount: 500, MaxAmount: 50000},
	{CurrencyCode: 840, MinAmount: 10, MaxAmount: 2000},
	{CurrencyCode: 978, MinAmount: 10, MaxAmount: 2000},
	{CurrencyCode: 156, MinAmount: 50, MaxAmount: 10000},
	{CurrencyCode: 123, MinAmount: 100, MaxAmount: 10000},
	{CurrencyCode: 321, MinAmount: 100, MaxAmount: 10000},
}

const maxLoadTestSpreadDays = 90

func randomLoadTestProfile() loadTestCurrencyProfile {
	return loadTestCurrencyProfiles[rand.IntN(len(loadTestCurrencyProfiles))]
}

func randomLoadTestCurrencyCode() uint16 {
	return randomLoadTestProfile().CurrencyCode
}

func randomLoadTestAmount(p loadTestCurrencyProfile) float64 {
	amount := p.MinAmount + rand.Float64()*(p.MaxAmount-p.MinAmount)
	return math.Round(amount*100) / 100
}

func randomLoadTestPayRequest(spreadDays int) *PayRequest {
	p := randomLoadTestProfile()
	return &PayRequest{
		Amount:       randomLoadTestAmount(p),
		CurrencyCode: p.CurrencyCode,
		Pan:          randomLoadTestPan(),
		CVV:          randomLoadTestCVV(),
		Expired:      randomLoadTestExpired(),
		CreatedAt:    randomLoadTestCreatedAt(spreadDays),
	}
}

func randomLoadTestPan() string {
	var b strings.Builder
	b.Grow(16)
	b.WriteByte([]byte{'2', '4', '5'}[rand.IntN(3)])
	for i := 0; i < 15; i++ {
		b.WriteByte(byte('0' + rand.IntN(10)))
	}
	return b.String()
}

func randomLoadTestCVV() string {
	return fmt.Sprintf("%03d", rand.IntN(1000))
}

func randomLoadTestExpired() string {
	return fmt.Sprintf("%02d/%02d", 1+rand.IntN(12), 26+rand.IntN(5))
}

func randomLoadTestCreatedAt(spreadDays int) *time.Time {
	if spreadDays <= 1 {
		return nil
	}
	now := time.Now().UTC()
	day := now.Truncate(24 * time.Hour)
	dayOffset := rand.IntN(spreadDays)
	start := day.AddDate(0, 0, -dayOffset)
	end := start.Add(24*time.Hour - time.Second)
	if dayOffset == 0 {
		end = now
	}
	if !end.After(start) {
		return &start
	}
	seconds := int64(end.Sub(start).Seconds())
	createdAt := start.Add(time.Duration(rand.Int64N(seconds+1)) * time.Second)
	return &createdAt
}

var loadTestBankNames = []BankName{"FastBank", "SlowBank"}

var loadTestValidStatuses = []PayStatus{
	PayStatusFail, PayStatusSuccess, PayStatusPending, PayStatusNew,
}

func randomLoadTestBankName() BankName {
	return loadTestBankNames[rand.IntN(len(loadTestBankNames))]
}

func randomLoadTestStatus() PayStatus {
	return loadTestValidStatuses[rand.IntN(len(loadTestValidStatuses))]
}
