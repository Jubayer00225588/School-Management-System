package repositories

import (
	"school-management-backend/database"
	"school-management-backend/models"
)

type NoticeRepository interface {
	CreateNotice(notice *models.Notice) error
	GetNotices(audience string) ([]models.Notice, error)
	CreateEvent(event *models.SchoolEvent) error
	GetEvents() ([]models.SchoolEvent, error)
}

type noticeRepository struct{}

func NewNoticeRepository() NoticeRepository {
	return &noticeRepository{}
}

func (r *noticeRepository) CreateNotice(notice *models.Notice) error {
	return database.DB.Create(notice).Error
}

func (r *noticeRepository) GetNotices(audience string) ([]models.Notice, error) {
	var notices []models.Notice
	query := database.DB.Order("id desc")
	if audience != "" && audience != "ALL" {
		query = query.Where("target_audience = ? OR target_audience = 'ALL'", audience)
	}
	err := query.Find(&notices).Error
	return notices, err
}

func (r *noticeRepository) CreateEvent(event *models.SchoolEvent) error {
	return database.DB.Create(event).Error
}

func (r *noticeRepository) GetEvents() ([]models.SchoolEvent, error) {
	var events []models.SchoolEvent
	err := database.DB.Order("start_date asc").Find(&events).Error
	return events, err
}