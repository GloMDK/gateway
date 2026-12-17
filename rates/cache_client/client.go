package cache_client

import (
	"context"
	"fmt"
	"sync"
)

type InMemoryCacheClient struct {
	memory map[string][]byte
	mutex  *sync.RWMutex
}

func New() *InMemoryCacheClient {
	return &InMemoryCacheClient{
		memory: map[string][]byte{
			"rates": []byte(`{
    "rates": {
        "643": [
            {"bank_name": "FastBank", "rate_value": 0.32},
            {"bank_name": "SlowBank", "rate_value": 0.28},
            {"bank_name": "UnknownBank", "rate_value": 0.95}
        ],
        "840": [
            {"bank_name": "FastBank", "rate_value": 0.35},
            {"bank_name": "SlowBank", "rate_value": 0.48},
            {"bank_name": "UnknownBank", "rate_value": 0.9}
        ],
        "978": [
            {"bank_name": "FastBank", "rate_value": 0.44},
            {"bank_name": "SlowBank", "rate_value": 0.37},
            {"bank_name": "UnknownBank", "rate_value": 0.88}
        ],
        "156": [
            {"bank_name": "FastBank", "rate_value": 0.29},
            {"bank_name": "SlowBank", "rate_value": 0.33}
        ],
        "123": [
            {"bank_name": "FastBank", "rate_value": 0.3},
            {"bank_name": "SlowBank", "rate_value": 0.5}
        ],
        "321": [
            {"bank_name": "FastBank", "rate_value": 0.42},
            {"bank_name": "SlowBank", "rate_value": 0.61},
            {"bank_name": "UnknownBank", "rate_value": 1}
        ]
    }
}`),
		},
		mutex: &sync.RWMutex{},
	}
}

func (c *InMemoryCacheClient) Get(_ context.Context, key string) ([]byte, error) {
	c.mutex.RLock()
	defer c.mutex.RUnlock()

	data, found := c.memory[key]
	if !found {
		return nil, fmt.Errorf("no data found by key: %v", key)
	}

	return data, nil
}

func (c *InMemoryCacheClient) Set(_ context.Context, key string, val []byte) error {
	c.mutex.Lock()
	defer c.mutex.Unlock()

	c.memory[key] = val

	return nil
}
