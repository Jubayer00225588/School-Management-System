package repositories

import (
	"school-management-backend/database"
	"school-management-backend/models"
	"gorm.io/gorm/clause"
)

type AttendanceRepository interface {
	SaveBulkAttendance(records []models.Attendance) error
	GetAttendanceByClassAndDate(classID, sectionID uint, date string) ([]models.Attendance, error)
	GetStudentAttendanceStats(studentID uint) (int64, int64, error) // Total days, Present days
}

type attendanceRepository struct{}

func NewAttendanceRepository() AttendanceRepository {
	return &attendanceRepository{}
}

func (r *attendanceRepository) SaveBulkAttendance(records []models.Attendance) error {
	// Upsert on conflict (student_id + date)
	return database.DB.Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "student_id"}, {Name: "date"}},
		DoUpdates: clause.AssignmentColumns([]string{"status", "remarks", "recorded_by", "updated_at"}),
	}).Create(&records).Error
}

func (r *attendanceRepository) GetAttendanceByClassAndDate(classID, sectionID uint, date string) ([]models.Attendance, error) {
	var records []models.Attendance
	err := database.DB.Where("class_id = ? AND section_id = ? AND date = ?", classID, sectionID, date).
		Preload("Student.User").
		Find(&records).Error
	return records, err
}

func (r *attendanceRepository) GetStudentAttendanceStats(studentID uint) (int64, int64, error) {
	var totalDays, presentDays int64
	err := database.DB.Model(&models.Attendance{}).Where("student_id = ?", studentID).Count(&totalDays).Error
	if err != nil {
		return 0, 0, err
	}
	err = database.DB.Model(&models.Attendance{}).
		Where("student_id = ? AND status = ?", studentID, models.StatusPresent).
		Count(&presentDays).Error
	return totalDays, presentDays, err
}