package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/ku-nisit-deeden/backend/internal/database"
	"github.com/ku-nisit-deeden/backend/internal/middleware"
	"github.com/ku-nisit-deeden/backend/internal/models"
)

type ApprovalHandler struct{}

func NewApprovalHandler() *ApprovalHandler {
	return &ApprovalHandler{}
}

type ApprovalRequest struct {
	Comment string `json:"comment"`
}

type AffairsReviewRequest struct {
	AwardTypeID string `json:"awardTypeId"`
	Comment     string `json:"comment"`
}

// Workflow step mapping
var workflowSteps = map[string]struct {
	approvedStatus string
	rejectedStatus string
	nextStep       string
	requiredRole   string
}{
	"department_head": {
		approvedStatus: "dept_approved",
		rejectedStatus: "dept_rejected",
		nextStep:       "vice_dean",
		requiredRole:   "department_head",
	},
	"vice_dean": {
		approvedStatus: "vice_dean_approved",
		rejectedStatus: "vice_dean_rejected",
		nextStep:       "dean",
		requiredRole:   "vice_dean",
	},
	"dean": {
		approvedStatus: "dean_approved",
		rejectedStatus: "dean_rejected",
		nextStep:       "student_affairs",
		requiredRole:   "dean",
	},
	"student_affairs": {
		approvedStatus: "affairs_reviewed",
		rejectedStatus: "affairs_reviewed",
		nextStep:       "committee",
		requiredRole:   "student_affairs",
	},
}

// GetPending returns applications pending approval for current user
func (h *ApprovalHandler) GetPending(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var applications []models.Application
	query := database.DB.Preload("Round").Preload("User").Preload("AwardType").Preload("Documents")

	// Determine which step to filter based on user's role
	var currentStep string
	for _, role := range authUser.Roles {
		switch role {
		case "department_head":
			currentStep = "department_head"
		case "vice_dean":
			currentStep = "vice_dean"
		case "dean":
			currentStep = "dean"
		case "student_affairs":
			currentStep = "student_affairs"
		}
		if currentStep != "" {
			break
		}
	}

	if currentStep == "" {
		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"data":    []models.Application{},
		})
		return
	}

	query = query.Where("current_step = ?", currentStep)

	// Filter by department/faculty/campus based on user's scope
	if authUser.DepartmentID != nil && currentStep == "department_head" {
		query = query.Joins("JOIN users ON applications.user_id = users.id").
			Where("users.department_id = ?", authUser.DepartmentID)
	} else if authUser.FacultyID != nil && (currentStep == "vice_dean" || currentStep == "dean") {
		query = query.Joins("JOIN users ON applications.user_id = users.id").
			Where("users.faculty_id = ?", authUser.FacultyID)
	} else if authUser.CampusID != nil {
		query = query.Joins("JOIN application_rounds ON applications.round_id = application_rounds.id").
			Where("application_rounds.campus_id = ?", authUser.CampusID)
	}

	if err := query.Find(&applications).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch applications"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    applications,
	})
}

// Approve approves an application
func (h *ApprovalHandler) Approve(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	id := c.Param("applicationId")

	var application models.Application
	if err := database.DB.First(&application, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Application not found"})
		return
	}

	var req ApprovalRequest
	c.ShouldBindJSON(&req)

	// Get workflow step config
	stepConfig, exists := workflowSteps[application.CurrentStep]
	if !exists {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid workflow step"})
		return
	}

	// Check if user has required role
	hasRole := false
	for _, role := range authUser.Roles {
		if role == stepConfig.requiredRole {
			hasRole = true
			break
		}
	}
	if !hasRole {
		c.JSON(http.StatusForbidden, gin.H{"error": "You don't have permission to approve at this step"})
		return
	}

	// Create approval log
	var comment *string
	if req.Comment != "" {
		comment = &req.Comment
	}

	approvalLog := models.ApprovalLog{
		ApplicationID: application.ID,
		ApproverID:    authUser.ID,
		Step:          application.CurrentStep,
		Action:        "approved",
		Comment:       comment,
	}

	if err := database.DB.Create(&approvalLog).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create approval log"})
		return
	}

	// Update application status
	application.Status = stepConfig.approvedStatus
	application.CurrentStep = stepConfig.nextStep

	if err := database.DB.Save(&application).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update application"})
		return
	}

	// Load approver info
	database.DB.Preload("Approver").First(&approvalLog, "id = ?", approvalLog.ID)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    approvalLog,
	})
}

