package server

import (
	"context"
	"gateway/service"
)

type Server struct {
	service  Service
	loadTest LoadTestAPI
}

func New(service Service, loadTest LoadTestAPI) *Server {
	return &Server{service: service, loadTest: loadTest}
}

type Service interface {
	Pay(ctx context.Context, req *service.PayRequest) (*service.PayResponse, error)
	PayStatus(ctx context.Context, req *service.PayStatusRequest) (service.PayStatus, error)
}

type LoadTestAPI interface {
	Start(ctx context.Context, req *service.LoadTestStartRequest) (*service.LoadTestStartResponse, error)
	Stop(ctx context.Context, req *service.LoadTestStopRequest) error
	Status(ctx context.Context, testID string) (*service.LoadTestMetrics, error)
	History(ctx context.Context) []service.LoadTestSummary
}
