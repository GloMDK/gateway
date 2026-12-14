package slow_bank

import (
	"context"
	"gateway/service"
	"time"
)

const slowBankPayDelay = 300 * time.Millisecond

func (c *SlowBankClient) Pay(ctx context.Context, req *service.PayRequest) (service.PayStatus, error) {
	time.Sleep(slowBankPayDelay)
	return getRandomStatusOrError()
}
