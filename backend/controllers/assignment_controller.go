package controllers

import (
	"net/http"
	"school-management-backend/models"
	"school-management-backend/services"
	"strconv"

	"github.com/gin-gonic/gin"
)

type AssignmentController struct {
	service services.AssignmentService
}

func NewAssignmentController(service services.AssignmentService) *AssignmentController {
	return &AssignmentController{service: service}
}

func (ctrl *AssignmentController) Create(c *gin.Context) {
	var dto models.CreateAssignmentDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	assignment, err := ctrl.service.CreateAssignment(&dto)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusCreated, models.APIResponse{Success: true, Message: "Assignment created", Data: assignment})
}

func (ctrl *AssignmentController) GetList(c *gin.Context) {
	classID, _ := strconv.Atoi(c.Query("class_id"))
	sectionID, _ := strconv.Atoi(c.Query("section_id"))
	list, err := ctrl.service.GetAssignments(uint(classID), uint(sectionID))
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{Success: true, Data: list})
}

func (ctrl *AssignmentController) Submit(c *gin.Context) {
	var dto models.SubmitAssignmentDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	studentID := c.GetUint("userID") // Assumes student user
	sub, err := ctrl.service.SubmitAssignment(studentID, &dto)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{Success: true, Message: "Assignment submitted", Data: sub})
}

func (ctrl *AssignmentController) Grade(c *gin.Context) {
	subID, _ := strconv.Atoi(c.Param("submission_id"))
	var dto models.GradeSubmissionDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	if err := ctrl.service.GradeSubmission(uint(subID), &dto); err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{Success: true, Message: "Graded successfully"})
}