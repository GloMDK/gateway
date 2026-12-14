package fast_bank

import (
	"context"
	"gateway/service"
	"time"
)

const fastBankPayDelay = 50 * time.Millisecond

func (c *FastBankClient) Pay(ctx context.Context, req *service.PayRequest) (service.PayStatus, error) {
	time.Sleep(fastBankPayDelay)
	return getRandomStatusOrError()
}
