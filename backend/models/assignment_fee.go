
package models

import (
	"time"
	"gorm.io/gorm"
)

// Assignment Status
type SubmissionStatus string

const (
	SubmissionPending   SubmissionStatus = "PENDING"
	SubmissionSubmitted SubmissionStatus = "SUBMITTED"
	SubmissionEvaluated SubmissionStatus = "EVALUATED"
)

// Assignment Model
type Assignment struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	Title       string         `gorm:"size:150;not null" json:"title"`
	Description string         `gorm:"type:text" json:"description"`
	ClassID     uint           `gorm:"not null" json:"class_id"`
	Class       Class          `gorm:"foreignKey:ClassID" json:"class"`
	SectionID   uint           `gorm:"not null" json:"section_id"`
	Section     Section        `gorm:"foreignKey:SectionID" json:"section"`
	SubjectID   uint           `gorm:"not null" json:"subject_id"`
	Subject     Subject        `gorm:"foreignKey:SubjectID" json:"subject"`
	TeacherID   uint           `gorm:"not null" json:"teacher_id"`
	Teacher     Teacher        `gorm:"foreignKey:TeacherID" json:"teacher"`
	DueDate     string         `gorm:"size:20;not null" json:"due_date"`
	MaxMarks    float64        `gorm:"default:100" json:"max_marks"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

// Assignment Submission Model
type AssignmentSubmission struct {
	ID             uint             `gorm:"primaryKey" json:"id"`
	AssignmentID   uint             `gorm:"not null;uniqueIndex:idx_assignment_student" json:"assignment_id"`
	Assignment     Assignment       `gorm:"foreignKey:AssignmentID" json:"assignment"`
	StudentID      uint             `gorm:"not null;uniqueIndex:idx_assignment_student" json:"student_id"`
	Student        Student          `gorm:"foreignKey:StudentID" json:"student"`
	SubmissionText string           `gorm:"type:text" json:"submission_text"`
	FileUrl        string           `gorm:"size:255" json:"file_url"`
	SubmittedAt    time.Time        `json:"submitted_at"`
	MarksObtained  *float64         `json:"marks_obtained"`
	Feedback       string           `gorm:"type:text" json:"feedback"`
	Status         SubmissionStatus `gorm:"size:20;default:'SUBMITTED'" json:"status"`
	CreatedAt      time.Time        `json:"created_at"`
	UpdatedAt      time.Time        `json:"updated_at"`
	DeletedAt      gorm.DeletedAt   `gorm:"index" json:"-"`
}

// Fee Types: ADMISSION, MONTHLY, EXAM, TRANSPORT, OTHER
type FeeType struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	Name        string         `gorm:"size:100;not null;unique" json:"name"`
	Description string         `gorm:"size:255" json:"description"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

// Fee Structure set by class
type FeeStructure struct {
	ID             uint           `gorm:"primaryKey" json:"id"`
	ClassID        uint           `gorm:"not null" json:"class_id"`
	Class          Class          `gorm:"foreignKey:ClassID" json:"class"`
	FeeTypeID      uint           `gorm:"not null" json:"fee_type_id"`
	FeeType        FeeType        `gorm:"foreignKey:FeeTypeID" json:"fee_type"`
	AcademicYearID uint           `gorm:"not null" json:"academic_year_id"`
	AcademicYear   AcademicYear   `gorm:"foreignKey:AcademicYearID" json:"academic_year"`
	Amount         float64        `gorm:"not null" json:"amount"`
	CreatedAt      time.Time      `json:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at"`
	DeletedAt      gorm.DeletedAt `gorm:"index" json:"-"`
}

// Student Invoice
type InvoiceStatus string

const (
	InvoiceUnpaid   InvoiceStatus = "UNPAID"
	InvoicePartiallyPaid InvoiceStatus = "PARTIALLY_PAID"
	InvoicePaid     InvoiceStatus = "PAID"
)

