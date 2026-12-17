package slow_bank

import (
	"fmt"
	"gateway/service"
	"math/rand/v2"
	"net/http"
)

const bankName = "SlowBank"

type SlowBankClient struct {
	httpClient HTTPClient
}

type HTTPClient interface {
	Do(*http.Request) (*http.Response, error)
}

func (c *SlowBankClient) GetBankName() service.BankName {
	return bankName
}

func New(httpClient HTTPClient) *SlowBankClient {
	return &SlowBankClient{httpClient: httpClient}
}

func getRandomStatusOrError() (service.PayStatus, error) {
	switch n := rand.IntN(100); {
	case n < 50:
		return service.PayStatusSuccess, nil
	case n < 70:
		return service.PayStatusFail, nil
	case n < 90:
		return service.PayStatusPending, nil
	case n < 95:
		return service.PayStatusNew, nil
	default:
		return 0, fmt.Errorf("random bank error")
	}
}
