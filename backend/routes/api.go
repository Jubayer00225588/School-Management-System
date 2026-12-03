package routes

import (
	"net/http"
	"school-management-backend/config"
	"school-management-backend/controllers"
	"school-management-backend/database"
	"school-management-backend/middleware"
	"school-management-backend/models"

	"github.com/gin-gonic/gin"
)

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
			protected.GET("/analytics/admin", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), analyticsCtrl.GetAdminDashboardStats)

			// Academic Structure
			academic := protected.Group("/academic")
			{
				academic.GET("/classes", academicCtrl.GetClasses)
				academic.GET("/sections", academicCtrl.GetSections)
				academic.POST("/classes", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), academicCtrl.CreateClass)
				academic.POST("/sections", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), academicCtrl.CreateSection)
			}

			// Teachers Directory
			protected.GET("/teachers", func(c *gin.Context) {
				var teachers []models.Teacher
				if err := database.DB.Preload("User").Order("id asc").Find(&teachers).Error; err != nil {
					c.JSON(http.StatusInternalServerError, gin.H{"status": "error", "message": err.Error()})
					return
				}
				c.JSON(http.StatusOK, gin.H{"status": "success", "data": teachers})
			})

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

			// Fees & Invoicing
			fees := protected.Group("/fees")
			{
				fees.GET("/invoices", feeCtrl.GetAllInvoices)
				fees.POST("/structures", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin, models.RoleAccountant), feeCtrl.CreateStructure)
				fees.POST("/invoices/generate", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin, models.RoleAccountant), feeCtrl.GenerateInvoices)
				fees.GET("/students/:student_id/invoices", feeCtrl.GetStudentInvoices)
				fees.POST("/payments", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin, models.RoleAccountant), feeCtrl.Pay)
			}

			// Notices & Events
			notices := protected.Group("/notices")
			{
				notices.GET("", noticeCtrl.GetNotices)
				notices.POST("", middleware.RoleMiddleware(models.RoleSuperAdmin, models.RoleAdmin), noticeCtrl.CreateNotice)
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