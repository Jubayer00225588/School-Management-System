package controllers

import (
	"net/http"
	"school-management-backend/database"
	"school-management-backend/models"
	"time"

	"github.com/gin-gonic/gin"
)

type AnalyticsController struct{}

func NewAnalyticsController() *AnalyticsController {
	return &AnalyticsController{}
}

func (ctrl *AnalyticsController) GetAdminDashboardStats(c *gin.Context) {
	var totalStudents, totalTeachers, totalClasses int64
	var totalInvoiced, totalPaid float64

	database.DB.Model(&models.Student{}).Count(&totalStudents)
	database.DB.Model(&models.Teacher{}).Count(&totalTeachers)
	database.DB.Model(&models.Class{}).Count(&totalClasses)

	database.DB.Model(&models.FeeInvoice{}).Select("COALESCE(SUM(total_amount), 0)").Scan(&totalInvoiced)
	database.DB.Model(&models.FeeInvoice{}).Select("COALESCE(SUM(paid_amount), 0)").Scan(&totalPaid)

	today := time.Now().Format("2006-01-02")
	var presentToday, absentToday int64
	database.DB.Model(&models.Attendance{}).Where("date = ? AND status = ?", today, models.StatusPresent).Count(&presentToday)
	database.DB.Model(&models.Attendance{}).Where("date = ? AND status = ?", today, models.StatusAbsent).Count(&absentToday)

	c.JSON(http.StatusOK, models.APIResponse{
		Success: true,
		Data: gin.H{
			"total_students": totalStudents,
			"total_teachers": totalTeachers,
			"total_classes":  totalClasses,
			"financials": gin.H{
				"total_invoiced": totalInvoiced,
				"total_collected": totalPaid,
				"total_due":      totalInvoiced - totalPaid,
			},
			"today_attendance": gin.H{
				"present": presentToday,
				"absent":  absentToday,
			},
		},
	})
}