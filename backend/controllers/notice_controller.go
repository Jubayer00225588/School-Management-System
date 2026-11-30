package controllers

import (
	"net/http"
	"school-management-backend/models"
	"school-management-backend/services"

	"github.com/gin-gonic/gin"
)

type NoticeController struct {
	service services.NoticeService
}

func NewNoticeController(service services.NoticeService) *NoticeController {
	return &NoticeController{service: service}
}

func (ctrl *NoticeController) CreateNotice(c *gin.Context) {
	var dto models.CreateNoticeDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	userID := c.GetUint("userID")
	notice, err := ctrl.service.CreateNotice(&dto, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusCreated, models.APIResponse{Success: true, Message: "Notice published", Data: notice})
}

func (ctrl *NoticeController) GetNotices(c *gin.Context) {
	audience := c.Query("audience")
	notices, err := ctrl.service.GetNotices(audience)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{Success: true, Data: notices})
}

func (ctrl *NoticeController) CreateEvent(c *gin.Context) {
	var dto models.CreateEventDTO
	if err := c.ShouldBindJSON(&dto); err != nil {
		c.JSON(http.StatusBadRequest, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	event, err := ctrl.service.CreateEvent(&dto)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusCreated, models.APIResponse{Success: true, Message: "Event scheduled", Data: event})
}

func (ctrl *NoticeController) GetEvents(c *gin.Context) {
	events, err := ctrl.service.GetEvents()
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.APIResponse{Success: false, Message: err.Error()})
		return
	}
	c.JSON(http.StatusOK, models.APIResponse{Success: true, Data: events})
}