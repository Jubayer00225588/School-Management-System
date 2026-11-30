package controllers

import (
	"net/http"
	"school-management-backend/models"
	"school-management-backend/repositories"

	"github.com/gin-gonic/gin"
)

type AcademicController struct {
	academicRepo repositories.AcademicRepository
}

func NewAcademicController(academicRepo repositories.AcademicRepository) *AcademicController {
	return &AcademicController{academicRepo: academicRepo}
}

// 1. Create Class
func (ctrl *AcademicController) CreateClass(c *gin.Context) {
	var cls models.Class
	if err := c.ShouldBindJSON(&cls); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": err.Error()})
		return
	}

	if err := ctrl.academicRepo.CreateClass(&cls); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to create class"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"success": true, "data": cls})
}

// 2. Get All Classes
func (ctrl *AcademicController) GetClasses(c *gin.Context) {
	classes, err := ctrl.academicRepo.GetClasses()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to fetch classes"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "data": classes})
}

// 3. Create Section
func (ctrl *AcademicController) CreateSection(c *gin.Context) {
	var sec models.Section
	if err := c.ShouldBindJSON(&sec); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": err.Error()})
		return
	}

	if err := ctrl.academicRepo.CreateSection(&sec); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to create section"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"success": true, "data": sec})
}

// 4. Get Sections
func (ctrl *AcademicController) GetSections(c *gin.Context) {
	classID := c.Query("class_id")
	sections, err := ctrl.academicRepo.GetSections(classID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to fetch sections"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "data": sections})
}
