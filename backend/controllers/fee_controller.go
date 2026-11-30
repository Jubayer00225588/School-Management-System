package controllers

import (
	"net/http"
	"school-management-backend/models"
	"school-management-backend/services"
	"strconv"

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

func (ctrl *FeeController) GetStudentInvoices(c *gin.Context) {
	studentID, _ := strconv.Atoi(c.Param("student_id"))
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
	collectedBy := c.GetUint("userID")
	payment, err := ctrl.service.ProcessPayment(&dto, collectedBy)
	if err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{Success: true, Message: "Payment recorded", Data: payment})
}