package services

import (
	"errors"
	"fmt"
	"school-management-backend/database"
	"school-management-backend/models"
	"school-management-backend/repositories"
	"time"
)

type FeeService interface {
	CreateFeeStructure(dto *models.CreateFeeStructureDTO) (*models.FeeStructure, error)
	GenerateClassInvoices(dto *models.GenerateClassInvoicesDTO) (int, error)
	GetStudentInvoices(studentID uint) ([]models.FeeInvoice, error)
	ProcessPayment(dto *models.RecordPaymentDTO, collectedBy uint) (*models.FeePayment, error)
}

type feeService struct {
	feeRepo repositories.FeeRepository
}

func NewFeeService(feeRepo repositories.FeeRepository) FeeService {
	return &feeService{feeRepo: feeRepo}
}

func (s *feeService) CreateFeeStructure(dto *models.CreateFeeStructureDTO) (*models.FeeStructure, error) {
	fs := &models.FeeStructure{
		ClassID:        dto.ClassID,
		FeeTypeID:      dto.FeeTypeID,
		AcademicYearID: dto.AcademicYearID,
		Amount:         dto.Amount,
	}
	err := s.feeRepo.CreateFeeStructure(fs)
	return fs, err
}

func (s *feeService) GenerateClassInvoices(dto *models.GenerateClassInvoicesDTO) (int, error) {
	feeStructure, err := s.feeRepo.GetFeeStructureByID(dto.FeeStructureID)
	if err != nil {
		return 0, errors.New("fee structure not found")
	}

	var students []models.Student
	if err := database.DB.Where("class_id = ?", dto.ClassID).Find(&students).Error; err != nil {
		return 0, err
	}

	if len(students) == 0 {
		return 0, errors.New("no students found in selected class")
	}

	var invoices []models.FeeInvoice
	now := time.Now()
	for _, st := range students {
		invNo := fmt.Sprintf("INV-%d-%d-%d", st.ID, now.Unix(), now.Nanosecond()%1000)
		invoices = append(invoices, models.FeeInvoice{
			InvoiceNo:      invNo,
			StudentID:      st.ID,
			FeeStructureID: dto.FeeStructureID,
			Title:          dto.Title,
			TotalAmount:    feeStructure.Amount,
			PaidAmount:     0,
			DueAmount:      feeStructure.Amount,
			DueDate:        dto.DueDate,
			Status:         models.InvoiceUnpaid,
		})
	}

	err = s.feeRepo.CreateInvoicesBatch(invoices)
	return len(invoices), err
}

func (s *feeService) GetStudentInvoices(studentID uint) ([]models.FeeInvoice, error) {
	return s.feeRepo.GetInvoicesByStudent(studentID)
}

func (s *feeService) ProcessPayment(dto *models.RecordPaymentDTO, collectedBy uint) (*models.FeePayment, error) {
	tx := database.DB.Begin()

	var invoice models.FeeInvoice
	if err := tx.First(&invoice, dto.InvoiceID).Error; err != nil {
		tx.Rollback()
		return nil, errors.New("invoice not found")
	}

	if dto.AmountPaid > invoice.DueAmount {
		tx.Rollback()
		return nil, errors.New("payment amount exceeds due amount")
	}

	receiptNo := fmt.Sprintf("REC-%d-%d", invoice.ID, time.Now().Unix())
	payment := models.FeePayment{
		InvoiceID:     dto.InvoiceID,
		ReceiptNo:     receiptNo,
		AmountPaid:    dto.AmountPaid,
		PaymentMethod: dto.PaymentMethod,
		TransactionID: dto.TransactionID,
		PaymentDate:   dto.PaymentDate,
		CollectedBy:   collectedBy,
	}

	if err := tx.Create(&payment).Error; err != nil {
		tx.Rollback()
		return nil, err
	}

	invoice.PaidAmount += dto.AmountPaid
	invoice.DueAmount -= dto.AmountPaid

	if invoice.DueAmount == 0 {
		invoice.Status = models.InvoicePaid
	} else {
		invoice.Status = models.InvoicePartiallyPaid
	}

	if err := tx.Save(&invoice).Error; err != nil {
		tx.Rollback()
		return nil, err
	}

	tx.Commit()
	return &payment, nil
}