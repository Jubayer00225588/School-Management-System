package main

import (
	"school-management-backend/config"
	"school-management-backend/controllers"
	"school-management-backend/database"
	"school-management-backend/middleware"
	"school-management-backend/repositories"
	"school-management-backend/routes"
	"school-management-backend/services"

	"github.com/gin-gonic/gin"
)

func main() {
	cfg := config.LoadConfig()
	database.ConnectDB(cfg)

	r := gin.Default()

	// Middlewares
	r.Use(middleware.CORSMiddleware())
	r.Use(middleware.SecurityHeadersMiddleware())
	r.Use(middleware.GlobalErrorHandler())

	// Repositories
	userRepo := repositories.NewUserRepository()
	academicRepo := repositories.NewAcademicRepository()
	studentRepo := repositories.NewStudentRepository()
	attendanceRepo := repositories.NewAttendanceRepository()
	examRepo := repositories.NewExamRepository()
	assignmentRepo := repositories.NewAssignmentRepository()
	feeRepo := repositories.NewFeeRepository()
	noticeRepo := repositories.NewNoticeRepository()
	libraryRepo := repositories.NewLibraryRepository()

	// Services
	authService := services.NewAuthService(userRepo, cfg)
	studentService := services.NewStudentService(studentRepo, userRepo)
	attendanceService := services.NewAttendanceService(attendanceRepo)
	examService := services.NewExamService(examRepo)
	assignmentService := services.NewAssignmentService(assignmentRepo)
	feeService := services.NewFeeService(feeRepo)
	noticeService := services.NewNoticeService(noticeRepo)
	libraryService := services.NewLibraryService(libraryRepo)

	// Controllers
	authController := controllers.NewAuthController(authService)
	academicController := controllers.NewAcademicController(academicRepo)
	studentController := controllers.NewStudentController(studentService)
	attendanceController := controllers.NewAttendanceController(attendanceService)
	examController := controllers.NewExamController(examService)
	assignmentController := controllers.NewAssignmentController(assignmentService)
	feeController := controllers.NewFeeController(feeService)
	noticeController := controllers.NewNoticeController(noticeService)
	libraryController := controllers.NewLibraryController(libraryService)
	analyticsController := controllers.NewAnalyticsController()

	// Setup Routes
	routes.SetupRoutes(
		r,
		authController,
		academicController,
		studentController,
		attendanceController,
		examController,
		assignmentController,
		feeController,
		noticeController,
		libraryController,
		analyticsController,
		cfg,
	)

	r.Run(":" + cfg.Port)
}