package controllers

import (
	"net/http"
	"strconv"

	"school-management-backend/database"
	"school-management-backend/models"
	"school-management-backend/services"

	"github.com/gin-gonic/gin"
)

type StudentController struct {
	studentService services.StudentService
}

func NewStudentController(studentService services.StudentService) *StudentController {
	return &StudentController{studentService: studentService}
}

// 1. Create Student
func (ctrl *StudentController) Create(c *gin.Context) {
	var dto models.CreateStudentDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": err.Error()})
		return
	}

	student, err := ctrl.studentService.RegisterStudent(&dto)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"success": true, "data": student})
}

// 2. Get All Students
func (ctrl *StudentController) GetAll(c *gin.Context) {
	classID, _ := strconv.Atoi(c.Query("class_id"))
	sectionID, _ := strconv.Atoi(c.Query("section_id"))

	students, err := ctrl.studentService.GetAllStudents(uint(classID), uint(sectionID))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "data": students})
}

// 3. Update Student
func (ctrl *StudentController) Update(c *gin.Context) {
	id := c.Param("id")
	var student models.Student
	if err := database.DB.First(&student, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Student not found"})
		return
	}

	var updateData struct {
		Name          string `json:"name"`
		RollNo        string `json:"roll_no"`
		ClassID       uint   `json:"class_id"`
		SectionID     uint   `json:"section_id"`
		GuardianName  string `json:"guardian_name"`
		GuardianPhone string `json:"guardian_phone"`
		Address       string `json:"address"`
	}

	if err := c.ShouldBindJSON(&updateData); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": err.Error()})
		return
	}

	if updateData.RollNo != "" {
		student.RollNo = updateData.RollNo
	}
	if updateData.ClassID != 0 {
		student.ClassID = updateData.ClassID
	}
	if updateData.SectionID != 0 {
		student.SectionID = updateData.SectionID
	}
	if updateData.GuardianName != "" {
		student.GuardianName = updateData.GuardianName
	}
	if updateData.GuardianPhone != "" {
		student.GuardianPhone = updateData.GuardianPhone
	}
	if updateData.Address != "" {
		student.Address = updateData.Address
	}
	database.DB.Save(&student)

	if updateData.Name != "" {
		database.DB.Model(&models.User{}).Where("id = ?", student.UserID).Update("name", updateData.Name)
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Student updated successfully"})
}

// Delete Student (Cascade delete all child records + student + linked user account)
func (ctrl *StudentController) Delete(c *gin.Context) {
	id := c.Param("id")
	var student models.Student

	// ১. স্টুডেন্ট খুঁজে বের করা (Unscoped যাতে soft delete রেকর্ড থাকলেও পাওয়া যায়)
	if err := database.DB.Unscoped().First(&student, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Student not found"})
		return
	}

	userID := student.UserID

	// ২. ট্রানজেকশন শুরু করা যাতে কোনো ফরেন কি এরর না আসে
	tx := database.DB.Begin()

	// ৩. এই স্টুডেন্টের সাথে জড়িত সব চাইল্ড ডাটা আগে ক্লিন করা
	// Attendance, Marks, Invoices, Submissions, Book issues
	tx.Exec("DELETE FROM attendances WHERE student_id = ?", student.ID)
	tx.Exec("DELETE FROM marks WHERE student_id = ?", student.ID)
	tx.Exec("DELETE FROM fee_invoices WHERE student_id = ?", student.ID)
	tx.Exec("DELETE FROM assignment_submissions WHERE student_id = ?", student.ID)
	tx.Exec("DELETE FROM book_issues WHERE student_id = ?", student.ID)

	// ৪. স্টুডেন্ট টেবিল থেকে পার্মানেন্ট ডিলিট করা
	if err := tx.Unscoped().Delete(&student).Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to delete student: " + err.Error()})
		return
	}

	// ৫. স্টুডেন্টের তৈরি হওয়া লগইন ইউজার অ্যাকাউন্ট পার্মানেন্ট ডিলিট করা
	if userID != 0 {
		if err := tx.Unscoped().Delete(&models.User{}, userID).Error; err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to delete linked user: " + err.Error()})
			return
		}
	}

	// ট্রানজেকশন কমিট
	if err := tx.Commit().Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Transaction commit failed: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Student and all related records deleted successfully"})
}