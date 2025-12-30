package handlers

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/ku-nisit-deeden/backend/internal/config"
	"github.com/ku-nisit-deeden/backend/internal/database"
	"github.com/ku-nisit-deeden/backend/internal/middleware"
	"github.com/ku-nisit-deeden/backend/internal/models"
)

type ApplicationHandler struct{}

func NewApplicationHandler() *ApplicationHandler {
	return &ApplicationHandler{}
}

type CreateApplicationRequest struct {
	RoundID     string                 `json:"roundId" binding:"required"`
	AwardTypeID string                 `json:"awardTypeId" binding:"required"`
	FormData    map[string]interface{} `json:"formData"`
}

type UpdateApplicationRequest struct {
	AwardTypeID string                 `json:"awardTypeId"`
	FormData    map[string]interface{} `json:"formData"`
}

// List returns applications based on filters
func (h *ApplicationHandler) List(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var applications []models.Application
	query := database.DB.Preload("Round").Preload("User").Preload("AwardType").Preload("Documents")

	// Filter by round
	if roundID := c.Query("roundId"); roundID != "" {
		query = query.Where("round_id = ?", roundID)
	}

	// Filter by status
	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}

	// Filter by award type
	if awardTypeID := c.Query("awardTypeId"); awardTypeID != "" {
		query = query.Where("award_type_id = ?", awardTypeID)
	}

	// Filter by campus (for isolation)
	if authUser.CampusID != nil {
		query = query.Joins("JOIN application_rounds ON applications.round_id = application_rounds.id").
			Where("application_rounds.campus_id = ?", authUser.CampusID)
	}

	if err := query.Find(&applications).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch applications"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"data":       applications,
			"total":      len(applications),
			"page":       1,
			"pageSize":   len(applications),
			"totalPages": 1,
		},
	})
}

// GetMyApplications returns current user's applications
func (h *ApplicationHandler) GetMyApplications(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var applications []models.Application
	if err := database.DB.Preload("Round").Preload("AwardType").Preload("Documents").
		Where("user_id = ?", authUser.ID).
		Order("created_at DESC").
		Find(&applications).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch applications"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    applications,
	})
}

// Get returns a single application
func (h *ApplicationHandler) Get(c *gin.Context) {
	id := c.Param("id")

	var application models.Application
	if err := database.DB.Preload("Round.Campus").Preload("User").Preload("AwardType").
		Preload("Documents").Preload("ApprovalLogs.Approver").Preload("Votes.Committee").
		First(&application, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Application not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    application,
	})
}

// Create creates a new application
func (h *ApplicationHandler) Create(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var req CreateApplicationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	roundID, err := uuid.Parse(req.RoundID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid round ID"})
		return
	}

	awardTypeID, err := uuid.Parse(req.AwardTypeID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid award type ID"})
		return
	}

	// Check if round is open
	var round models.ApplicationRound
	if err := database.DB.First(&round, "id = ?", roundID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Round not found"})
		return
	}

	if round.Status != "open" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Round is not open for applications"})
		return
	}

	// Check if user already has an application for this round
	var existingApp models.Application
	if err := database.DB.Where("round_id = ? AND user_id = ?", roundID, authUser.ID).First(&existingApp).Error; err == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "You already have an application for this round"})
		return
	}

	// Convert form data to JSON string
	formDataJSON, _ := json.Marshal(req.FormData)

	application := models.Application{
		RoundID:     roundID,
		UserID:      authUser.ID,
		AwardTypeID: awardTypeID,
		FormData:    string(formDataJSON),
		Status:      "draft",
		CurrentStep: "draft",
	}

	if err := database.DB.Create(&application).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create application"})
		return
	}

	// Load relations
	database.DB.Preload("Round").Preload("AwardType").First(&application, "id = ?", application.ID)

	c.JSON(http.StatusCreated, gin.H{
		"success": true,
		"data":    application,
	})
}

// Update updates an application
func (h *ApplicationHandler) Update(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	id := c.Param("id")

	var application models.Application
	if err := database.DB.First(&application, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Application not found"})
		return
	}

	// Check ownership
	if application.UserID != authUser.ID {
		c.JSON(http.StatusForbidden, gin.H{"error": "You can only update your own applications"})
		return
	}

	// Can only update draft applications
	if application.Status != "draft" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Can only update draft applications"})
		return
	}

	var req UpdateApplicationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	updates := make(map[string]interface{})

	if req.AwardTypeID != "" {
		awardTypeID, err := uuid.Parse(req.AwardTypeID)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid award type ID"})
			return
		}
		updates["award_type_id"] = awardTypeID
	}

	if req.FormData != nil {
		formDataJSON, _ := json.Marshal(req.FormData)
		updates["form_data"] = string(formDataJSON)
	}

	if err := database.DB.Model(&application).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update application"})
		return
	}

	// Load relations
	database.DB.Preload("Round").Preload("AwardType").Preload("Documents").First(&application, "id = ?", application.ID)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    application,
	})
}

