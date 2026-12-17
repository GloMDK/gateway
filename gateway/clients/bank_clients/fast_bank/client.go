package fast_bank

import (
	"fmt"
	"gateway/service"
	"math/rand/v2"
	"net/http"
)

const bankName = "FastBank"

type FastBankClient struct {
	httpClient HTTPClient
}

type HTTPClient interface {
	Do(*http.Request) (*http.Response, error)
}

func (c *FastBankClient) GetBankName() service.BankName {
	return bankName
}

func New(httpClient HTTPClient) *FastBankClient {
	return &FastBankClient{httpClient: httpClient}
}

func getRandomStatusOrError() (service.PayStatus, error) {
	switch n := rand.IntN(100); {
	case n < 60:
		return service.PayStatusSuccess, nil
	case n < 75:
		return service.PayStatusFail, nil
	case n < 85:
		return service.PayStatusPending, nil
	case n < 95:
		return service.PayStatusNew, nil
	default:
		return 0, fmt.Errorf("random bank error")
	}
}
