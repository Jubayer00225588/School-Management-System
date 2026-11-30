package services

import (
	"school-management-backend/models"
	"school-management-backend/repositories"
)

type AttendanceService interface {
	RecordBulkAttendance(dto *models.MarkBulkAttendanceDTO, recordedBy uint) error
	GetClassAttendance(classID, sectionID uint, date string) ([]models.Attendance, error)
	GetStudentAttendancePercentage(studentID uint) (float64, error)
}

type attendanceService struct {
	repo repositories.AttendanceRepository
}

func NewAttendanceService(repo repositories.AttendanceRepository) AttendanceService {
	return &attendanceService{repo: repo}
}

func (s *attendanceService) RecordBulkAttendance(dto *models.MarkBulkAttendanceDTO, recordedBy uint) error {
	var records []models.Attendance
	for _, entry := range dto.Entries {
		records = append(records, models.Attendance{
			StudentID:  entry.StudentID,
			ClassID:    dto.ClassID,
			SectionID:  dto.SectionID,
			Date:       dto.Date,
			Status:     entry.Status,
			Remarks:    entry.Remarks,
			RecordedBy: recordedBy,
		})
	}
	return s.repo.SaveBulkAttendance(records)
}

func (s *attendanceService) GetClassAttendance(classID, sectionID uint, date string) ([]models.Attendance, error) {
	return s.repo.GetAttendanceByClassAndDate(classID, sectionID, date)
}

func (s *attendanceService) GetStudentAttendancePercentage(studentID uint) (float64, error) {
	total, present, err := s.repo.GetStudentAttendanceStats(studentID)
	if err != nil || total == 0 {
		return 0.0, err
	}
	return (float64(present) / float64(total)) * 100.0, nil
}