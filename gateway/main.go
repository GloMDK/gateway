package main

import (
	"gateway/clients/bank_clients/fast_bank"
	"gateway/clients/bank_clients/slow_bank"
	"gateway/clients/rates_client"
	"gateway/clients/transactions_client"
	"gateway/server"
	"gateway/service"
	"github.com/gofiber/contrib/fiberzap/v2"
	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"go.uber.org/zap"
	"log"
	"net/http"
	_ "net/http/pprof"
	"time"
)

func main() {
	app := fiber.New()
	appService := initService()
	loadTest := service.NewLoadTestEngine(appService)
	appServer := server.New(appService, loadTest)

	app.Use(cors.New(cors.Config{
		AllowOrigins: "*",
	}))

	addRoutes(app, appServer)
	addLoadTestRoutes(app, appServer)
	initLogger(app)
	initPprof()

	log.Fatal(app.Listen(":3000"))
}

func addRoutes(app *fiber.App, s *server.Server) {
	app.Post("/pay", s.Pay)
	app.Get("/pay_status/+", s.PayStatus)
}

func addLoadTestRoutes(app *fiber.App, s *server.Server) {
	app.Post("/loadtest/start", s.LoadTestStart)
	app.Post("/loadtest/stop", s.LoadTestStop)
	app.Get("/loadtest/status/:id", s.LoadTestStatus)
	app.Get("/loadtest/history", s.LoadTestHistory)
}

func initLogger(app *fiber.App) {
	logger, _ := zap.NewProduction()
	defer logger.Sync()

	app.Use(fiberzap.New(fiberzap.Config{
		Logger: logger,
	}))
}

func initPprof() {
	go func() {
		log.Println("pprof listening on :6060")
		if err := http.ListenAndServe(":6060", nil); err != nil {
			log.Printf("pprof server error: %v", err)
		}
	}()
}

func initService() *service.Service {
	httpClient := &http.Client{
		Transport: http.DefaultTransport,
		Timeout:   60 * time.Second,
	}
	slowBankClient := slow_bank.New(nil)
	fastBankClient := fast_bank.New(nil)
	ratesClient := rates_client.New("http://rates:3001", httpClient, slowBankClient, fastBankClient)
	transactionsClient := transactions_client.New("http://transactions:3002", httpClient)

	return service.New(ratesClient, transactionsClient)
}
