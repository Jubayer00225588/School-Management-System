package services_test

import (
	"school-management-backend/config"
	"school-management-backend/models"
	"school-management-backend/services"
	"testing"
)

// Mock User Repository
type mockUserRepository struct {
	users map[string]*models.User
}

func (m *mockUserRepository) Create(user *models.User) error {
	user.ID = uint(len(m.users) + 1)
	m.users[user.Email] = user
	return nil
}

func (m *mockUserRepository) FindByEmail(email string) (*models.User, error) {
	if u, ok := m.users[email]; ok {
		return u, nil
	}
	return nil, nil
}

func (m *mockUserRepository) FindByID(id uint) (*models.User, error) {
	for _, u := range m.users {
		if u.ID == id {
			return u, nil
		}
	}
	return nil, nil
}

func TestAuthService_RegisterAndLogin(t *testing.T) {
	repo := &mockUserRepository{users: make(map[string]*models.User)}
	cfg := &config.Config{JWTSecret: "test_secret_key"}
	service := services.NewAuthService(repo, cfg)

	// ১. রেজিস্ট্রেশন টেস্ট
	regDTO := &models.RegisterDTO{
		Name:     "Test Admin",
		Email:    "admin@test.com",
		Password: "password123",
		Role:     models.RoleAdmin,
	}

	user, err := service.Register(regDTO)
	if err != nil {
		t.Fatalf("Registration failed: %v", err)
	}

	if user.Email != regDTO.Email {
		t.Errorf("Expected email %s, got %s", regDTO.Email, user.Email)
	}

	// ২. ডুপ্লিকেট রেজিস্ট্রেশন বাধা দেওয়ার টেস্ট
	_, err = service.Register(regDTO)
	if err == nil {
		t.Error("Expected error on duplicate email, got nil")
	}

	// ৩. লগইন টেস্ট
	loginDTO := &models.LoginDTO{
		Identifier: "admin@test.com",
		Password:   "password123",
	}

	token, loggedUser, err := service.Login(loginDTO)
	if err != nil {
		t.Fatalf("Login failed: %v", err)
	}

	if token == "" {
		t.Error("Expected valid JWT token, got empty string")
	}

	if loggedUser.ID != user.ID {
		t.Errorf("Expected user ID %d, got %d", user.ID, loggedUser.ID)
	}
}