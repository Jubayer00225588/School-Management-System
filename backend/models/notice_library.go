package models

import (
	"time"
	"gorm.io/gorm"
)

// Target Audience Enum
type AudienceType string

const (
	AudienceAll      AudienceType = "ALL"
	AudienceTeachers AudienceType = "TEACHERS"
	AudienceStudents AudienceType = "STUDENTS"
	AudienceParents  AudienceType = "PARENTS"
)

// Notice Model
type Notice struct {
	ID             uint           `gorm:"primaryKey" json:"id"`
	Title          string         `gorm:"size:200;not null" json:"title"`
	Content        string         `gorm:"type:text;not null" json:"content"`
	TargetAudience AudienceType   `gorm:"size:20;default:'ALL'" json:"target_audience"`
	ClassID        *uint          `json:"class_id"` // Optional: specific class
	Class          *Class         `gorm:"foreignKey:ClassID" json:"class,omitempty"`
	PublishedDate  string         `gorm:"size:20;not null" json:"published_date"`
	CreatedBy      uint           `json:"created_by"`
	CreatedAt      time.Time      `json:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at"`
	DeletedAt      gorm.DeletedAt `gorm:"index" json:"-"`
}

// School Event Model
type SchoolEvent struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	Title       string         `gorm:"size:150;not null" json:"title"`
	Description string         `gorm:"type:text" json:"description"`
	EventType   string         `gorm:"size:50;not null" json:"event_type"` // EXAM, HOLIDAY, MEETING, CULTURAL
	StartDate   string         `gorm:"size:20;not null" json:"start_date"`
	EndDate     string         `gorm:"size:20;not null" json:"end_date"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

// Library Category
type BookCategory struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	Name      string         `gorm:"size:100;unique;not null" json:"name"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

// Library Book
type Book struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	Title       string         `gorm:"size:200;not null" json:"title"`
	Author      string         `gorm:"size:150;not null" json:"author"`
	ISBN        string         `gorm:"size:50;unique;not null" json:"isbn"`
	CategoryID  uint           `gorm:"not null" json:"category_id"`
	Category    BookCategory   `gorm:"foreignKey:CategoryID" json:"category"`
	Quantity    int            `gorm:"not null;default:1" json:"quantity"`
	Available   int            `gorm:"not null;default:1" json:"available"`
	ShelfNumber string         `gorm:"size:50" json:"shelf_number"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

// Book Issue Record
type BookIssueStatus string

const (
	BookIssued   BookIssueStatus = "ISSUED"
	BookReturned BookIssueStatus = "RETURNED"
	BookLost     BookIssueStatus = "LOST"
)

type BookIssue struct {
	ID         uint            `gorm:"primaryKey" json:"id"`
	BookID     uint            `gorm:"not null" json:"book_id"`
	Book       Book            `gorm:"foreignKey:BookID" json:"book"`
	StudentID  uint            `gorm:"not null" json:"student_id"`
	Student    Student         `gorm:"foreignKey:StudentID" json:"student"`
	IssueDate  string          `gorm:"size:20;not null" json:"issue_date"`
	DueDate    string          `gorm:"size:20;not null" json:"due_date"`
	ReturnDate *string         `gorm:"size:20" json:"return_date"`
	FineAmount float64         `gorm:"default:0" json:"fine_amount"`
	Status     BookIssueStatus `gorm:"size:20;default:'ISSUED'" json:"status"`
	IssuedBy   uint            `json:"issued_by"` // Librarian UserID
	CreatedAt  time.Time       `json:"created_at"`
	UpdatedAt  time.Time       `json:"updated_at"`
	DeletedAt  gorm.DeletedAt  `gorm:"index" json:"-"`
}

// DTOs
type CreateNoticeDTO struct {
	Title          string       `json:"title" binding:"required"`
	Content        string       `json:"content" binding:"required"`
	TargetAudience AudienceType `json:"target_audience" binding:"required"`
	ClassID        *uint        `json:"class_id"`
	PublishedDate  string       `json:"published_date" binding:"required"`
}

type CreateEventDTO struct {
	Title       string `json:"title" binding:"required"`
	Description string `json:"description"`
	EventType   string `json:"event_type" binding:"required"`
	StartDate   string `json:"start_date" binding:"required"`
	EndDate     string `json:"end_date" binding:"required"`
}

type CreateBookDTO struct {
	Title       string `json:"title" binding:"required"`
	Author      string `json:"author" binding:"required"`
	ISBN        string `json:"isbn" binding:"required"`
	CategoryID  uint   `json:"category_id" binding:"required"`
	Quantity    int    `json:"quantity" binding:"required,gt=0"`
	ShelfNumber string `json:"shelf_number"`
}

type IssueBookDTO struct {
	BookID    uint   `json:"book_id" binding:"required"`
	StudentID uint   `json:"student_id" binding:"required"`
	IssueDate string `json:"issue_date" binding:"required"`
	DueDate   string `json:"due_date" binding:"required"`
}

type ReturnBookDTO struct {
	ReturnDate string  `json:"return_date" binding:"required"`
	FineAmount float64 `json:"fine_amount"`
}