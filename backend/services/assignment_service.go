package services

import (
	"school-management-backend/models"
	"school-management-backend/repositories"
	"time"
)

type AssignmentService interface {
	CreateAssignment(dto *models.CreateAssignmentDTO) (*models.Assignment, error)
	GetAssignments(classID, sectionID uint) ([]models.Assignment, error)
	SubmitAssignment(studentID uint, dto *models.SubmitAssignmentDTO) (*models.AssignmentSubmission, error)
	GetSubmissions(assignmentID uint) ([]models.AssignmentSubmission, error)
	GradeSubmission(submissionID uint, dto *models.GradeSubmissionDTO) error
}

type assignmentService struct {
	repo repositories.AssignmentRepository
}

func NewAssignmentService(repo repositories.AssignmentRepository) AssignmentService {
	return &assignmentService{repo: repo}
}

func (s *assignmentService) CreateAssignment(dto *models.CreateAssignmentDTO) (*models.Assignment, error) {
	a := &models.Assignment{
		Title:       dto.Title,
		Description: dto.Description,
		ClassID:     dto.ClassID,
		SectionID:   dto.SectionID,
		SubjectID:   dto.SubjectID,
		TeacherID:   dto.TeacherID,
		DueDate:     dto.DueDate,
		MaxMarks:    dto.MaxMarks,
	}
	err := s.repo.Create(a)
	return a, err
}

func (s *assignmentService) GetAssignments(classID, sectionID uint) ([]models.Assignment, error) {
	return s.repo.GetByClassAndSection(classID, sectionID)
}

func (s *assignmentService) SubmitAssignment(studentID uint, dto *models.SubmitAssignmentDTO) (*models.AssignmentSubmission, error) {
	sub := &models.AssignmentSubmission{
		AssignmentID:   dto.AssignmentID,
		StudentID:      studentID,
		SubmissionText: dto.SubmissionText,
		FileUrl:        dto.FileUrl,
		SubmittedAt:    time.Now(),
		Status:         models.SubmissionSubmitted,
	}
	err := s.repo.Submit(sub)
	return sub, err
}

func (s *assignmentService) GetSubmissions(assignmentID uint) ([]models.AssignmentSubmission, error) {
	return s.repo.GetSubmissionsByAssignment(assignmentID)
}

func (s *assignmentService) GradeSubmission(submissionID uint, dto *models.GradeSubmissionDTO) error {
	sub, err := s.repo.GetSubmissionByID(submissionID)
	if err != nil {
		return err
	}
	sub.MarksObtained = &dto.MarksObtained
	sub.Feedback = dto.Feedback
	sub.Status = models.SubmissionEvaluated
	return s.repo.GradeSubmission(sub)
}