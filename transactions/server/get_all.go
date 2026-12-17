package server

import (
	"encoding/json"
	"fmt"
	"github.com/gofiber/fiber/v2"
	"strconv"
)

func (s *Server) GetAll(c *fiber.Ctx) error {
	limit, err := queryInt(c, "limit", defaultTransactionsLimit)
	if err != nil {
		return fiber.NewError(fiber.StatusUnprocessableEntity, fmt.Sprintf("limit query param error: %v", err))
	}
	offset, err := queryInt(c, "offset", 0)
	if err != nil {
		return fiber.NewError(fiber.StatusUnprocessableEntity, fmt.Sprintf("offset query param error: %v", err))
	}
	if limit <= 0 {
		return fiber.NewError(fiber.StatusUnprocessableEntity, "limit query param must be positive")
	}
	if limit > maxTransactionsLimit {
		limit = maxTransactionsLimit
	}
	if offset < 0 {
		return fiber.NewError(fiber.StatusUnprocessableEntity, "offset query param must be non-negative")
	}

	var total int64
	if err = s.db.Model(&Transactions{}).Count(&total).Error; err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, fmt.Sprintf("db.Count error: %v", err))
	}

	trans := make([]Transactions, 0, limit)
	if err = s.db.Order("id DESC").Limit(limit).Offset(offset).Find(&trans).Error; err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, fmt.Sprintf("db.Find error: %v", err))
	}

	body, err := json.Marshal(&TransactionsPage{
		Items:  trans,
		Total:  total,
		Limit:  limit,
		Offset: offset,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, fmt.Sprintf("json.Marshal error: %v", err))
	}

	return c.Status(fiber.StatusOK).Send(body)
}

func queryInt(c *fiber.Ctx, name string, defaultValue int) (int, error) {
	raw := c.Query(name)
	if raw == "" {
		return defaultValue, nil
	}
	value, err := strconv.Atoi(raw)
	if err != nil {
		return 0, fmt.Errorf("strconv.Atoi(%q) error: %w", raw, err)
	}
	return value, nil
}
