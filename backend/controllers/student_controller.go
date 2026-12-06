package controllers

import (
	"fmt"
	"net/http"
	"strings"
	"time"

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

// 1. Create Student + Auto-generate Prorated Annual Invoices from Admission Month
func (ctrl *StudentController) Create(c *gin.Context) {
	var req struct {
		Name           string `json:"name" binding:"required"`
		Password       string `json:"password" binding:"required"`
		AdmissionNo    string `json:"admission_no" binding:"required"`
		RollNo         string `json:"roll_no" binding:"required"`
		ClassID        uint   `json:"class_id" binding:"required"`
		SectionID      uint   `json:"section_id" binding:"required"`
		AcademicYearID uint   `json:"academic_year_id"`
		GuardianName   string `json:"guardian_name"`
		GuardianPhone  string `json:"guardian_phone"`
		Address        string `json:"address"`
		AdmissionMonth int    `json:"admission_month"` // 1 = January ... 12 = December
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": err.Error()})
		return
	}

	acadYearID := req.AcademicYearID
	if acadYearID == 0 {
		acadYearID = 1
	}

	dto := models.CreateStudentDTO{
		Name:           req.Name,
		Password:       req.Password,
		AdmissionNo:    req.AdmissionNo,
		RollNo:         req.RollNo,
		ClassID:        req.ClassID,
		SectionID:      req.SectionID,
		AcademicYearID: acadYearID,
		GuardianName:   req.GuardianName,
		GuardianPhone:  req.GuardianPhone,
		Address:        req.Address,
	}

	student, err := ctrl.studentService.RegisterStudent(&dto)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": err.Error()})
		return
	}

	// ভর্তির মাস নির্ধারণ (ডিফল্ট: বর্তমান মাস অথবা January)
	admMonth := req.AdmissionMonth
	if admMonth < 1 || admMonth > 12 {
		admMonth = int(time.Now().Month())
	}

	generatedCount := generateInitialInvoicesForStudent(student.ID, admMonth)

	c.JSON(http.StatusCreated, gin.H{
		"success":            true,
		"data":               student,
		"generated_invoices": generatedCount,
		"message":            fmt.Sprintf("Student enrolled & %d fee invoices generated from %s to December!", generatedCount, monthNameByIndex(admMonth)),
	})
}

func monthNameByIndex(m int) string {
	months := []string{
		"", "January", "February", "March", "April", "May", "June",
		"July", "August", "September", "October", "November", "December",
	}
	if m >= 1 && m <= 12 {
		return months[m]
	}
	return "January"
}

func getFeeStructureID(feeTypeName string, fallback uint) uint {
	var structID uint
	database.DB.Table("fee_structures").
		Select("fee_structures.id").
		Joins("JOIN fee_types ON fee_types.id = fee_structures.fee_type_id").
		Where("fee_types.name = ?", feeTypeName).
		Limit(1).
		Scan(&structID)
	if structID == 0 {
		return fallback
	}
	return structID
}

func generateInitialInvoicesForStudent(studentID uint, startMonth int) int {
	structTuition := getFeeStructureID("Monthly Tuition Fee", 1)
	structExam := getFeeStructureID("Exam Fee", 2)
	structAdm := getFeeStructureID("Admission Fee", 3)
	structLab := getFeeStructureID("Library & Lab Fee", 4)

	admMonthName := monthNameByIndex(startMonth)
	admShort := strings.ToUpper(admMonthName[:3])
	dueAdmDate := fmt.Sprintf("2026-%02d-20", startMonth)

	created := 0

	// ১. ভর্তির মাসের এককালীন Admission Fee (৳5,000)
	invAdm := fmt.Sprintf("INV-ADM-%s-%04d", admShort, studentID)
	if err := database.DB.Exec(`
		INSERT INTO fee_invoices (invoice_no, student_id, fee_structure_id, title, billing_month, fee_type, total_amount, paid_amount, due_amount, due_date, status, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, 'Admission Fee', 5000, 0, 5000, ?, 'UNPAID', NOW(), NOW())
	`, invAdm, studentID, structAdm, admMonthName+" - Admission Fee", admMonthName, dueAdmDate).Error; err == nil {
		created++
	}

	// ২. ভর্তির মাসের এককালীন Library & Lab Fee (৳800)
	invLab := fmt.Sprintf("INV-LAB-%s-%04d", admShort, studentID)
	if err := database.DB.Exec(`
		INSERT INTO fee_invoices (invoice_no, student_id, fee_structure_id, title, billing_month, fee_type, total_amount, paid_amount, due_amount, due_date, status, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, 'Library & Lab Fee', 800, 0, 800, ?, 'UNPAID', NOW(), NOW())
	`, invLab, studentID, structLab, admMonthName+" - Library & Lab Fee", admMonthName, dueAdmDate).Error; err == nil {
		created++
	}

	// ৩. ভর্তির মাস থেকে ডিসেম্বর পর্যন্ত প্রতি মাসের Monthly Tuition Fee (৳1,500)
	for m := startMonth; m <= 12; m++ {
		mName := monthNameByIndex(m)
		mShort := strings.ToUpper(mName[:3])
		invNo := fmt.Sprintf("INV-%s-%04d", mShort, studentID)
		dueDate := fmt.Sprintf("2026-%02d-15", m)

		if err := database.DB.Exec(`
			INSERT INTO fee_invoices (invoice_no, student_id, fee_structure_id, title, billing_month, fee_type, total_amount, paid_amount, due_amount, due_date, status, created_at, updated_at)
			VALUES (?, ?, ?, ?, ?, 'Monthly Tuition Fee', 1500, 0, 1500, ?, 'UNPAID', NOW(), NOW())
		`, invNo, studentID, structTuition, mName+" - Monthly Tuition Fee", mName, dueDate).Error; err == nil {
			created++
		}
	}

	// ৪. ভর্তির মাস ও তার পরের পরীক্ষার ফি (Exam Fee - ৳1,000)
	type examTerm struct {
		MonthIdx int
		Title    string
		DueDate  string
	}
	exams := []examTerm{
		{4, "April - Exam Fee (1st Term)", "2026-04-10"},
		{8, "August - Exam Fee (Mid-Term)", "2026-08-10"},
		{12, "December - Exam Fee (Final)", "2026-12-10"},
	}

	for _, ex := range exams {
		if startMonth <= ex.MonthIdx {
			mName := monthNameByIndex(ex.MonthIdx)
			mShort := strings.ToUpper(mName[:3])
			invNo := fmt.Sprintf("INV-EXM-%s-%04d", mShort, studentID)

			if err := database.DB.Exec(`
				INSERT INTO fee_invoices (invoice_no, student_id, fee_structure_id, title, billing_month, fee_type, total_amount, paid_amount, due_amount, due_date, status, created_at, updated_at)
				VALUES (?, ?, ?, ?, ?, 'Exam Fee', 1000, 0, 1000, ?, 'UNPAID', NOW(), NOW())
			`, invNo, studentID, structExam, ex.Title, mName, ex.DueDate).Error; err == nil {
				created++
			}
		}
	}

	return created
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
	tx.Exec("DELETE FROM fee_payments WHERE invoice_id IN (SELECT id FROM fee_invoices WHERE student_id = ?)", student.ID)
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