// Reject rejects an application
func (h *ApprovalHandler) Reject(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	id := c.Param("applicationId")

	var application models.Application
	if err := database.DB.First(&application, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Application not found"})
		return
	}

	var req ApprovalRequest
	if err := c.ShouldBindJSON(&req); err != nil || req.Comment == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Comment is required for rejection"})
		return
	}

	// Get workflow step config
	stepConfig, exists := workflowSteps[application.CurrentStep]
	if !exists {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid workflow step"})
		return
	}

	// Check if user has required role
	hasRole := false
	for _, role := range authUser.Roles {
		if role == stepConfig.requiredRole {
			hasRole = true
			break
		}
	}
	if !hasRole {
		c.JSON(http.StatusForbidden, gin.H{"error": "You don't have permission to reject at this step"})
		return
	}

	// Create approval log
	approvalLog := models.ApprovalLog{
		ApplicationID: application.ID,
		ApproverID:    authUser.ID,
		Step:          application.CurrentStep,
		Action:        "rejected",
		Comment:       &req.Comment,
	}

	if err := database.DB.Create(&approvalLog).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create approval log"})
		return
	}

	// Update application status
	application.Status = stepConfig.rejectedStatus
	application.CurrentStep = "completed"

	if err := database.DB.Save(&application).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update application"})
		return
	}

	// Load approver info
	database.DB.Preload("Approver").First(&approvalLog, "id = ?", approvalLog.ID)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    approvalLog,
	})
}

// Return returns an application for revision
func (h *ApprovalHandler) Return(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	id := c.Param("applicationId")

	var application models.Application
	if err := database.DB.First(&application, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Application not found"})
		return
	}

	var req ApprovalRequest
	if err := c.ShouldBindJSON(&req); err != nil || req.Comment == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Comment is required for returning"})
		return
	}

	// Create approval log
	approvalLog := models.ApprovalLog{
		ApplicationID: application.ID,
		ApproverID:    authUser.ID,
		Step:          application.CurrentStep,
		Action:        "returned",
		Comment:       &req.Comment,
	}

	if err := database.DB.Create(&approvalLog).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create approval log"})
		return
	}

	// Update application status - return to draft
	application.Status = "draft"
	application.CurrentStep = "draft"

	if err := database.DB.Save(&application).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update application"})
		return
	}

	// Load approver info
	database.DB.Preload("Approver").First(&approvalLog, "id = ?", approvalLog.ID)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    approvalLog,
	})
}

// AffairsReview handles student affairs review (can change award type)
func (h *ApprovalHandler) AffairsReview(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Check role
	hasRole := false
	for _, role := range authUser.Roles {
		if role == "student_affairs" {
			hasRole = true
			break
		}
	}
	if !hasRole {
		c.JSON(http.StatusForbidden, gin.H{"error": "Only student affairs staff can perform this action"})
		return
	}

	id := c.Param("applicationId")

	var application models.Application
	if err := database.DB.First(&application, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Application not found"})
		return
	}

	if application.CurrentStep != "student_affairs" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Application is not at student affairs review step"})
		return
	}

	var req AffairsReviewRequest
	c.ShouldBindJSON(&req)

	// Update award type if provided
	if req.AwardTypeID != "" {
		awardTypeID, err := uuid.Parse(req.AwardTypeID)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid award type ID"})
			return
		}
		application.AwardTypeID = awardTypeID
	}

	// Create approval log
	var comment *string
	if req.Comment != "" {
		comment = &req.Comment
	}

	approvalLog := models.ApprovalLog{
		ApplicationID: application.ID,
		ApproverID:    authUser.ID,
		Step:          "student_affairs",
		Action:        "approved",
		Comment:       comment,
	}

	if err := database.DB.Create(&approvalLog).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create approval log"})
		return
	}

	// Update application status
	application.Status = "affairs_reviewed"
	application.CurrentStep = "committee"

	if err := database.DB.Save(&application).Error; err != nil {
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

// GetHistory returns approval history for an application
func (h *ApprovalHandler) GetHistory(c *gin.Context) {
	id := c.Param("applicationId")

	var logs []models.ApprovalLog
	if err := database.DB.Preload("Approver").
		Where("application_id = ?", id).
		Order("created_at ASC").
		Find(&logs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch approval history"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    logs,
	})
}

// RegisterRoutes registers approval routes
func (h *ApprovalHandler) RegisterRoutes(r *gin.RouterGroup) {
	approvals := r.Group("/approvals")
	approvals.Use(middleware.AuthMiddleware())
	{
		approvals.GET("/pending", h.GetPending)
		approvals.POST("/:applicationId/approve", h.Approve)
		approvals.POST("/:applicationId/reject", h.Reject)
		approvals.POST("/:applicationId/return", h.Return)
		approvals.POST("/:applicationId/affairs-review", h.AffairsReview)
		approvals.GET("/:applicationId/history", h.GetHistory)
	}
}
