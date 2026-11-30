package middleware

import (
	"net/http"
	"school-management-backend/models"

	"github.com/gin-gonic/gin"
)

func GlobalErrorHandler() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Next()

		// Request cycle শেষে কোনো ত্রুটি রেজিস্টার হয়েছে কি না তা চেক করা
		if len(c.Errors) > 0 {
			err := c.Errors.Last()

			statusCode := c.Writer.Status()
			if statusCode == http.StatusOK {
				statusCode = http.StatusInternalServerError
			}

			c.JSON(statusCode, models.APIResponse{
				Success: false,
				Message: "An error occurred while processing your request",
				Error:   err.Error(),
			})
		}
	}
}