package server

import (
	"encoding/json"
	"fmt"
	"time"

	"github.com/gofiber/fiber/v2"
)

func (s *Server) Analytics(c *fiber.Ctx) error {
	days, err := queryInt(c, "days", defaultAnalyticsDays)
	if err != nil {
		return fiber.NewError(fiber.StatusUnprocessableEntity, fmt.Sprintf("days query param error: %v", err))
	}
	if days <= 0 || days > maxAnalyticsDays {
		return fiber.NewError(fiber.StatusUnprocessableEntity,
			fmt.Sprintf("days query param must be in 1..%d", maxAnalyticsDays))
	}

	// Календарные дни включая сегодняшний; в docker-контейнерах время UTC.
	today := time.Now().UTC().Truncate(24 * time.Hour)
	startDay := today.AddDate(0, 0, -(days - 1))

	rawDays := make([]AnalyticsDay, 0, days)
	if err = s.db.Raw(`
		SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS date,
		       COUNT(*) AS count,
		       COALESCE(SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END), 0) AS success_count,
		       COALESCE(SUM(CASE WHEN status = 0 THEN 1 ELSE 0 END), 0) AS failed_count,
		       COALESCE(SUM(CASE WHEN status = 1 THEN amount ELSE 0 END), 0) AS success_amount
		FROM transactions
		WHERE created_at >= ?
		GROUP BY 1
		ORDER BY 1`, startDay).Scan(&rawDays).Error; err != nil {
		return fiber.NewError(fiber.StatusInternalServerError,
			fmt.Sprintf("db.Raw analytics days error: %v", err))
	}

	byDate := make(map[string]AnalyticsDay, len(rawDays))
	for _, d := range rawDays {
		byDate[d.Date] = d
	}

	series := make([]AnalyticsDay, 0, days)
	var total, successCount, failedCount int64
	var successAmount float64
	for i := 0; i < days; i++ {
		date := startDay.AddDate(0, 0, i).Format("2006-01-02")
		day := byDate[date]
		if day.Date == "" {
			day = AnalyticsDay{Date: date}
		}
		series = append(series, day)
		total += day.Count
		successCount += day.SuccessCount
		failedCount += day.FailedCount
		successAmount += day.SuccessAmount
	}

	byStatus := make([]AnalyticsStatusCount, 0)
	if err = s.db.Raw(`
		SELECT status, COUNT(*) AS count
		FROM transactions
		WHERE created_at >= ?
		GROUP BY status
		ORDER BY status`, startDay).Scan(&byStatus).Error; err != nil {
		return fiber.NewError(fiber.StatusInternalServerError,
			fmt.Sprintf("db.Raw analytics statuses error: %v", err))
	}

	body, err := json.Marshal(&Analytics{
		PeriodDays:    days,
		Total:         total,
		SuccessCount:  successCount,
		FailedCount:   failedCount,
		SuccessAmount: successAmount,
		Series:        series,
		ByStatus:      byStatus,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, fmt.Sprintf("json.Marshal error: %v", err))
	}

	return c.Status(fiber.StatusOK).Send(body)
}
