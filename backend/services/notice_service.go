package services

import (
	"school-management-backend/models"
	"school-management-backend/repositories"
)

type NoticeService interface {
	CreateNotice(dto *models.CreateNoticeDTO, userID uint) (*models.Notice, error)
	GetNotices(audience string) ([]models.Notice, error)
	CreateEvent(dto *models.CreateEventDTO) (*models.SchoolEvent, error)
	GetEvents() ([]models.SchoolEvent, error)
}

type noticeService struct {
	repo repositories.NoticeRepository
}

func NewNoticeService(repo repositories.NoticeRepository) NoticeService {
	return &noticeService{repo: repo}
}

func (s *noticeService) CreateNotice(dto *models.CreateNoticeDTO, userID uint) (*models.Notice, error) {
	notice := &models.Notice{
		Title:          dto.Title,
		Content:        dto.Content,
		TargetAudience: dto.TargetAudience,
		ClassID:        dto.ClassID,
		PublishedDate:  dto.PublishedDate,
		CreatedBy:      userID,
	}
	err := s.repo.CreateNotice(notice)
	return notice, err
}

func (s *noticeService) GetNotices(audience string) ([]models.Notice, error) {
	return s.repo.GetNotices(audience)
}

func (s *noticeService) CreateEvent(dto *models.CreateEventDTO) (*models.SchoolEvent, error) {
	event := &models.SchoolEvent{
		Title:       dto.Title,
		Description: dto.Description,
		EventType:   dto.EventType,
		StartDate:   dto.StartDate,
		EndDate:     dto.EndDate,
	}
	err := s.repo.CreateEvent(event)
	return event, err
}

func (s *noticeService) GetEvents() ([]models.SchoolEvent, error) {
	return s.repo.GetEvents()
}