package database

import (
	"log"
	"school-management-backend/config"
	"school-management-backend/models"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

var DB *gorm.DB

func ConnectDB(cfg *config.Config) {
	var err error
	DB, err = gorm.Open(postgres.Open(cfg.DatabaseURL), &gorm.Config{})
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	log.Println("Database connection established")

	// Auto-migrate tables
err = DB.AutoMigrate(
	&models.User{},
	&models.AcademicYear{},
	&models.Class{},
	&models.Section{},
	&models.Teacher{},
	&models.Subject{},
	&models.Student{},
	&models.Attendance{},
	&models.Exam{},
	&models.ExamSchedule{},
	&models.Mark{},
	&models.Assignment{},
	&models.AssignmentSubmission{},
	&models.FeeType{},
	&models.FeeStructure{},
	&models.FeeInvoice{},
	&models.FeePayment{},
	&models.Notice{},
	&models.SchoolEvent{},
	&models.BookCategory{},
	&models.Book{},
	&models.BookIssue{},
)

if err != nil {
	log.Fatalf("AutoMigration failed: %v", err)
}
}