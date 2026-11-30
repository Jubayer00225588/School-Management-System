package repositories

import (
	"school-management-backend/database"
	"school-management-backend/models"
)

type FeeRepository interface {
	CreateFeeStructure(fs *models.FeeStructure) error
	GetFeeStructureByID(id uint) (*models.FeeStructure, error)
	CreateInvoicesBatch(invoices []models.FeeInvoice) error
	GetInvoicesByStudent(studentID uint) ([]models.FeeInvoice, error)
	GetInvoiceByID(id uint) (*models.FeeInvoice, error)
	RecordPayment(payment *models.FeePayment) error
	UpdateInvoice(invoice *models.FeeInvoice) error
}

type feeRepository struct{}

func NewFeeRepository() FeeRepository {
	return &feeRepository{}
}

func (r *feeRepository) CreateFeeStructure(fs *models.FeeStructure) error {
	return database.DB.Create(fs).Error
}

func (r *feeRepository) GetFeeStructureByID(id uint) (*models.FeeStructure, error) {
	var fs models.FeeStructure
	err := database.DB.First(&fs, id).Error
	return &fs, err
}

func (r *feeRepository) CreateInvoicesBatch(invoices []models.FeeInvoice) error {
	return database.DB.Create(&invoices).Error
}

func (r *feeRepository) GetInvoicesByStudent(studentID uint) ([]models.FeeInvoice, error) {
	var invoices []models.FeeInvoice
	err := database.DB.Where("student_id = ?", studentID).
		Preload("FeeStructure.FeeType").
		Preload("Payments").
		Order("id desc").
		Find(&invoices).Error
	return invoices, err
}

func (r *feeRepository) GetInvoiceByID(id uint) (*models.FeeInvoice, error) {
	var inv models.FeeInvoice
	err := database.DB.Preload("Student.User").
		Preload("FeeStructure.FeeType").
		Preload("Payments").
		First(&inv, id).Error
	return &inv, err
}

func (r *feeRepository) RecordPayment(payment *models.FeePayment) error {
	return database.DB.Create(payment).Error
}

func (r *feeRepository) UpdateInvoice(invoice *models.FeeInvoice) error {
	return database.DB.Save(invoice).Error
}