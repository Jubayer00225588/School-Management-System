package controllers

import (
	"net/http"
	"school-management-backend/models"
	"school-management-backend/services"
	"strconv"

	"github.com/gin-gonic/gin"
)

type LibraryController struct {
	service services.LibraryService
}

func NewLibraryController(service services.LibraryService) *LibraryController {
	return &LibraryController{service: service}
}

func (ctrl *LibraryController) AddBook(c *gin.Context) {
	var dto models.CreateBookDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	book, err := ctrl.service.AddBook(&dto)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusCreated, models.APIResponse{Success: true, Message: "Book cataloged", Data: book})
}

func (ctrl *LibraryController) GetBooks(c *gin.Context) {
	search := c.Query("search")
	books, err := ctrl.service.GetBooks(search)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{Success: true, Data: books})
}

func (ctrl *LibraryController) IssueBook(c *gin.Context) {
	var dto models.IssueBookDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	librarianID := c.GetUint("userID")
	issue, err := ctrl.service.IssueBook(&dto, librarianID)
	if err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusCreated, models.APIResponse{Success: true, Message: "Book issued", Data: issue})
}

func (ctrl *LibraryController) ReturnBook(c *gin.Context) {
	issueID, _ := strconv.Atoi(c.Param("issue_id"))
	var dto models.ReturnBookDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	if err := ctrl.service.ReturnBook(uint(issueID), &dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{Success: true, Message: "Book returned successfully"})
}

func (ctrl *LibraryController) GetIssuedBooks(c *gin.Context) {
	list, err := ctrl.service.GetActiveIssues()
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{Success: true, Data: list})
}
