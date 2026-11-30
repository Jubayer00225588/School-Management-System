package controllers

import (
	"net/http"
	"school-management-backend/models"
	"school-management-backend/services"
	"strconv"

	"github.com/gin-gonic/gin"
)

type ExamController struct {
	service services.ExamService
}

func NewExamController(service services.ExamService) *ExamController {
	return &ExamController{service: service}
}

func (ctrl *ExamController) CreateExam(c *gin.Context) {
	var dto models.CreateExamDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	exam, err := ctrl.service.CreateExam(&dto)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusCreated, models.APIResponse{Success: true, Message: "Exam created", Data: exam})
}

func (ctrl *ExamController) GetExams(c *gin.Context) {
	exams, err := ctrl.service.GetExams()
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{Success: true, Data: exams})
}

func (ctrl *ExamController) CreateSchedule(c *gin.Context) {
	var dto models.CreateExamScheduleDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	schedule, err := ctrl.service.CreateSchedule(&dto)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusCreated, models.APIResponse{Success: true, Message: "Schedule added", Data: schedule})
}

func (ctrl *ExamController) SubmitMarks(c *gin.Context) {
	var dto models.BulkMarksEntryDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	userID := c.GetUint("userID")
	if err := ctrl.service.SubmitMarks(&dto, userID); err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{Success: true, Message: "Marks recorded successfully"})
}

func (ctrl *ExamController) GetReportCard(c *gin.Context) {
	examID, _ := strconv.Atoi(c.Param("exam_id"))
	studentID, _ := strconv.Atoi(c.Param("student_id"))

	report, err := ctrl.service.GetStudentReportCard(uint(examID), uint(studentID))
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{Success: true, Data: report})
}