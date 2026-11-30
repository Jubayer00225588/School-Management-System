package services

import (
	"errors"
	"school-management-backend/config"
	"school-management-backend/database"
	"school-management-backend/models"
	"school-management-backend/repositories"
	"school-management-backend/utils"
)

type AuthService interface {
	Register(dto *models.RegisterDTO) (*models.User, error)
	Login(dto *models.LoginDTO) (string, *models.User, error)
}

type authService struct {
	userRepo repositories.UserRepository
	cfg      *config.Config
}

func NewAuthService(userRepo repositories.UserRepository, cfg *config.Config) AuthService {
	return &authService{userRepo: userRepo, cfg: cfg}
}

func (s *authService) Register(dto *models.RegisterDTO) (*models.User, error) {
	existingUser, _ := s.userRepo.FindByEmail(dto.Email)
	if existingUser != nil && existingUser.ID != 0 {
		return nil, errors.New("email is already registered")
	}

	hashedPassword, err := utils.HashPassword(dto.Password)
	if err != nil {
		return nil, err
	}

	user := &models.User{
		Name:     dto.Name,
		Email:    dto.Email,
		Password: hashedPassword,
		Role:     dto.Role,
		Status:   "ACTIVE",
	}

	if err := s.userRepo.Create(user); err != nil {
		return nil, err
	}
	return user, nil
}

func (s *authService) Login(dto *models.LoginDTO) (string, *models.User, error) {
	var user models.User

	// ১. প্রথমে ইমেইল দিয়ে চেক করা (Admin/Teacher/Staff)
	err := database.DB.Where("email = ?", dto.Identifier).First(&user).Error

	// ২. ইমেইল না পেলে Admission No দিয়ে Student খোঁজা
	if err != nil {
		var student models.Student
		err = database.DB.Where("admission_no = ?", dto.Identifier).Preload("User").First(&student).Error
		if err == nil {
			user = student.User
		}
	}

	// ৩. ইউজার না থাকলে বা পাসওয়ার্ড ভুল হলে
	if user.ID == 0 || !utils.CheckPasswordHash(dto.Password, user.Password) {
		return "", nil, errors.New("invalid credentials (check email/admission no & password)")
	}

	token, err := utils.GenerateToken(&user, s.cfg.JWTSecret)
	if err != nil {
		return "", nil, err
	}

	return token, &user, nil
}