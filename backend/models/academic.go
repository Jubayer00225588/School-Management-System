package models

import (
	"time"
	"gorm.io/gorm"
)

// AcademicYear - e.g., "2026-2027"
type AcademicYear struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	Year      string         `gorm:"size:20;not null;unique" json:"year"`
	IsCurrent bool           `gorm:"default:false" json:"is_current"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

// Class - e.g., "Class 9", "Class 10"
type Class struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	Name      string         `gorm:"size:50;not null" json:"name"`
	Numeric   int            `json:"numeric"`
	Sections  []Section      `gorm:"foreignKey:ClassID" json:"sections,omitempty"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

// Section - e.g., "Section A", "Section B"
type Section struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	Name      string         `gorm:"size:20;not null" json:"name"`
	ClassID   uint           `gorm:"not null" json:"class_id"`
	Class     *Class         `gorm:"foreignKey:ClassID" json:"class,omitempty"`
	Capacity  int            `gorm:"default:40" json:"capacity"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

// Subject - e.g., "Mathematics", "Physics"
type Subject struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	Name      string         `gorm:"size:100;not null" json:"name"`
	Code      string         `gorm:"size:20;unique;not null" json:"code"`
	ClassID   uint           `gorm:"not null" json:"class_id"`
	Class     *Class         `gorm:"foreignKey:ClassID" json:"class,omitempty"`
	TeacherID *uint          `json:"teacher_id"`
	Teacher   *Teacher       `gorm:"foreignKey:TeacherID" json:"teacher,omitempty"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

// Student Profile linked to User
type Student struct {
	ID             uint           `gorm:"primaryKey" json:"id"`
	UserID         uint           `gorm:"uniqueIndex;not null" json:"user_id"`
	User           User           `gorm:"foreignKey:UserID" json:"user"`
	AdmissionNo    string         `gorm:"size:50;uniqueIndex;not null" json:"admission_no"`
	RollNo         string         `gorm:"size:20" json:"roll_no"`
	ClassID        uint           `gorm:"not null" json:"class_id"`
	Class          Class          `gorm:"foreignKey:ClassID" json:"class"`
	SectionID      uint           `gorm:"not null" json:"section_id"`
	Section        Section        `gorm:"foreignKey:SectionID" json:"section"`
	AcademicYearID uint           `gorm:"not null" json:"academic_year_id"`
	AcademicYear   AcademicYear   `gorm:"foreignKey:AcademicYearID" json:"academic_year"`
	GuardianName   string         `gorm:"size:100" json:"guardian_name"`
	GuardianPhone  string         `gorm:"size:20" json:"guardian_phone"`
	DateOfBirth    string         `gorm:"size:20" json:"dob"`
	Gender         string         `gorm:"size:10" json:"gender"`
	Address        string         `gorm:"size:255" json:"address"`
	CreatedAt      time.Time      `json:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at"`
	DeletedAt      gorm.DeletedAt `gorm:"index" json:"-"`
}

// Teacher Profile linked to User
type Teacher struct {
	ID             uint           `gorm:"primaryKey" json:"id"`
	UserID         uint           `gorm:"uniqueIndex;not null" json:"user_id"`
	User           User           `gorm:"foreignKey:UserID" json:"user"`
	EmployeeID     string         `gorm:"size:50;uniqueIndex;not null" json:"employee_id"`
	Designation    string         `gorm:"size:100" json:"designation"`
	Qualification  string         `gorm:"size:150" json:"qualification"`
	Phone          string         `gorm:"size:20" json:"phone"`
	JoiningDate    string         `gorm:"size:20" json:"joining_date"`
	CreatedAt      time.Time      `json:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at"`
	DeletedAt      gorm.DeletedAt `gorm:"index" json:"-"`
}

// DTOs for Creation & Query
type CreateStudentDTO struct {
	Name           string `json:"name" binding:"required"`
	Email          string `json:"email"` // <--- এখান থেকে binding:"required,email" বাদ দেওয়া হয়েছে
	Password       string `json:"password" binding:"required,min=6"`
	AdmissionNo    string `json:"admission_no" binding:"required"`
	RollNo         string `json:"roll_no" binding:"required"`
	ClassID        uint   `json:"class_id" binding:"required"`
	SectionID      uint   `json:"section_id" binding:"required"`
	AcademicYearID uint   `json:"academic_year_id" binding:"required"`
	GuardianName   string `json:"guardian_name"`
	GuardianPhone  string `json:"guardian_phone"`
	DateOfBirth    string `json:"dob"`
	Gender         string `json:"gender"`
	Address        string `json:"address"`
}

type CreateClassDTO struct {
	Name    string `json:"name" binding:"required"`
	Numeric int    `json:"numeric" binding:"required"`
}

type CreateSectionDTO struct {
	Name     string `json:"name" binding:"required"`
	ClassID  uint   `json:"class_id" binding:"required"`
	Capacity int    `json:"capacity"`
}