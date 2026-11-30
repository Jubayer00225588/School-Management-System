package services

import (
	"errors"
	"school-management-backend/database"
	"school-management-backend/models"
	"school-management-backend/repositories"
)

type LibraryService interface {
	AddBook(dto *models.CreateBookDTO) (*models.Book, error)
	GetBooks(search string) ([]models.Book, error)
	IssueBook(dto *models.IssueBookDTO, librarianID uint) (*models.BookIssue, error)
	ReturnBook(issueID uint, dto *models.ReturnBookDTO) error
	GetActiveIssues() ([]models.BookIssue, error)
}

type libraryService struct {
	repo repositories.LibraryRepository
}

func NewLibraryService(repo repositories.LibraryRepository) LibraryService {
	return &libraryService{repo: repo}
}

func (s *libraryService) AddBook(dto *models.CreateBookDTO) (*models.Book, error) {
	book := &models.Book{
		Title:       dto.Title,
		Author:      dto.Author,
		ISBN:        dto.ISBN,
		CategoryID:  dto.CategoryID,
		Quantity:    dto.Quantity,
		Available:   dto.Quantity,
		ShelfNumber: dto.ShelfNumber,
	}
	err := s.repo.CreateBook(book)
	return book, err
}

func (s *libraryService) GetBooks(search string) ([]models.Book, error) {
	return s.repo.GetBooks(search)
}

func (s *libraryService) IssueBook(dto *models.IssueBookDTO, librarianID uint) (*models.BookIssue, error) {
	tx := database.DB.Begin()

	var book models.Book
	if err := tx.First(&book, dto.BookID).Error; err != nil {
		tx.Rollback()
		return nil, errors.New("book not found")
	}

	if book.Available <= 0 {
		tx.Rollback()
		return nil, errors.New("no copies available to issue")
	}

	book.Available -= 1
	if err := tx.Save(&book).Error; err != nil {
		tx.Rollback()
		return nil, err
	}

	issue := models.BookIssue{
		BookID:    dto.BookID,
		StudentID: dto.StudentID,
		IssueDate: dto.IssueDate,
		DueDate:   dto.DueDate,
		Status:    models.BookIssued,
		IssuedBy:  librarianID,
	}

	if err := tx.Create(&issue).Error; err != nil {
		tx.Rollback()
		return nil, err
	}

	tx.Commit()
	return &issue, nil
}

func (s *libraryService) ReturnBook(issueID uint, dto *models.ReturnBookDTO) error {
	tx := database.DB.Begin()

	var issue models.BookIssue
	if err := tx.First(&issue, issueID).Error; err != nil {
		tx.Rollback()
		return errors.New("issue record not found")
	}

	if issue.Status == models.BookReturned {
		tx.Rollback()
		return errors.New("book already returned")
	}

	var book models.Book
	if err := tx.First(&book, issue.BookID).Error; err != nil {
		tx.Rollback()
		return errors.New("book record not found")
	}

	book.Available += 1
	if err := tx.Save(&book).Error; err != nil {
		tx.Rollback()
		return err
	}

	issue.ReturnDate = &dto.ReturnDate
	issue.FineAmount = dto.FineAmount
	issue.Status = models.BookReturned

	if err := tx.Save(&issue).Error; err != nil {
		tx.Rollback()
		return err
	}

	tx.Commit()
	return nil
}

func (s *libraryService) GetActiveIssues() ([]models.BookIssue, error) {
	return s.repo.GetIssuedBooks()
}