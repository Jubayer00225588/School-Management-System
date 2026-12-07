package controllers

import (
	"fmt"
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

	roleVal, _ := c.Get("userRole")
	role := fmt.Sprintf("%v", roleVal)
	userID := c.GetUint("userID")

	var loggedTeacherID uint
	database.DB.Table("teachers").Select("id").Where("user_id = ?", userID).Scan(&loggedTeacherID)

	teacherID := req.TeacherID
	if role == "TEACHER" {
		teacherID = loggedTeacherID
	} else if teacherID == 0 {
		teacherID = loggedTeacherID
		if teacherID == 0 {
			database.DB.Table("teachers").Select("id").Order("id asc").Limit(1).Scan(&teacherID)
		}
	}

	subjectID := req.SubjectID
	if subjectID == 0 {
		if role == "TEACHER" && teacherID > 0 {
			database.DB.Table("class_routines").
				Select("subject_id").
				Where("teacher_id = ? AND class_id = ? AND section_id = ?", teacherID, req.ClassID, req.SectionID).
				Limit(1).Scan(&subjectID)
		}
		if subjectID == 0 {
			database.DB.Table("subjects").Select("id").Where("class_id = ?", req.ClassID).Order("id asc").Limit(1).Scan(&subjectID)
		}
		if subjectID == 0 {
			subjectID = 1
		}
	}

	// STRICT TEACHER COURSE & SECTION VALIDATION
	if role == "TEACHER" {
		var assignedCount int64
		database.DB.Table("class_routines").
			Where("teacher_id = ? AND class_id = ? AND section_id = ? AND subject_id = ?", teacherID, req.ClassID, req.SectionID, subjectID).
			Count(&assignedCount)

		if assignedCount == 0 {
			c.JSON(http.StatusForbidden, models.APIResponse{
				Success: false,
				Message: "Access denied: You can only create assignments for your own assigned course, class, and section.",
			})
			return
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
	roleVal, _ := c.Get("userRole")
	role := fmt.Sprintf("%v", roleVal)
	userID := c.GetUint("userID")
	classID, _ := strconv.Atoi(c.Query("class_id"))
	sectionID, _ := strconv.Atoi(c.Query("section_id"))

	if role == "STUDENT" {
		var stInfo struct {
			ClassID   uint
			SectionID uint
		}
		database.DB.Table("students").
			Select("class_id, section_id").
			Where("user_id = ? AND deleted_at IS NULL", userID).
			Scan(&stInfo)
		classID = int(stInfo.ClassID)
		sectionID = int(stInfo.SectionID)
	}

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
	userID := c.GetUint("userID")
	var studentID uint
	database.DB.Table("students").Select("id").Where("user_id = ? AND deleted_at IS NULL", userID).Scan(&studentID)
	if studentID == 0 {
		studentID = userID
	}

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
