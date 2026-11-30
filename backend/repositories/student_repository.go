package repositories

import (
	"school-management-backend/database"
	"school-management-backend/models"
)

type StudentRepository interface {
	CreateStudent(student *models.Student) error
	GetStudents(classID, sectionID uint) ([]models.Student, error)
	GetAllStudents(classID, sectionID uint) ([]models.Student, error) // <--- এই লাইনটি অবশ্যই থাকতে হবে
	GetStudentByID(id uint) (*models.Student, error)
	UpdateStudent(student *models.Student) error
	DeleteStudent(id uint) error
}

type studentRepository struct{}

func NewStudentRepository() StudentRepository {
	return &studentRepository{}
}

func (r *studentRepository) CreateStudent(student *models.Student) error {
	return database.DB.Create(student).Error
}

func (r *studentRepository) GetStudents(classID, sectionID uint) ([]models.Student, error) {
	var students []models.Student
	query := database.DB.Preload("User").Preload("Class").Preload("Section")

	if classID != 0 {
		query = query.Where("class_id = ?", classID)
	}
	if sectionID != 0 {
		query = query.Where("section_id = ?", sectionID)
	}

	err := query.Find(&students).Error
	return students, err
}

func (r *studentRepository) GetAllStudents(classID, sectionID uint) ([]models.Student, error) {
	return r.GetStudents(classID, sectionID)
}

func (r *studentRepository) GetStudentByID(id uint) (*models.Student, error) {
	var student models.Student
	err := database.DB.Preload("User").Preload("Class").Preload("Section").First(&student, id).Error
	return &student, err
}

func (r *studentRepository) UpdateStudent(student *models.Student) error {
	return database.DB.Save(student).Error
}

func (r *studentRepository) DeleteStudent(id uint) error {
	return database.DB.Delete(&models.Student{}, id).Error
}
