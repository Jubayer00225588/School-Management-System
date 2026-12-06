package controllers

import (
	"net/http"
	"school-management-backend/database"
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
	var req struct {
		Title       string  `json:"title" binding:"required"`
		Description string  `json:"description"`
		ClassID     uint    `json:"class_id" binding:"required"`
		SectionID   uint    `json:"section_id" binding:"required"`
		SubjectID   uint    `json:"subject_id"`
		TeacherID   uint    `json:"teacher_id"`
		DueDate     string  `json:"due_date" binding:"required"`
		MaxMarks    float64 `json:"max_marks"`
		TotalMarks  float64 `json:"total_marks"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}

	marks := req.MaxMarks
	if marks <= 0 {
		marks = req.TotalMarks
	}
	if marks <= 0 {
		marks = 20
	}

	teacherID := req.TeacherID
	if teacherID == 0 {
		userID := c.GetUint("userID")
		database.DB.Table("teachers").Select("id").Where("user_id = ?", userID).Scan(&teacherID)
		if teacherID == 0 {
			database.DB.Table("teachers").Select("id").Order("id asc").Limit(1).Scan(&teacherID)
		}
	}

	subjectID := req.SubjectID
	if subjectID == 0 {
		database.DB.Table("subjects").Select("id").Where("class_id = ?", req.ClassID).Order("id asc").Limit(1).Scan(&subjectID)
		if subjectID == 0 {
			subjectID = 1
		}
	}

	dto := models.CreateAssignmentDTO{
		Title:       req.Title,
		Description: req.Description,
		ClassID:     req.ClassID,
		SectionID:   req.SectionID,
		SubjectID:   subjectID,
		TeacherID:   teacherID,
		DueDate:     req.DueDate,
		MaxMarks:    marks,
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
	studentID := c.GetUint("userID")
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