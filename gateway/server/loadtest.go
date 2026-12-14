package server

import (
	"encoding/json"
	"fmt"
	"gateway/service"
	"github.com/gofiber/fiber/v2"
)

func (s *Server) LoadTestStart(c *fiber.Ctx) error {
	req := &service.LoadTestStartRequest{}
	if err := json.Unmarshal(c.Body(), req); err != nil {
		return fiber.NewError(fiber.StatusUnprocessableEntity, fmt.Sprintf("json.Unmarshal error: %v", err))
	}
	resp, err := s.loadTest.Start(c.UserContext(), req)
	if err != nil {
		return fiber.NewError(fiber.StatusUnprocessableEntity, fmt.Sprintf("loadTest.Start error: %v", err))
	}
	body, err := json.Marshal(resp)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, fmt.Sprintf("json.Marshal error: %v", err))
	}
	return c.Status(fiber.StatusOK).Send(body)
}

func (s *Server) LoadTestStop(c *fiber.Ctx) error {
	req := &service.LoadTestStopRequest{}
	if err := json.Unmarshal(c.Body(), req); err != nil {
		return fiber.NewError(fiber.StatusUnprocessableEntity, fmt.Sprintf("json.Unmarshal error: %v", err))
	}
	if err := s.loadTest.Stop(c.UserContext(), req); err != nil {
		return fiber.NewError(fiber.StatusNotFound, fmt.Sprintf("loadTest.Stop error: %v", err))
	}
	return c.SendStatus(fiber.StatusOK)
}

func (s *Server) LoadTestStatus(c *fiber.Ctx) error {
	testID := c.Params("id")
	resp, err := s.loadTest.Status(c.UserContext(), testID)
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, fmt.Sprintf("loadTest.Status error: %v", err))
	}
	body, err := json.Marshal(resp)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, fmt.Sprintf("json.Marshal error: %v", err))
	}
	return c.Status(fiber.StatusOK).Send(body)
}

func (s *Server) LoadTestHistory(c *fiber.Ctx) error {
	resp := s.loadTest.History(c.UserContext())
	body, err := json.Marshal(resp)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, fmt.Sprintf("json.Marshal error: %v", err))
	}
	return c.Status(fiber.StatusOK).Send(body)
}
