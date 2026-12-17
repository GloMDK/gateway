package service

import (
	"context"
	"fmt"
	"sort"
	"sync"
	"sync/atomic"
	"time"
)

const (
	maxLoadTestConcurrency = 1000
	maxLoadTestDurationSec = 3600
	maxLoadTestHistory     = 100
	stopReasonDuration     = 1
	stopReasonManual       = 2
)

type LoadTestEngine struct {
	service *Service

	mu      sync.RWMutex
	active  map[string]*runningTest
	history []LoadTestSummary
}

func NewLoadTestEngine(service *Service) *LoadTestEngine {
	return &LoadTestEngine{
		service: service,
		active:  make(map[string]*runningTest),
		history: make([]LoadTestSummary, 0),
	}
}

type runningTest struct {
	testID    string
	config    LoadTestConfig
	startedAt time.Time

	stopCh     chan struct{}
	stopOnce   sync.Once
	stopReason atomic.Int32

	status      atomic.Value // хранит LoadTestStatus
	completedAt atomic.Int64

	totalRequests   atomic.Int64
	successRequests atomic.Int64
	failedRequests  atomic.Int64
	currentRPS      atomic.Int64

	latenciesMu sync.Mutex
	latencies   []float64

	errorsMu sync.Mutex
	errors   map[string]int
}

func newRunningTest(testID string, cfg LoadTestConfig) *runningTest {
	t := &runningTest{
		testID:    testID,
		config:    cfg,
		startedAt: time.Now(),
		stopCh:    make(chan struct{}),
		latencies: make([]float64, 0, 1024),
		errors:    make(map[string]int),
	}
	t.status.Store(LoadTestStatusRunning)
	return t
}

func (t *runningTest) currentStatus() LoadTestStatus {
	return t.status.Load().(LoadTestStatus)
}

func (t *runningTest) requestStop(reason int32) {
	t.stopOnce.Do(func() {
		t.stopReason.Store(reason)
		close(t.stopCh)
	})
}

func (t *runningTest) monitorRPS() {
	var last int64
	ticker := time.NewTicker(time.Second)
	defer ticker.Stop()
	for {
		select {
		case <-t.stopCh:
			return
		case <-ticker.C:
			now := t.totalRequests.Load()
			t.currentRPS.Store(now - last)
			last = now
		}
	}
}

func (t *runningTest) recordLatency(ms float64) {
	t.latenciesMu.Lock()
	t.latencies = append(t.latencies, ms)
	t.latenciesMu.Unlock()
}

func (t *runningTest) recordError(err error) {
	t.errorsMu.Lock()
	t.errors[err.Error()]++
	t.errorsMu.Unlock()
}

func (t *runningTest) snapshot() *LoadTestMetrics {
	t.latenciesMu.Lock()
	samples := make([]float64, len(t.latencies))
	copy(samples, t.latencies)
	t.latenciesMu.Unlock()

	t.errorsMu.Lock()
	errs := make([]ErrorCount, 0, len(t.errors))
	for k, v := range t.errors {
		errs = append(errs, ErrorCount{Type: k, Count: v})
	}
	t.errorsMu.Unlock()

	var elapsed float64
	if completed := t.completedAt.Load(); completed != 0 {
		elapsed = time.Unix(0, completed).Sub(t.startedAt).Seconds()
	} else {
		elapsed = time.Since(t.startedAt).Seconds()
	}

	return &LoadTestMetrics{
		TestID:          t.testID,
		Status:          t.currentStatus(),
		ElapsedSeconds:  elapsed,
		TotalRequests:   int(t.totalRequests.Load()),
		SuccessRequests: int(t.successRequests.Load()),
		FailedRequests:  int(t.failedRequests.Load()),
		CurrentRPS:      float64(t.currentRPS.Load()),
		LatencyMs:       computeLatencyStats(samples),
		Errors:          errs,
	}
}

func (t *runningTest) toSummary() LoadTestSummary {
	metrics := t.snapshot()
	duration := metrics.ElapsedSeconds
	var avgRPS float64
	if duration > 0 {
		avgRPS = float64(metrics.TotalRequests) / duration
	}
	return LoadTestSummary{
		TestID:          t.testID,
		Status:          metrics.Status,
		Operation:       t.config.Operation,
		Concurrency:     t.config.Concurrency,
		DurationSeconds: t.config.DurationSeconds,
		SpreadDays:      t.config.SpreadDays,
		StartedAt:       t.startedAt.Format(time.RFC3339),
		CompletedAt:     time.Unix(0, t.completedAt.Load()).Format(time.RFC3339),
		ElapsedSeconds:  duration,
		TotalRequests:   metrics.TotalRequests,
		FailedRequests:  metrics.FailedRequests,
		AvgRPS:          avgRPS,
		LatencyMs:       metrics.LatencyMs,
	}
}

func computeLatencyStats(samples []float64) LatencyStats {
	if len(samples) == 0 {
		return LatencyStats{}
	}
	sort.Float64s(samples)
	var sum float64
	for _, v := range samples {
		sum += v
	}
	n := len(samples)
	return LatencyStats{
		Min: samples[0],
		Avg: sum / float64(n),
		P50: samples[int(float64(n-1)*0.50)],
		P95: samples[int(float64(n-1)*0.95)],
		P99: samples[int(float64(n-1)*0.99)],
		Max: samples[n-1],
	}
}

func isValidOperation(op string) bool {
	switch op {
	case "pay", "rates", "transactions", "health":
		return true
	default:
		return false
	}
}

