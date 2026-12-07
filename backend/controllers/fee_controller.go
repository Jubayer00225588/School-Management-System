package controllers

import (
	"fmt"
	"net/http"
	"school-management-backend/database"
	"school-management-backend/models"
	"school-management-backend/services"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
)

type FeeController struct {
	service services.FeeService
}

func NewFeeController(service services.FeeService) *FeeController {
	return &FeeController{service: service}
}

func (ctrl *FeeController) CreateStructure(c *gin.Context) {
	var dto models.CreateFeeStructureDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	fs, err := ctrl.service.CreateFeeStructure(&dto)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusCreated, models.APIResponse{Success: true, Message: "Fee structure set", Data: fs})
}

func (ctrl *FeeController) GenerateInvoices(c *gin.Context) {
	var dto models.GenerateClassInvoicesDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	count, err := ctrl.service.GenerateClassInvoices(&dto)
	if err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{
		Success: true,
		Message: "Invoices generated successfully",
		Data:    gin.H{"total_generated": count},
	})
}

func (ctrl *FeeController) GetAllInvoices(c *gin.Context) {
	roleVal, _ := c.Get("userRole")
	userIDVal, _ := c.Get("userID")
	role := ""
	if roleVal != nil {
		role = fmt.Sprintf("%v", roleVal)
	}

	search := strings.TrimSpace(c.Query("search"))
	status := strings.TrimSpace(c.Query("status"))
	classID := strings.TrimSpace(c.Query("class_id"))

	var invoices []models.FeeInvoice

	query := database.DB.Model(&models.FeeInvoice{}).
		Preload("Student.User").
		Preload("Student.Class").
		Preload("Student.Section").
		Preload("FeeStructure").
		Joins("INNER JOIN students ON students.id = fee_invoices.student_id").
		Joins("INNER JOIN users ON users.id = students.user_id")

	// STRICT STUDENT ISOLATION: স্টুডেন্ট কেবল নিজের ইনভয়েস দেখতে পাবে
	if role == "STUDENT" {
		var myStudentID uint
		database.DB.Table("students").Select("id").Where("user_id = ? AND deleted_at IS NULL", userIDVal).Scan(&myStudentID)
		query = query.Where("fee_invoices.student_id = ?", myStudentID)
	} else {
		if status != "" {
			query = query.Where("fee_invoices.status = ?", status)
		}
		if classID != "" {
			query = query.Where("students.class_id = ?", classID)
		}
		if search != "" {
			pattern := "%" + search + "%"
			query = query.Where(
				"(users.name ILIKE ? OR students.admission_no ILIKE ? OR students.roll_no ILIKE ? OR fee_invoices.invoice_no ILIKE ?)",
				pattern, pattern, pattern, pattern,
			)
		}
	}

	if err := query.Order("fee_invoices.id DESC").Find(&invoices).Error; err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: "Failed to fetch invoices: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, models.APIResponse{Success: true, Data: invoices})
}

func (ctrl *FeeController) GetStudentInvoices(c *gin.Context) {
	roleVal, _ := c.Get("userRole")
	userIDVal, _ := c.Get("userID")
	studentID, _ := strconv.Atoi(c.Param("student_id"))

	if fmt.Sprintf("%v", roleVal) == "STUDENT" {
		var myStudentID uint
		database.DB.Table("students").Select("id").Where("user_id = ? AND deleted_at IS NULL", userIDVal).Scan(&myStudentID)
		studentID = int(myStudentID)
	}

	invoices, err := ctrl.service.GetStudentInvoices(uint(studentID))
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{Success: true, Data: invoices})
}

func (ctrl *FeeController) Pay(c *gin.Context) {
	var dto models.RecordPaymentDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	collectedBy := c.GetUint("user_id")
	payment, err := ctrl.service.ProcessPayment(&dto, collectedBy)
	if err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{Success: true, Message: "Payment recorded", Data: payment})
}
