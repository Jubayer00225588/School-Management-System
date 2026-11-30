package models

import (
	"time"
	"gorm.io/gorm"
)

// Attendance Status Enum
type AttendanceStatus string

const (
	StatusPresent AttendanceStatus = "PRESENT"
	StatusAbsent  AttendanceStatus = "ABSENT"
	StatusLate    AttendanceStatus = "LATE"
	StatusExcused AttendanceStatus = "EXCUSED"
)

// Attendance Record
type Attendance struct {
	ID        uint             `gorm:"primaryKey" json:"id"`
	StudentID uint             `gorm:"not null;uniqueIndex:idx_student_date" json:"student_id"`
	Student   Student          `gorm:"foreignKey:StudentID" json:"student"`
	ClassID   uint             `gorm:"not null" json:"class_id"`
	SectionID uint             `gorm:"not null" json:"section_id"`
	Date      string           `gorm:"size:10;not null;uniqueIndex:idx_student_date" json:"date"` // YYYY-MM-DD
	Status    AttendanceStatus `gorm:"size:20;not null;default:'PRESENT'" json:"status"`
	Remarks   string           `gorm:"size:255" json:"remarks"`
	RecordedBy uint            `json:"recorded_by"` // Teacher or Admin UserID
	CreatedAt time.Time        `json:"created_at"`
	UpdatedAt time.Time        `json:"updated_at"`
	DeletedAt gorm.DeletedAt   `gorm:"index" json:"-"`
}

// Exam Model
type Exam struct {
	ID             uint           `gorm:"primaryKey" json:"id"`
	Title          string         `gorm:"size:100;not null" json:"title"` // e.g. "Midterm Exam 2026"
	AcademicYearID uint           `gorm:"not null" json:"academic_year_id"`
	AcademicYear   AcademicYear   `gorm:"foreignKey:AcademicYearID" json:"academic_year"`
	StartDate      string         `gorm:"size:10;not null" json:"start_date"`
	EndDate        string         `gorm:"size:10;not null" json:"end_date"`
	IsPublished    bool           `gorm:"default:false" json:"is_published"`
	CreatedAt      time.Time      `json:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at"`
	DeletedAt      gorm.DeletedAt `gorm:"index" json:"-"`
}

// Exam Schedule/Subject Setup
type ExamSchedule struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	ExamID    uint           `gorm:"not null" json:"exam_id"`
	Exam      Exam           `gorm:"foreignKey:ExamID" json:"exam"`
	ClassID   uint           `gorm:"not null" json:"class_id"`
	Class     Class          `gorm:"foreignKey:ClassID" json:"class"`
	SubjectID uint           `gorm:"not null" json:"subject_id"`
	Subject   Subject        `gorm:"foreignKey:SubjectID" json:"subject"`
	ExamDate  string         `gorm:"size:10;not null" json:"exam_date"`
	FullMarks float64        `gorm:"not null;default:100" json:"full_marks"`
	PassMarks float64        `gorm:"not null;default:33" json:"pass_marks"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

// Marks Entry Model
type Mark struct {
	ID             uint           `gorm:"primaryKey" json:"id"`
	ExamScheduleID uint           `gorm:"not null;uniqueIndex:idx_exam_student_subject" json:"exam_schedule_id"`
	ExamSchedule   ExamSchedule   `gorm:"foreignKey:ExamScheduleID" json:"exam_schedule"`
	StudentID      uint           `gorm:"not null;uniqueIndex:idx_exam_student_subject" json:"student_id"`
	Student        Student        `gorm:"foreignKey:StudentID" json:"student"`
	ObtainedMarks  float64        `gorm:"not null" json:"obtained_marks"`
	Grade          string         `gorm:"size:5" json:"grade"`
	GradePoint     float64        `json:"grade_point"`
	Remarks        string         `gorm:"size:255" json:"remarks"`
	EnteredBy      uint           `json:"entered_by"`
	CreatedAt      time.Time      `json:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at"`
	DeletedAt      gorm.DeletedAt `gorm:"index" json:"-"`
}

// DTOs for Attendance & Exams
type AttendanceEntryItem struct {
	StudentID uint             `json:"student_id" binding:"required"`
	Status    AttendanceStatus `json:"status" binding:"required"`
	Remarks   string           `json:"remarks"`
}

type MarkBulkAttendanceDTO struct {
	ClassID   uint                  `json:"class_id" binding:"required"`
	SectionID uint                  `json:"section_id" binding:"required"`
	Date      string                `json:"date" binding:"required"` // YYYY-MM-DD
	Entries   []AttendanceEntryItem `json:"entries" binding:"required"`
}

type CreateExamDTO struct {
	Title          string `json:"title" binding:"required"`
	AcademicYearID uint   `json:"academic_year_id" binding:"required"`
	StartDate      string `json:"start_date" binding:"required"`
	EndDate        string `json:"end_date" binding:"required"`
}

type CreateExamScheduleDTO struct {
	ExamID    uint    `json:"exam_id" binding:"required"`
	ClassID   uint    `json:"class_id" binding:"required"`
	SubjectID uint    `json:"subject_id" binding:"required"`
	ExamDate  string  `json:"exam_date" binding:"required"`
	FullMarks float64 `json:"full_marks" binding:"required"`
	PassMarks float64 `json:"pass_marks" binding:"required"`
}

type MarkEntryItem struct {
	StudentID     uint    `json:"student_id" binding:"required"`
	ObtainedMarks float64 `json:"obtained_marks" binding:"required"`
	Remarks       string  `json:"remarks"`
}

type BulkMarksEntryDTO struct {
	ExamScheduleID uint            `json:"exam_schedule_id" binding:"required"`
	Entries        []MarkEntryItem `json:"entries" binding:"required"`
}