// Submit submits an application
func (h *ApplicationHandler) Submit(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	id := c.Param("id")

	var application models.Application
	if err := database.DB.First(&application, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Application not found"})
		return
	}

	// Check ownership
	if application.UserID != authUser.ID {
		c.JSON(http.StatusForbidden, gin.H{"error": "You can only submit your own applications"})
		return
	}

	// Can only submit draft applications
	if application.Status != "draft" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Application already submitted"})
		return
	}

	now := time.Now()
	application.Status = "submitted"
	application.CurrentStep = "department_head"
	application.SubmittedAt = &now

	if err := database.DB.Save(&application).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to submit application"})
		return
	}

	// Load relations
	database.DB.Preload("Round").Preload("AwardType").Preload("Documents").First(&application, "id = ?", application.ID)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    application,
	})
}

// Delete deletes a draft application
func (h *ApplicationHandler) Delete(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	id := c.Param("id")

	var application models.Application
	if err := database.DB.First(&application, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Application not found"})
		return
	}

	// Check ownership
	if application.UserID != authUser.ID {
		c.JSON(http.StatusForbidden, gin.H{"error": "You can only delete your own applications"})
		return
	}

	// Can only delete draft applications
	if application.Status != "draft" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Can only delete draft applications"})
		return
	}

	// Delete documents first
	database.DB.Where("application_id = ?", application.ID).Delete(&models.ApplicationDocument{})

	if err := database.DB.Delete(&application).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete application"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Application deleted successfully",
	})
}

// UploadDocument uploads a document for an application
func (h *ApplicationHandler) UploadDocument(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	id := c.Param("id")

	var application models.Application
	if err := database.DB.First(&application, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Application not found"})
		return
	}

	// Check ownership
	if application.UserID != authUser.ID {
		c.JSON(http.StatusForbidden, gin.H{"error": "You can only upload documents to your own applications"})
		return
	}

	// Can only upload to draft applications
	if application.Status != "draft" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Can only upload documents to draft applications"})
		return
	}

	file, header, err := c.Request.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "File is required"})
		return
	}
	defer file.Close()

	documentType := c.PostForm("documentType")
	if documentType == "" {
		documentType = "supporting_document"
	}

	// Create upload directory
	uploadDir := filepath.Join(config.AppConfig.StoragePath, "applications", id)
	if err := os.MkdirAll(uploadDir, 0755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create upload directory"})
		return
	}

	// Generate unique filename
	ext := filepath.Ext(header.Filename)
	filename := fmt.Sprintf("%s_%d%s", uuid.New().String(), time.Now().Unix(), ext)
	filePath := filepath.Join(uploadDir, filename)

	// Save file
	out, err := os.Create(filePath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save file"})
		return
	}
	defer out.Close()

	if _, err := io.Copy(out, file); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save file"})
		return
	}

	// Create document record
	document := models.ApplicationDocument{
		ApplicationID: application.ID,
		DocumentType:  documentType,
		FileName:      header.Filename,
		FilePath:      filePath,
		FileSize:      header.Size,
		MimeType:      header.Header.Get("Content-Type"),
		Version:       1,
		UploadedAt:    time.Now(),
	}

	if err := database.DB.Create(&document).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save document record"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"success": true,
		"data":    document,
	})
}

// DeleteDocument deletes a document
func (h *ApplicationHandler) DeleteDocument(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	appID := c.Param("id")
	docID := c.Param("docId")

	var application models.Application
	if err := database.DB.First(&application, "id = ?", appID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Application not found"})
		return
	}

	// Check ownership
	if application.UserID != authUser.ID {
		c.JSON(http.StatusForbidden, gin.H{"error": "You can only delete documents from your own applications"})
		return
	}

	var document models.ApplicationDocument
	if err := database.DB.First(&document, "id = ? AND application_id = ?", docID, appID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Document not found"})
		return
	}

	// Delete file
	os.Remove(document.FilePath)

	// Delete record
	if err := database.DB.Delete(&document).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete document"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Document deleted successfully",
	})
}

// RegisterRoutes registers application routes
func (h *ApplicationHandler) RegisterRoutes(r *gin.RouterGroup) {
	apps := r.Group("/applications")
	apps.Use(middleware.AuthMiddleware())
	{
		apps.GET("", h.List)
		apps.GET("/my", h.GetMyApplications)
		apps.GET("/:id", h.Get)
		apps.POST("", h.Create)
		apps.PUT("/:id", h.Update)
		apps.POST("/:id/submit", h.Submit)
		apps.DELETE("/:id", h.Delete)
		apps.POST("/:id/documents", h.UploadDocument)
		apps.DELETE("/:id/documents/:docId", h.DeleteDocument)
	}
}
