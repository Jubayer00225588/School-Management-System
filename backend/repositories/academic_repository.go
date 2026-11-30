package repositories

import (
	"school-management-backend/database"
	"school-management-backend/models"

	"gorm.io/gorm"
)

type AcademicRepository interface {
	CreateClass(class *models.Class) error
	GetClasses() ([]models.Class, error)
	CreateSection(section *models.Section) error
	GetSections(classID string) ([]models.Section, error)
}

type academicRepository struct {
	db *gorm.DB
}

func NewAcademicRepository() AcademicRepository {
	return &academicRepository{db: database.DB}
}

func (r *academicRepository) CreateClass(class *models.Class) error {
	return r.db.Create(class).Error
}

func (r *academicRepository) GetClasses() ([]models.Class, error) {
	var classes []models.Class
	err := r.db.Order("numeric asc").Find(&classes).Error
	return classes, err
}

func (r *academicRepository) CreateSection(section *models.Section) error {
	return r.db.Create(section).Error
}

func (r *academicRepository) GetSections(classID string) ([]models.Section, error) {
	var sections []models.Section
	query := r.db
	if classID != "" {
		query = query.Where("class_id = ?", classID)
	}
	err := query.Find(&sections).Error
	return sections, err
}
