package services

import (
	"errors"
	"school-management-backend/models"
	"school-management-backend/repositories"
)

type ExamService interface {
	CreateExam(dto *models.CreateExamDTO) (*models.Exam, error)
	GetExams() ([]models.Exam, error)
	CreateSchedule(dto *models.CreateExamScheduleDTO) (*models.ExamSchedule, error)
	GetSchedules(examID uint) ([]models.ExamSchedule, error)
	SubmitMarks(dto *models.BulkMarksEntryDTO, enteredBy uint) error
	GetMarksBySchedule(scheduleID uint) ([]models.Mark, error)
	GetStudentReportCard(examID, studentID uint) (ginH map[string]interface{}, err error)
}

type examService struct {
	examRepo repositories.ExamRepository
}

func NewExamService(examRepo repositories.ExamRepository) ExamService {
	return &examService{examRepo: examRepo}
}

func (s *examService) calculateGrade(obtained, full float64) (string, float64) {
	percentage := (obtained / full) * 100
	switch {
	case percentage >= 80:
		return "A+", 5.0
	case percentage >= 70:
		return "A", 4.0
	case percentage >= 60:
		return "A-", 3.5
	case percentage >= 50:
		return "B", 3.0
	case percentage >= 40:
		return "C", 2.0
	case percentage >= 33:
		return "D", 1.0
	default:
		return "F", 0.0
	}
}

func (s *examService) CreateExam(dto *models.CreateExamDTO) (*models.Exam, error) {
	exam := &models.Exam{
		Title:          dto.Title,
		AcademicYearID: dto.AcademicYearID,
		StartDate:      dto.StartDate,
		EndDate:        dto.EndDate,
	}
	err := s.examRepo.CreateExam(exam)
	return exam, err
}

func (s *examService) GetExams() ([]models.Exam, error) {
	return s.examRepo.GetAllExams()
}

func (s *examService) CreateSchedule(dto *models.CreateExamScheduleDTO) (*models.ExamSchedule, error) {
	schedule := &models.ExamSchedule{
		ExamID:    dto.ExamID,
		ClassID:   dto.ClassID,
		SubjectID: dto.SubjectID,
		ExamDate:  dto.ExamDate,
		FullMarks: dto.FullMarks,
		PassMarks: dto.PassMarks,
	}
	err := s.examRepo.CreateSchedule(schedule)
	return schedule, err
}

func (s *examService) GetSchedules(examID uint) ([]models.ExamSchedule, error) {
	return s.examRepo.GetSchedulesByExam(examID)
}

func (s *examService) SubmitMarks(dto *models.BulkMarksEntryDTO, enteredBy uint) error {
	schedule, err := s.examRepo.GetScheduleByID(dto.ExamScheduleID)
	if err != nil {
		return errors.New("exam schedule not found")
	}

	var marks []models.Mark
	for _, entry := range dto.Entries {
		grade, gpa := s.calculateGrade(entry.ObtainedMarks, schedule.FullMarks)
		marks = append(marks, models.Mark{
			ExamScheduleID: dto.ExamScheduleID,
			StudentID:      entry.StudentID,
			ObtainedMarks:  entry.ObtainedMarks,
			Grade:          grade,
			GradePoint:     gpa,
			Remarks:        entry.Remarks,
			EnteredBy:      enteredBy,
		})
	}
	return s.examRepo.SaveMarks(marks)
}

func (s *examService) GetMarksBySchedule(scheduleID uint) ([]models.Mark, error) {
	return s.examRepo.GetMarksBySchedule(scheduleID)
}

func (s *examService) GetStudentReportCard(examID, studentID uint) (map[string]interface{}, error) {
	marks, err := s.examRepo.GetStudentResultSheet(examID, studentID)
	if err != nil {
		return nil, err
	}

	var totalMarks, fullMarks float64
	var totalGPA float64
	isFailed := false

	for _, m := range marks {
		totalMarks += m.ObtainedMarks
		fullMarks += m.ExamSchedule.FullMarks
		totalGPA += m.GradePoint
		if m.Grade == "F" {
			isFailed = true
		}
	}

	finalGPA := 0.0
	if len(marks) > 0 && !isFailed {
		finalGPA = totalGPA / float64(len(marks))
	}

	return map[string]interface{}{
		"student_id":   studentID,
		"exam_id":      examID,
		"total_marks":  totalMarks,
		"full_marks":   fullMarks,
		"gpa":          finalGPA,
		"status":       map[bool]string{true: "FAILED", false: "PASSED"}[isFailed],
		"subject_wise": marks,
	}, nil
}