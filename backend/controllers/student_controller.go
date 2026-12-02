package controllers

import (
	"net/http"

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

// 2. Get All Students (Fixed Search, Filter & Consistent Ordering)
func (ctrl *StudentController) GetAll(c *gin.Context) {
	classID := c.Query("class_id")
	sectionID := c.Query("section_id")
	search := c.Query("search")

	var students []models.Student
	query := database.DB.
		Preload("User").
		Preload("Class").
		Preload("Section").
		Joins("LEFT JOIN users ON users.id = students.user_id")

	if classID != "" {
		query = query.Where("students.class_id = ?", classID)
	}
	if sectionID != "" {
		query = query.Where("students.section_id = ?", sectionID)
	}
	if search != "" {
		searchPattern := "%" + search + "%"
		query = query.Where(
			"users.name ILIKE ? OR students.admission_no ILIKE ? OR students.roll_no ILIKE ? OR students.guardian_phone ILIKE ?",
			searchPattern, searchPattern, searchPattern, searchPattern,
		)
	}

	// আপডেট করার পরেও যেন সিরিয়াল এলোমেলো না হয়, তাই ফিক্সড অর্ডার দেওয়া হলো
	if err := query.Order("students.class_id ASC, students.section_id ASC, students.roll_no ASC, students.id ASC").Find(&students).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "data": students})
}

// 3. Update Student (Fixed Phone Number, Admission No & Name Update)
func (ctrl *StudentController) Update(c *gin.Context) {
	id := c.Param("id")
	var student models.Student
	if err := database.DB.First(&student, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Student not found"})
		return
	}

	var updateData struct {
		Name          string `json:"name"`
		AdmissionNo   string `json:"admission_no"`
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

	// নির্দিষ্ট ফিল্ডগুলো ম্যাপ আকারে আপডেট করা যাতে ফোন নম্বর বা অন্য ফিল্ড বিকৃত না হয়
	updates := map[string]interface{}{
		"guardian_name":  updateData.GuardianName,
		"guardian_phone": updateData.GuardianPhone,
		"address":        updateData.Address,
	}

	if updateData.AdmissionNo != "" {
		updates["admission_no"] = updateData.AdmissionNo
	}
	if updateData.RollNo != "" {
		updates["roll_no"] = updateData.RollNo
	}
	if updateData.ClassID != 0 {
		updates["class_id"] = updateData.ClassID
	}
	if updateData.SectionID != 0 {
		updates["section_id"] = updateData.SectionID
	}

	if err := database.DB.Model(&student).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to update student: " + err.Error()})
		return
	}

	// ইউজারের নাম আপডেট করা
	if updateData.Name != "" && student.UserID != 0 {
		database.DB.Model(&models.User{}).Where("id = ?", student.UserID).Update("name", updateData.Name)
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Student updated successfully"})
}

// 4. Delete Student (Cascade delete all child records + student + linked user account)
func (ctrl *StudentController) Delete(c *gin.Context) {
	id := c.Param("id")
	var student models.Student

	if err := database.DB.Unscoped().First(&student, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Student not found"})
		return
	}

	userID := student.UserID
	tx := database.DB.Begin()

	tx.Exec("DELETE FROM attendances WHERE student_id = ?", student.ID)
	tx.Exec("DELETE FROM marks WHERE student_id = ?", student.ID)
	tx.Exec("DELETE FROM fee_invoices WHERE student_id = ?", student.ID)
	tx.Exec("DELETE FROM assignment_submissions WHERE student_id = ?", student.ID)
	tx.Exec("DELETE FROM book_issues WHERE student_id = ?", student.ID)

	if err := tx.Unscoped().Delete(&student).Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to delete student: " + err.Error()})
		return
	}

	if userID != 0 {
		if err := tx.Unscoped().Delete(&models.User{}, userID).Error; err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to delete linked user: " + err.Error()})
			return
		}
	}

	if err := tx.Commit().Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Transaction commit failed: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "Student and all related records deleted successfully"})
}