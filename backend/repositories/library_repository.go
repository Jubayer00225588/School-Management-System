package repositories

import (
	"school-management-backend/database"
	"school-management-backend/models"
)

type LibraryRepository interface {
	CreateBook(book *models.Book) error
	GetBooks(search string) ([]models.Book, error)
	GetBookByID(id uint) (*models.Book, error)
	UpdateBook(book *models.Book) error
	IssueBook(issue *models.BookIssue) error
	GetIssueByID(id uint) (*models.BookIssue, error)
	UpdateIssue(issue *models.BookIssue) error
	GetIssuedBooks() ([]models.BookIssue, error)
}

type libraryRepository struct{}

func NewLibraryRepository() LibraryRepository {
	return &libraryRepository{}
}

func (r *libraryRepository) CreateBook(book *models.Book) error {
	return database.DB.Create(book).Error
}

func (r *libraryRepository) GetBooks(search string) ([]models.Book, error) {
	var books []models.Book
	query := database.DB.Preload("Category")
	if search != "" {
		query = query.Where("title ILIKE ? OR author ILIKE ? OR isbn ILIKE ?", "%"+search+"%", "%"+search+"%", "%"+search+"%")
	}
	err := query.Find(&books).Error
	return books, err
}

func (r *libraryRepository) GetBookByID(id uint) (*models.Book, error) {
	var book models.Book
	err := database.DB.First(&book, id).Error
	return &book, err
}

func (r *libraryRepository) UpdateBook(book *models.Book) error {
	return database.DB.Save(book).Error
}

func (r *libraryRepository) IssueBook(issue *models.BookIssue) error {
	return database.DB.Create(issue).Error
}

func (r *libraryRepository) GetIssueByID(id uint) (*models.BookIssue, error) {
	var issue models.BookIssue
	err := database.DB.Preload("Book").First(&issue, id).Error
	return &issue, err
}

func (r *libraryRepository) UpdateIssue(issue *models.BookIssue) error {
	return database.DB.Save(issue).Error
}

func (r *libraryRepository) GetIssuedBooks() ([]models.BookIssue, error) {
	var list []models.BookIssue
	err := database.DB.Where("status = ?", models.BookIssued).
		Preload("Book").
		Preload("Student.User").
		Order("id desc").
		Find(&list).Error
	return list, err
}