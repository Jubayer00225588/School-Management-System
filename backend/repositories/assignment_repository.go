package repositories

import (
	"school-management-backend/database"
	"school-management-backend/models"
)

type AssignmentRepository interface {
	Create(assignment *models.Assignment) error
	GetByClassAndSection(classID, sectionID uint) ([]models.Assignment, error)
	GetByID(id uint) (*models.Assignment, error)
	Submit(sub *models.AssignmentSubmission) error
	GetSubmissionsByAssignment(assignmentID uint) ([]models.AssignmentSubmission, error)
	GetSubmissionByID(id uint) (*models.AssignmentSubmission, error)
	GradeSubmission(sub *models.AssignmentSubmission) error
}

type assignmentRepository struct{}

func NewAssignmentRepository() AssignmentRepository {
	return &assignmentRepository{}
}

func (r *assignmentRepository) Create(a *models.Assignment) error {
	return database.DB.Create(a).Error
}

func (r *assignmentRepository) GetByClassAndSection(classID, sectionID uint) ([]models.Assignment, error) {
	var list []models.Assignment
	err := database.DB.Where("class_id = ? AND section_id = ?", classID, sectionID).
		Preload("Subject").
		Preload("Teacher.User").
		Order("id desc").
		Find(&list).Error
	return list, err
}

func (r *assignmentRepository) GetByID(id uint) (*models.Assignment, error) {
	var a models.Assignment
	err := database.DB.Preload("Subject").Preload("Class").Preload("Section").First(&a, id).Error
	return &a, err
}

func (r *assignmentRepository) Submit(sub *models.AssignmentSubmission) error {
	return database.DB.Save(sub).Error
}

func (r *assignmentRepository) GetSubmissionsByAssignment(assignmentID uint) ([]models.AssignmentSubmission, error) {
	var list []models.AssignmentSubmission
	err := database.DB.Where("assignment_id = ?", assignmentID).
		Preload("Student.User").
		Find(&list).Error
	return list, err
}

func (r *assignmentRepository) GetSubmissionByID(id uint) (*models.AssignmentSubmission, error) {
	var sub models.AssignmentSubmission
	err := database.DB.First(&sub, id).Error
	return &sub, err
}

func (r *assignmentRepository) GradeSubmission(sub *models.AssignmentSubmission) error {
	return database.DB.Save(sub).Error
}