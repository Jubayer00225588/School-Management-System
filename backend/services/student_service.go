package services

import (
	"errors"
	"school-management-backend/database"
	"school-management-backend/models"
	"school-management-backend/repositories"
	"school-management-backend/utils"
)

type StudentService interface {
	RegisterStudent(dto *models.CreateStudentDTO) (*models.Student, error)
	GetAllStudents(classID, sectionID uint) ([]models.Student, error)
	GetStudentByID(id uint) (*models.Student, error)
}

type studentService struct {
	studentRepo repositories.StudentRepository
	userRepo    repositories.UserRepository
}

func NewStudentService(studentRepo repositories.StudentRepository, userRepo repositories.UserRepository) StudentService {
	return &studentService{studentRepo: studentRepo, userRepo: userRepo}
}

func (s *studentService) RegisterStudent(dto *models.CreateStudentDTO) (*models.Student, error) {
	tx := database.DB.Begin()

	hashedPassword, err := utils.HashPassword(dto.Password)
	if err != nil {
		tx.Rollback()
		return nil, err
	}

	userEmail := dto.Email
	if userEmail == "" {
		userEmail = dto.AdmissionNo + "@student.local"
	}

	user := models.User{
		Name:     dto.Name,
		Email:    userEmail,
		Password: hashedPassword,
		Role:     models.RoleStudent,
		Status:   "ACTIVE",
	}

	if err := tx.Create(&user).Error; err != nil {
		tx.Rollback()
		return nil, errors.New("admission number or email already exists")
	}

	student := models.Student{
		UserID:         user.ID,
		AdmissionNo:    dto.AdmissionNo,
		RollNo:         dto.RollNo,
		ClassID:        dto.ClassID,
		SectionID:      dto.SectionID,
		AcademicYearID: dto.AcademicYearID,
		GuardianName:   dto.GuardianName,
		GuardianPhone:  dto.GuardianPhone,
		DateOfBirth:    dto.DateOfBirth,
		Gender:         dto.Gender,
		Address:        dto.Address,
	}

	if err := tx.Create(&student).Error; err != nil {
		tx.Rollback()
		return nil, errors.New("failed to create student record: " + err.Error())
	}

	tx.Commit()
	return s.studentRepo.GetStudentByID(student.ID)
}

func (s *studentService) GetAllStudents(classID, sectionID uint) ([]models.Student, error) {
	return s.studentRepo.GetAllStudents(classID, sectionID)
}

func (s *studentService) GetStudentByID(id uint) (*models.Student, error) {
	return s.studentRepo.GetStudentByID(id)
}