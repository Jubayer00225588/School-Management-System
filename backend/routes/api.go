package routes

import (
	"fmt"
	"net/http"
	"school-management-backend/config"
	"school-management-backend/controllers"
	"school-management-backend/database"
	"school-management-backend/middleware"
	"school-management-backend/models"
	"time"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

type TeacherRecord struct {
	ID             uint        `gorm:"primaryKey" json:"id"`
	UserID         uint        `json:"user_id"`
	User           models.User `gorm:"foreignKey:UserID" json:"user"`
	EmployeeID     string      `json:"employee_id"`
	Designation    string      `json:"designation"`
	Qualification  string      `json:"qualification"`
	Specialization string      `json:"specialization"`
	Experience     string      `json:"experience"`
	Phone          string      `json:"phone"`
	JoiningDate    string      `json:"joining_date"`
	BloodGroup     string      `json:"blood_group"`
	Address        string      `json:"address"`
	Bio            string      `json:"bio"`
	Publications   string      `json:"publications"`
	PhotoURL       string      `json:"photo_url"`
	Status         string      `json:"status"`
	CreatedAt      time.Time   `json:"created_at"`
	UpdatedAt      time.Time   `json:"updated_at"`
}

func (TeacherRecord) TableName() string {
	return "teachers"
}

type NoticeRecord struct {
	ID             uint      `gorm:"primaryKey" json:"id"`
	Title          string    `json:"title"`
	Content        string    `json:"content"`
	Category       string    `json:"category"`
	TargetAudience string    `json:"target_audience"`
	PublishedDate  string    `json:"published_date"`
	IsPinned       bool      `json:"is_pinned"`
	CreatedBy      uint      `json:"created_by"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

func (NoticeRecord) TableName() string {
	return "notices"
}

func SetupRoutes(
	r *gin.Engine,
	authCtrl *controllers.AuthController,
	academicCtrl *controllers.AcademicController,
	studentCtrl *controllers.StudentController,
	attendanceCtrl *controllers.AttendanceController,
	examCtrl *controllers.ExamController,
	assignmentCtrl *controllers.AssignmentController,
	feeCtrl *controllers.FeeController,
	noticeCtrl *controllers.NoticeController,
	libraryCtrl *controllers.LibraryController,
	analyticsCtrl *controllers.AnalyticsController,
	cfg *config.Config,
) {
	api := r.Group("/api")
	{
		// 1. Auth Routes
		auth := api.Group("/auth")
		{
			auth.POST("/register", authCtrl.Register)
			auth.POST("/login", authCtrl.Login)
		}

		// 2. Protected Routes (JWT Protected)
		protected := api.Group("")
		protected.Use(middleware.AuthMiddleware(cfg))
		{
			// Analytics (Admin / Super Admin)
			protected.GET("/analytics/admin", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), func(c *gin.Context) {
				var activeTeachers int64
				database.DB.Model(&TeacherRecord{}).Where("status = ? OR status IS NULL OR status = ''", "ACTIVE").Count(&activeTeachers)

				var totalStudents int64
				database.DB.Table("students").Where("deleted_at IS NULL").Count(&totalStudents)

				var presentToday int64
				today := time.Now().Format("2006-01-02")
				database.DB.Table("attendances").Where("date = ? AND status = ?", today, "PRESENT").Count(&presentToday)

				var totalInvoiced, totalPaid float64
				database.DB.Table("fee_invoices").Where("deleted_at IS NULL").Select("COALESCE(SUM(total_amount), 0)").Scan(&totalInvoiced)
				database.DB.Table("fee_invoices").Where("deleted_at IS NULL").Select("COALESCE(SUM(paid_amount), 0)").Scan(&totalPaid)

				c.JSON(http.StatusOK, gin.H{
					"status": "success",
					"data": gin.H{
						"total_students": totalStudents,
						"total_teachers": activeTeachers,
						"today_attendance": gin.H{
							"present": presentToday,
						},
						"financials": gin.H{
							"total_invoiced":  totalInvoiced,
							"total_collected": totalPaid,
							"total_due":       totalInvoiced - totalPaid,
						},
					},
				})
			})

			// Academic Structure
			academic := protected.Group("/academic")
			{
				academic.GET("/classes", academicCtrl.GetClasses)
				academic.GET("/sections", academicCtrl.GetSections)
				academic.POST("/classes", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), academicCtrl.CreateClass)
				academic.POST("/sections", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), academicCtrl.CreateSection)
			}

			// Teachers Directory
			teachers := protected.Group("/teachers")
			{
				teachers.GET("", func(c *gin.Context) {
					var list []TeacherRecord
					if err := database.DB.Preload("User").Order("id asc").Find(&list).Error; err != nil {
						c.JSON(http.StatusInternalServerError, gin.H{"status": "error", "message": err.Error()})
						return
					}
					c.JSON(http.StatusOK, gin.H{"status": "success", "data": list})
				})

				teachers.POST("", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), func(c *gin.Context) {
					var req struct {
						Name           string `json:"name" binding:"required"`
						Email          string `json:"email" binding:"required"`
						Phone          string `json:"phone"`
						EmployeeID     string `json:"employee_id"`
						Designation    string `json:"designation" binding:"required"`
						Qualification  string `json:"qualification"`
						Specialization string `json:"specialization"`
						Experience     string `json:"experience"`
						JoiningDate    string `json:"joining_date"`
						BloodGroup     string `json:"blood_group"`
						Address        string `json:"address"`
						Bio            string `json:"bio"`
						Publications   string `json:"publications"`
						PhotoURL       string `json:"photo_url"`
					}

					if err := c.ShouldBindJSON(&req); err != nil {
						c.JSON(http.StatusBadRequest, gin.H{"status": "error", "message": err.Error()})
						return
					}

					hashed, _ := bcrypt.GenerateFromPassword([]byte("secret"), bcrypt.DefaultCost)
					newUser := models.User{
						Name:     req.Name,
						Email:    req.Email,
						Password: string(hashed),
						Role:     models.RoleTeacher,
						Status:   "ACTIVE",
					}

					if err := database.DB.Create(&newUser).Error; err != nil {
						c.JSON(http.StatusBadRequest, gin.H{"status": "error", "message": "Email already exists or invalid user data"})
						return
					}

					empID := req.EmployeeID
					if empID == "" {
						var count int64
						database.DB.Model(&TeacherRecord{}).Count(&count)
						empID = fmt.Sprintf("TCH-%d", 1001+count)
					}

					newTeacher := TeacherRecord{
						UserID:         newUser.ID,
						EmployeeID:     empID,
						Designation:    req.Designation,
						Qualification:  req.Qualification,
						Specialization: req.Specialization,
						Experience:     req.Experience,
						Phone:          req.Phone,
						JoiningDate:    req.JoiningDate,
						BloodGroup:     req.BloodGroup,
						Address:        req.Address,
						Bio:            req.Bio,
						Publications:   req.Publications,
						PhotoURL:       req.PhotoURL,
						Status:         "ACTIVE",
					}

					if err := database.DB.Create(&newTeacher).Error; err != nil {
						c.JSON(http.StatusInternalServerError, gin.H{"status": "error", "message": err.Error()})
						return
					}

					database.DB.Preload("User").First(&newTeacher, newTeacher.ID)
					c.JSON(http.StatusCreated, gin.H{"status": "success", "data": newTeacher})
				})

				teachers.PUT("/:id", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), func(c *gin.Context) {
					id := c.Param("id")
					var teacher TeacherRecord
					if err := database.DB.First(&teacher, id).Error; err != nil {
						c.JSON(http.StatusNotFound, gin.H{"status": "error", "message": "Teacher not found"})
						return
					}

					var req struct {
						Name           string `json:"name" binding:"required"`
						Email          string `json:"email" binding:"required"`
						Phone          string `json:"phone"`
						Designation    string `json:"designation" binding:"required"`
						Qualification  string `json:"qualification"`
						Specialization string `json:"specialization"`
						Experience     string `json:"experience"`
						JoiningDate    string `json:"joining_date"`
						BloodGroup     string `json:"blood_group"`
						Address        string `json:"address"`
						Bio            string `json:"bio"`
						Publications   string `json:"publications"`
						PhotoURL       string `json:"photo_url"`
					}

					if err := c.ShouldBindJSON(&req); err != nil {
						c.JSON(http.StatusBadRequest, gin.H{"status": "error", "message": err.Error()})
						return
					}

					if err := database.DB.Model(&models.User{}).Where("id = ?", teacher.UserID).Updates(map[string]interface{}{
						"name":  req.Name,
						"email": req.Email,
					}).Error; err != nil {
						c.JSON(http.StatusBadRequest, gin.H{"status": "error", "message": "Failed to update user email/name"})
						return
					}

					teacher.Designation = req.Designation
					teacher.Qualification = req.Qualification
					teacher.Specialization = req.Specialization
					teacher.Experience = req.Experience
					teacher.Phone = req.Phone
					teacher.JoiningDate = req.JoiningDate
					teacher.BloodGroup = req.BloodGroup
					teacher.Address = req.Address
					teacher.Bio = req.Bio
					teacher.Publications = req.Publications
					if req.PhotoURL != "" {
						teacher.PhotoURL = req.PhotoURL
					}

					if err := database.DB.Save(&teacher).Error; err != nil {
						c.JSON(http.StatusInternalServerError, gin.H{"status": "error", "message": err.Error()})
						return
					}

					database.DB.Preload("User").First(&teacher, teacher.ID)
					c.JSON(http.StatusOK, gin.H{"status": "success", "data": teacher})
				})

				teachers.PUT("/:id/status", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), func(c *gin.Context) {
					id := c.Param("id")
					var req struct {
						Status string `json:"status" binding:"required"`
					}
					if err := c.ShouldBindJSON(&req); err != nil {
						c.JSON(http.StatusBadRequest, gin.H{"status": "error", "message": err.Error()})
						return
					}

					var teacher TeacherRecord
					if err := database.DB.First(&teacher, id).Error; err != nil {
						c.JSON(http.StatusNotFound, gin.H{"status": "error", "message": "Teacher not found"})
						return
					}

					teacher.Status = req.Status
					database.DB.Save(&teacher)

					userStatus := "ACTIVE"
					if req.Status != "ACTIVE" {
						userStatus = "INACTIVE"
					}
					database.DB.Model(&models.User{}).Where("id = ?", teacher.UserID).Update("status", userStatus)

					c.JSON(http.StatusOK, gin.H{"status": "success", "data": teacher})
				})
			}

			// Students
			students := protected.Group("/students")
			{
				students.GET("", studentCtrl.GetAll)
				students.POST("", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), studentCtrl.Create)
				students.PUT("/:id", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), studentCtrl.Update)
				students.DELETE("/:id", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), studentCtrl.Delete)
			}

			// Attendance
			attendance := protected.Group("/attendance")
			{
				attendance.POST("", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin, models.RoleTeacher), attendanceCtrl.MarkAttendance)
				attendance.GET("", attendanceCtrl.GetAttendance)
			}

			// Examination & Results
			exams := protected.Group("/exams")
			{
				exams.GET("", examCtrl.GetExams)
				exams.POST("", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), examCtrl.CreateExam)
				exams.POST("/schedule", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), examCtrl.CreateSchedule)
				exams.POST("/marks", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin, models.RoleTeacher), examCtrl.SubmitMarks)
				exams.GET("/:exam_id/students/:student_id/report", examCtrl.GetReportCard)
			}

			// Assignments
			assignments := protected.Group("/assignments")
			{
				assignments.GET("", assignmentCtrl.GetList)
				assignments.POST("", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin, models.RoleTeacher), assignmentCtrl.Create)
				assignments.POST("/submit", middleware.RoleMiddleware(models.RoleStudent), assignmentCtrl.Submit)
				assignments.PUT("/submissions/:submission_id/grade", middleware.RoleMiddleware(models.RoleTeacher, models.RoleAdmin), assignmentCtrl.Grade)
			}

			// Fees & Invoicing (January–December Month & Fee Type Support)
			fees := protected.Group("/fees")
			{
				fees.GET("/structures", func(c *gin.Context) {
					var structures []models.FeeStructure
					database.DB.Order("id asc").Find(&structures)
					c.JSON(http.StatusOK, gin.H{"status": "success", "data": structures})
				})

				fees.GET("/invoices", func(c *gin.Context) {
					search := c.Query("search")
					status := c.Query("status")
					classID := c.Query("class_id")
					month := c.Query("month")
					feeType := c.Query("fee_type")

					type InvoiceRow struct {
						ID             uint           `json:"id"`
						InvoiceNo      string         `gorm:"column:invoice_no" json:"invoice_number"`
						StudentID      uint           `json:"student_id"`
						Student        models.Student `gorm:"foreignKey:StudentID" json:"student"`
						FeeStructureID uint           `json:"fee_structure_id"`
						Title          string         `json:"title"`
						BillingMonth   string         `json:"billing_month"`
						FeeType        string         `json:"fee_type"`
						TotalAmount    float64        `json:"total_amount"`
						PaidAmount     float64        `json:"paid_amount"`
						DueAmount      float64        `json:"due_amount"`
						DueDate        string         `json:"due_date"`
						Status         string         `json:"status"`
					}

					var list []InvoiceRow
					query := database.DB.Table("fee_invoices").
						Preload("Student.User").
						Preload("Student.Class").
						Preload("Student.Section").
						Joins("INNER JOIN students ON students.id = fee_invoices.student_id").
						Joins("INNER JOIN users ON users.id = students.user_id").
						Where("fee_invoices.deleted_at IS NULL")

					if status != "" {
						query = query.Where("fee_invoices.status = ?", status)
					}
					if classID != "" {
						query = query.Where("students.class_id = ?", classID)
					}
					if month != "" {
						query = query.Where("fee_invoices.billing_month = ?", month)
					}
					if feeType != "" {
						query = query.Where("fee_invoices.fee_type = ?", feeType)
					}
					if search != "" {
						pattern := "%" + search + "%"
						query = query.Where(
							"(users.name ILIKE ? OR students.admission_no ILIKE ? OR students.roll_no ILIKE ? OR fee_invoices.invoice_no ILIKE ?)",
							pattern, pattern, pattern, pattern,
						)
					}

					if err := query.Order("fee_invoices.id ASC").Find(&list).Error; err != nil {
						c.JSON(http.StatusInternalServerError, gin.H{"status": "error", "message": err.Error()})
						return
					}
					c.JSON(http.StatusOK, gin.H{"status": "success", "data": list})
				})

				fees.POST("/structures", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin, models.RoleAccountant), feeCtrl.CreateStructure)

				fees.POST("/invoices/generate", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin, models.RoleAccountant), func(c *gin.Context) {
					var req struct {
						ClassID      uint    `json:"class_id" binding:"required"`
						FeeType      string  `json:"fee_type" binding:"required"`
						BillingMonth string  `json:"billing_month" binding:"required"`
						Amount       float64 `json:"amount"`
						DueDate      string  `json:"due_date" binding:"required"`
					}
					if err := c.ShouldBindJSON(&req); err != nil {
						c.JSON(http.StatusBadRequest, gin.H{"status": "error", "message": err.Error()})
						return
					}

					amount := req.Amount
					if amount <= 0 {
						switch req.FeeType {
						case "Admission Fee":
							amount = 5000
						case "Exam Fee":
							amount = 1000
						case "Library & Lab Fee":
							amount = 800
						default:
							amount = 1500
						}
					}

					var structID uint
					database.DB.Table("fee_structures").
						Select("fee_structures.id").
						Joins("JOIN fee_types ON fee_types.id = fee_structures.fee_type_id").
						Where("fee_types.name = ?", req.FeeType).
						Limit(1).
						Scan(&structID)

					if structID == 0 {
						database.DB.Table("fee_structures").Select("id").Order("id asc").Limit(1).Scan(&structID)
					}

					var studentIDs []uint
					database.DB.Table("students").Where("class_id = ? AND deleted_at IS NULL", req.ClassID).Pluck("id", &studentIDs)

					if len(studentIDs) == 0 {
						c.JSON(http.StatusBadRequest, gin.H{"status": "error", "message": "No active students found in this class!"})
						return
					}

					created := 0
					for _, sid := range studentIDs {
						var exists int64
						database.DB.Table("fee_invoices").
							Where("student_id = ? AND billing_month = ? AND fee_type = ? AND deleted_at IS NULL", sid, req.BillingMonth, req.FeeType).
							Count(&exists)
						if exists > 0 {
							continue
						}

						invNo := fmt.Sprintf("INV-%s-%d-%d", req.BillingMonth[:3], sid, time.Now().UnixNano()%100000)
						invoiceTitle := fmt.Sprintf("%s - %s", req.BillingMonth, req.FeeType)

						err := database.DB.Exec(`
							INSERT INTO fee_invoices (invoice_no, student_id, fee_structure_id, title, billing_month, fee_type, total_amount, paid_amount, due_amount, due_date, status, created_at, updated_at)
							VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'UNPAID', NOW(), NOW())
						`, invNo, sid, structID, invoiceTitle, req.BillingMonth, req.FeeType, amount, amount, req.DueDate).Error

						if err != nil {
							c.JSON(http.StatusInternalServerError, gin.H{
								"status":  "error",
								"message": "DB Insert Error: " + err.Error(),
							})
							return
						}
						created++
					}

					c.JSON(http.StatusOK, gin.H{
						"status":  "success",
						"message": fmt.Sprintf("Generated %d %s invoices for %s!", created, req.FeeType, req.BillingMonth),
					})
				})

				fees.GET("/students/:student_id/invoices", feeCtrl.GetStudentInvoices)
				fees.POST("/payments", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin, models.RoleAccountant), feeCtrl.Pay)
			}

			// Notices & Events (Full CRUD: List, Create, Update, Delete)
			notices := protected.Group("/notices")
			{
				notices.GET("", func(c *gin.Context) {
					var list []NoticeRecord
					if err := database.DB.Where("deleted_at IS NULL").Order("is_pinned DESC, id ASC").Find(&list).Error; err != nil {
						c.JSON(http.StatusInternalServerError, gin.H{"status": "error", "message": err.Error()})
						return
					}
					c.JSON(http.StatusOK, gin.H{"status": "success", "data": list})
				})

				notices.POST("", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), func(c *gin.Context) {
					var req struct {
						Title          string `json:"title" binding:"required"`
						Content        string `json:"content" binding:"required"`
						Category       string `json:"category"`
						TargetAudience string `json:"target_audience"`
						PublishedDate  string `json:"published_date"`
						IsPinned       bool   `json:"is_pinned"`
					}
					if err := c.ShouldBindJSON(&req); err != nil {
						c.JSON(http.StatusBadRequest, gin.H{"status": "error", "message": err.Error()})
						return
					}

					cat := req.Category
					if cat == "" {
						cat = "GENERAL"
					}
					aud := req.TargetAudience
					if aud == "" {
						aud = "ALL"
					}
					pubDate := req.PublishedDate
					if pubDate == "" {
						pubDate = time.Now().Format("2006-01-02")
					}

					notice := NoticeRecord{
						Title:          req.Title,
						Content:        req.Content,
						Category:       cat,
						TargetAudience: aud,
						PublishedDate:  pubDate,
						IsPinned:       req.IsPinned,
						CreatedBy:      c.GetUint("userID"),
					}

					if err := database.DB.Create(&notice).Error; err != nil {
						c.JSON(http.StatusInternalServerError, gin.H{"status": "error", "message": err.Error()})
						return
					}
					c.JSON(http.StatusCreated, gin.H{"status": "success", "data": notice})
				})

				notices.PUT("/:id", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), func(c *gin.Context) {
					id := c.Param("id")
					var notice NoticeRecord
					if err := database.DB.Where("id = ? AND deleted_at IS NULL", id).First(&notice).Error; err != nil {
						c.JSON(http.StatusNotFound, gin.H{"status": "error", "message": "Notice not found"})
						return
					}

					var req struct {
						Title          string `json:"title" binding:"required"`
						Content        string `json:"content" binding:"required"`
						Category       string `json:"category"`
						TargetAudience string `json:"target_audience"`
						PublishedDate  string `json:"published_date"`
						IsPinned       bool   `json:"is_pinned"`
					}
					if err := c.ShouldBindJSON(&req); err != nil {
						c.JSON(http.StatusBadRequest, gin.H{"status": "error", "message": err.Error()})
						return
					}

					notice.Title = req.Title
					notice.Content = req.Content
					if req.Category != "" {
						notice.Category = req.Category
					}
					if req.TargetAudience != "" {
						notice.TargetAudience = req.TargetAudience
					}
					if req.PublishedDate != "" {
						notice.PublishedDate = req.PublishedDate
					}
					notice.IsPinned = req.IsPinned

					if err := database.DB.Save(&notice).Error; err != nil {
						c.JSON(http.StatusInternalServerError, gin.H{"status": "error", "message": err.Error()})
						return
					}
					c.JSON(http.StatusOK, gin.H{"status": "success", "data": notice})
				})

				notices.DELETE("/:id", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), func(c *gin.Context) {
					id := c.Param("id")
					if err := database.DB.Exec("DELETE FROM notices WHERE id = ?", id).Error; err != nil {
						c.JSON(http.StatusInternalServerError, gin.H{"status": "error", "message": err.Error()})
						return
					}
					c.JSON(http.StatusOK, gin.H{"status": "success", "message": "Notice deleted successfully"})
				})
			}

			events := protected.Group("/events")
			{
				events.GET("", noticeCtrl.GetEvents)
				events.POST("", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), noticeCtrl.CreateEvent)
			}

			// Library Management
			library := protected.Group("/library")
			{
				library.GET("/books", libraryCtrl.GetBooks)
				library.POST("/books", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin, models.RoleLibrarian), libraryCtrl.AddBook)
				library.GET("/issues", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin, models.RoleLibrarian), libraryCtrl.GetIssuedBooks)
				library.POST("/issues", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin, models.RoleLibrarian), libraryCtrl.IssueBook)
				library.PUT("/issues/:issue_id/return", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin, models.RoleLibrarian), libraryCtrl.ReturnBook)
			}
		}
	}
}