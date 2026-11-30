package controllers

import (
	"net/http"
	"school-management-backend/database"
	"school-management-backend/models"
	"school-management-backend/services"

	"github.com/gin-gonic/gin"
)

type AttendanceController struct {
	attendanceService services.AttendanceService
}

// services.AttendanceService আর্গুমেন্ট গ্রহণ করবে যাতে main.go এর কলের সাথে মিলে যায়
func NewAttendanceController(attendanceService services.AttendanceService) *AttendanceController {
	return &AttendanceController{
		attendanceService: attendanceService,
	}
}

type AttendanceRecordInput struct {
	StudentID uint   `json:"student_id" binding:"required"`
	ClassID   uint   `json:"class_id" binding:"required"`
	SectionID uint   `json:"section_id"`
	Status    string `json:"status" binding:"required"` // PRESENT, ABSENT, LATE
	Date      string `json:"date" binding:"required"`
}

type BatchAttendanceDTO struct {
	Records []AttendanceRecordInput `json:"records" binding:"required"`
}

// POST /api/attendance
func (ctrl *AttendanceController) MarkAttendance(c *gin.Context) {
	var input BatchAttendanceDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": err.Error()})
		return
	}

	tx := database.DB.Begin()

	for _, rec := range input.Records {
		var attendance models.Attendance

		err := tx.Where("student_id = ? AND date = ?", rec.StudentID, rec.Date).First(&attendance).Error

		statusValue := models.AttendanceStatus(rec.Status)

		if err == nil {
			attendance.Status = statusValue
			attendance.ClassID = rec.ClassID
			attendance.SectionID = rec.SectionID
			if err := tx.Save(&attendance).Error; err != nil {
				tx.Rollback()
				c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to update record"})
				return
			}
		} else {
			attendance = models.Attendance{
				StudentID: rec.StudentID,
				ClassID:   rec.ClassID,
				SectionID: rec.SectionID,
				Status:    statusValue,
				Date:      rec.Date,
			}
			if err := tx.Create(&attendance).Error; err != nil {
				tx.Rollback()
				c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to save record"})
				return
			}
		}
	}

	tx.Commit()
	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Attendance recorded successfully"})
}

// GET /api/attendance
func (ctrl *AttendanceController) GetAttendance(c *gin.Context) {
	classID := c.Query("class_id")
	sectionID := c.Query("section_id")
	date := c.Query("date")

	var records []models.Attendance
	q := database.DB.Preload("Student.User")

	if classID != "" {
		q = q.Where("class_id = ?", classID)
	}
	if sectionID != "" {
		q = q.Where("section_id = ?", sectionID)
	}
	if date != "" {
		// LIKE অথবা DATE() কাস্ট ব্যবহার করা যাতে টাইমস্ট্যাম্প থাকলেও হুবহু ম্যাচ করে
		q = q.Where("date LIKE ? OR date = ?", date+"%", date)
	}

	if err := q.Find(&records).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to fetch attendance"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "data": records})
}