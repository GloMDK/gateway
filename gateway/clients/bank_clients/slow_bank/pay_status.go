package slow_bank

import (
	"context"
	"gateway/service"
	"time"
)

const slowBankPayStatusDelay = 300 * time.Millisecond

func (c *SlowBankClient) PayStatus(ctx context.Context, req *service.PayStatusRequest) (service.PayStatus, error) {
	time.Sleep(slowBankPayStatusDelay)
	return getRandomStatusOrError()
}