type FeeInvoice struct {
	ID             uint           `gorm:"primaryKey" json:"id"`
	InvoiceNo      string         `gorm:"size:50;uniqueIndex;not null" json:"invoice_no"`
	StudentID      uint           `gorm:"not null" json:"student_id"`
	Student        Student        `gorm:"foreignKey:StudentID" json:"student"`
	FeeStructureID uint           `gorm:"not null" json:"fee_structure_id"`
	FeeStructure   FeeStructure   `gorm:"foreignKey:FeeStructureID" json:"fee_structure"`
	Title          string         `gorm:"size:100;not null" json:"title"` // e.g. "Monthly Tuition - Oct 2026"
	TotalAmount    float64        `gorm:"not null" json:"total_amount"`
	PaidAmount     float64        `gorm:"default:0" json:"paid_amount"`
	DueAmount      float64        `gorm:"not null" json:"due_amount"`
	DueDate        string         `gorm:"size:20;not null" json:"due_date"`
	Status         InvoiceStatus  `gorm:"size:20;default:'UNPAID'" json:"status"`
	Payments       []FeePayment   `gorm:"foreignKey:InvoiceID" json:"payments,omitempty"`
	CreatedAt      time.Time      `json:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at"`
	DeletedAt      gorm.DeletedAt `gorm:"index" json:"-"`
}

// Fee Payment Recording
type FeePayment struct {
	ID            uint           `gorm:"primaryKey" json:"id"`
	InvoiceID     uint           `gorm:"not null" json:"invoice_id"`
	ReceiptNo     string         `gorm:"size:50;uniqueIndex;not null" json:"receipt_no"`
	AmountPaid    float64        `gorm:"not null" json:"amount_paid"`
	PaymentMethod string         `gorm:"size:50;default:'CASH'" json:"payment_method"` // CASH, BANK, CHEQUE
	TransactionID string         `gorm:"size:100" json:"transaction_id"`
	PaymentDate   string         `gorm:"size:20;not null" json:"payment_date"`
	CollectedBy   uint           `json:"collected_by"` // Accountant or Admin UserID
	CreatedAt     time.Time      `json:"created_at"`
	UpdatedAt     time.Time      `json:"updated_at"`
	DeletedAt     gorm.DeletedAt `gorm:"index" json:"-"`
}

// DTOs
type CreateAssignmentDTO struct {
	Title       string  `json:"title" binding:"required"`
	Description string  `json:"description"`
	ClassID     uint    `json:"class_id" binding:"required"`
	SectionID   uint    `json:"section_id" binding:"required"`
	SubjectID   uint    `json:"subject_id" binding:"required"`
	TeacherID   uint    `json:"teacher_id" binding:"required"`
	DueDate     string  `json:"due_date" binding:"required"`
	MaxMarks    float64 `json:"max_marks" binding:"required"`
}

type SubmitAssignmentDTO struct {
	AssignmentID   uint   `json:"assignment_id" binding:"required"`
	SubmissionText string `json:"submission_text"`
	FileUrl        string `json:"file_url"`
}

type GradeSubmissionDTO struct {
	MarksObtained float64 `json:"marks_obtained" binding:"required"`
	Feedback      string  `json:"feedback"`
}

type CreateFeeStructureDTO struct {
	ClassID        uint    `json:"class_id" binding:"required"`
	FeeTypeID      uint    `json:"fee_type_id" binding:"required"`
	AcademicYearID uint    `json:"academic_year_id" binding:"required"`
	Amount         float64 `json:"amount" binding:"required"`
}

type GenerateClassInvoicesDTO struct {
	FeeStructureID uint   `json:"fee_structure_id" binding:"required"`
	ClassID        uint   `json:"class_id" binding:"required"`
	Title          string `json:"title" binding:"required"`
	DueDate        string `json:"due_date" binding:"required"`
}

type RecordPaymentDTO struct {
	InvoiceID     uint    `json:"invoice_id" binding:"required"`
	AmountPaid    float64 `json:"amount_paid" binding:"required,gt=0"`
	PaymentMethod string  `json:"payment_method" binding:"required"`
	TransactionID string  `json:"transaction_id"`
	PaymentDate   string  `json:"payment_date" binding:"required"`
}