package repositories

import (
	"school-management-backend/database"
	"school-management-backend/models"
	"gorm.io/gorm/clause"
)

type ExamRepository interface {
	CreateExam(exam *models.Exam) error
	GetAllExams() ([]models.Exam, error)
	CreateSchedule(schedule *models.ExamSchedule) error
	GetSchedulesByExam(examID uint) ([]models.ExamSchedule, error)
	GetScheduleByID(scheduleID uint) (*models.ExamSchedule, error)
	SaveMarks(marks []models.Mark) error
	GetMarksBySchedule(scheduleID uint) ([]models.Mark, error)
	GetStudentResultSheet(examID, studentID uint) ([]models.Mark, error)
}

type examRepository struct{}

func NewExamRepository() ExamRepository {
	return &examRepository{}
}

func (r *examRepository) CreateExam(exam *models.Exam) error {
	return database.DB.Create(exam).Error
}

func (r *examRepository) GetAllExams() ([]models.Exam, error) {
	var exams []models.Exam
	err := database.DB.Preload("AcademicYear").Order("id desc").Find(&exams).Error
	return exams, err
}

func (r *examRepository) CreateSchedule(schedule *models.ExamSchedule) error {
	return database.DB.Create(schedule).Error
}

func (r *examRepository) GetSchedulesByExam(examID uint) ([]models.ExamSchedule, error) {
	var list []models.ExamSchedule
	err := database.DB.Where("exam_id = ?", examID).
		Preload("Class").
		Preload("Subject").
		Find(&list).Error
	return list, err
}

func (r *examRepository) GetScheduleByID(scheduleID uint) (*models.ExamSchedule, error) {
	var schedule models.ExamSchedule
	err := database.DB.Preload("Class").Preload("Subject").First(&schedule, scheduleID).Error
	return &schedule, err
}

func (r *examRepository) SaveMarks(marks []models.Mark) error {
	return database.DB.Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "exam_schedule_id"}, {Name: "student_id"}},
		DoUpdates: clause.AssignmentColumns([]string{"obtained_marks", "grade", "grade_point", "remarks", "entered_by", "updated_at"}),
	}).Create(&marks).Error
}

func (r *examRepository) GetMarksBySchedule(scheduleID uint) ([]models.Mark, error) {
	var marks []models.Mark
	err := database.DB.Where("exam_schedule_id = ?", scheduleID).
		Preload("Student.User").
		Find(&marks).Error
	return marks, err
}

func (r *examRepository) GetStudentResultSheet(examID, studentID uint) ([]models.Mark, error) {
	var marks []models.Mark
	err := database.DB.Joins("JOIN exam_schedules ON exam_schedules.id = marks.exam_schedule_id").
		Where("exam_schedules.exam_id = ? AND marks.student_id = ?", examID, studentID).
		Preload("ExamSchedule.Subject").
		Find(&marks).Error
	return marks, err
}