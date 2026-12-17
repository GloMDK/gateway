package service

type LoadTestConfig struct {
	Operation       string `json:"operation"`
	Concurrency     int    `json:"concurrency"`
	DurationSeconds int    `json:"duration_seconds"`
	SpreadDays      int    `json:"spread_days"`
}

type LoadTestStartRequest struct {
	Operation       string `json:"operation"`
	Concurrency     int    `json:"concurrency"`
	DurationSeconds int    `json:"duration_seconds"`
	SpreadDays      int    `json:"spread_days"`
}

type LoadTestStartResponse struct {
	TestID string `json:"test_id"`
}

type LoadTestStopRequest struct {
	TestID string `json:"test_id"`
}

type LoadTestStatus string

const (
	LoadTestStatusRunning   LoadTestStatus = "running"
	LoadTestStatusStopping  LoadTestStatus = "stopping"
	LoadTestStatusCompleted LoadTestStatus = "completed"
	LoadTestStatusStopped   LoadTestStatus = "stopped"
	LoadTestStatusFailed    LoadTestStatus = "failed"
)

type LatencyStats struct {
	Min float64 `json:"min"`
	Avg float64 `json:"avg"`
	P50 float64 `json:"p50"`
	P95 float64 `json:"p95"`
	P99 float64 `json:"p99"`
	Max float64 `json:"max"`
}

type ErrorCount struct {
	Type  string `json:"type"`
	Count int    `json:"count"`
}

type LoadTestMetrics struct {
	TestID          string         `json:"test_id"`
	Status          LoadTestStatus `json:"status"`
	ElapsedSeconds  float64        `json:"elapsed_seconds"`
	TotalRequests   int            `json:"total_requests"`
	SuccessRequests int            `json:"success_requests"`
	FailedRequests  int            `json:"failed_requests"`
	CurrentRPS      float64        `json:"current_rps"`
	LatencyMs       LatencyStats   `json:"latency_ms"`
	Errors          []ErrorCount   `json:"errors,omitempty"`
}

type LoadTestSummary struct {
	TestID          string         `json:"test_id"`
	Status          LoadTestStatus `json:"status"`
	Operation       string         `json:"operation"`
	Concurrency     int            `json:"concurrency"`
	DurationSeconds int            `json:"duration_seconds"`
	SpreadDays      int            `json:"spread_days"`
	StartedAt       string         `json:"started_at"`
	CompletedAt     string         `json:"completed_at"`
	ElapsedSeconds  float64        `json:"elapsed_seconds"`
	TotalRequests   int            `json:"total_requests"`
	FailedRequests  int            `json:"failed_requests"`
	AvgRPS          float64        `json:"avg_rps"`
	LatencyMs       LatencyStats   `json:"latency_ms"`
}
