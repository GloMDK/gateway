package fast_bank

import (
	"context"
	"gateway/service"
	"time"
)

const fastBankPayStatusDelay = 50 * time.Millisecond

func (c *FastBankClient) PayStatus(ctx context.Context, req *service.PayStatusRequest) (service.PayStatus, error) {
	time.Sleep(fastBankPayStatusDelay)
	return getRandomStatusOrError()
}