func (e *LoadTestEngine) Start(ctx context.Context, req *LoadTestStartRequest) (*LoadTestStartResponse, error) {
	if !isValidOperation(req.Operation) {
		return nil, fmt.Errorf("invalid operation: %s", req.Operation)
	}
	if req.Concurrency < 1 || req.Concurrency > maxLoadTestConcurrency {
		return nil, fmt.Errorf("concurrency must be between 1 and %d", maxLoadTestConcurrency)
	}
	if req.DurationSeconds < 1 || req.DurationSeconds > maxLoadTestDurationSec {
		return nil, fmt.Errorf("duration_seconds must be between 1 and %d", maxLoadTestDurationSec)
	}

	spreadDays := req.SpreadDays
	if spreadDays == 0 {
		spreadDays = 1
	}
	if spreadDays < 1 || spreadDays > maxLoadTestSpreadDays {
		return nil, fmt.Errorf("spread_days must be between 1 and %d", maxLoadTestSpreadDays)
	}

	testID := fmt.Sprintf("test-%d", time.Now().UnixNano())
	test := newRunningTest(testID, LoadTestConfig{
		Operation:       req.Operation,
		Concurrency:     req.Concurrency,
		DurationSeconds: req.DurationSeconds,
		SpreadDays:      spreadDays,
	})

	e.mu.Lock()
	e.active[testID] = test
	e.mu.Unlock()

	go e.executeTest(test)

	return &LoadTestStartResponse{TestID: testID}, nil
}

func (e *LoadTestEngine) executeTest(test *runningTest) {
	durationTimer := time.AfterFunc(
		time.Duration(test.config.DurationSeconds)*time.Second,
		func() { test.requestStop(stopReasonDuration) },
	)
	defer durationTimer.Stop()

	go test.monitorRPS()

	var wg sync.WaitGroup
	for i := 0; i < test.config.Concurrency; i++ {
		wg.Add(1)
		go func(id int) {
			defer wg.Done()
			e.workerLoop(test, id)
		}(i)
	}

	<-test.stopCh
	test.status.Store(LoadTestStatusStopping)

	wg.Wait()

	if test.stopReason.Load() == stopReasonManual {
		test.status.Store(LoadTestStatusStopped)
	} else {
		test.status.Store(LoadTestStatusCompleted)
	}
	test.completedAt.Store(time.Now().UnixNano())

	e.finalize(test)
}

func (e *LoadTestEngine) workerLoop(test *runningTest, workerID int) {
	for {
		select {
		case <-test.stopCh:
			return
		default:
		}

		start := time.Now()
		err := e.runOnce(context.Background(), test)
		latencyMs := float64(time.Since(start).Microseconds()) / 1000.0

		test.totalRequests.Add(1)
		test.recordLatency(latencyMs)
		if err != nil {
			test.failedRequests.Add(1)
			test.recordError(err)
		} else {
			test.successRequests.Add(1)
		}
	}
}

func (e *LoadTestEngine) runOnce(ctx context.Context, test *runningTest) error {
	op := test.config.Operation
	switch op {
	case "pay":
		_, err := e.service.Pay(ctx, randomLoadTestPayRequest(test.config.SpreadDays))
		return err
	case "rates":
		_, err := e.service.ratesClient.ChooseBankClient(ctx, &ChooseBankClientRequest{
			CurrencyCode: randomLoadTestCurrencyCode(),
		})
		return err
	case "transactions":
		p := randomLoadTestProfile()
		_, err := e.service.transactionsClient.Create(ctx, &CreateTransactionRequest{
			Amount:       randomLoadTestAmount(p),
			CurrencyCode: p.CurrencyCode,
			BankName:     randomLoadTestBankName(),
			Status:       randomLoadTestStatus(),
			CreatedAt:    randomLoadTestCreatedAt(test.config.SpreadDays),
		})
		return err
	case "health":
		_, err := e.service.ratesClient.ChooseBankClient(ctx, &ChooseBankClientRequest{
			CurrencyCode: randomLoadTestCurrencyCode(),
		})
		return err
	default:
		return fmt.Errorf("unknown operation: %s", op)
	}
}

func (e *LoadTestEngine) Stop(ctx context.Context, req *LoadTestStopRequest) error {
	e.mu.RLock()
	test, exists := e.active[req.TestID]
	e.mu.RUnlock()
	if !exists {
		return fmt.Errorf("test %s is not running", req.TestID)
	}
	test.requestStop(stopReasonManual)
	return nil
}

func (e *LoadTestEngine) Status(ctx context.Context, testID string) (*LoadTestMetrics, error) {
	e.mu.RLock()
	test, exists := e.active[testID]
	if exists {
		e.mu.RUnlock()
		return test.snapshot(), nil
	}
	e.mu.RUnlock()

	e.mu.RLock()
	defer e.mu.RUnlock()
	for _, h := range e.history {
		if h.TestID == testID {
			return &LoadTestMetrics{
				TestID:          h.TestID,
				Status:          h.Status,
				ElapsedSeconds:  h.ElapsedSeconds,
				TotalRequests:   h.TotalRequests,
				SuccessRequests: h.TotalRequests - h.FailedRequests,
				FailedRequests:  h.FailedRequests,
				CurrentRPS:      0,
				LatencyMs:       h.LatencyMs,
			}, nil
		}
	}
	return nil, fmt.Errorf("test %s not found", testID)
}

func (e *LoadTestEngine) History(ctx context.Context) []LoadTestSummary {
	e.mu.RLock()
	defer e.mu.RUnlock()
	result := make([]LoadTestSummary, len(e.history))
	copy(result, e.history)
	return result
}

func (e *LoadTestEngine) finalize(test *runningTest) {
	e.mu.Lock()
	defer e.mu.Unlock()
	delete(e.active, test.testID)
	e.history = append(e.history, test.toSummary())
	if len(e.history) > maxLoadTestHistory {
		e.history = e.history[len(e.history)-maxLoadTestHistory:]
	}
}
