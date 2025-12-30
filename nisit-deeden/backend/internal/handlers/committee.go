package handlers

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/ku-nisit-deeden/backend/internal/database"
	"github.com/ku-nisit-deeden/backend/internal/middleware"
	"github.com/ku-nisit-deeden/backend/internal/models"
)

type CommitteeHandler struct{}

func NewCommitteeHandler() *CommitteeHandler {
	return &CommitteeHandler{}
}

type VoteRequest struct {
	Vote    string `json:"vote" binding:"required,oneof=approve reject"`
	Comment string `json:"comment"`
}

type AssignCommitteeRequest struct {
	RoundID     string   `json:"roundId" binding:"required"`
	UserIDs     []string `json:"userIds" binding:"required"`
	ChairUserID string   `json:"chairUserId" binding:"required"`
}

// GetPendingApplications returns applications pending committee vote
func (h *CommitteeHandler) GetPendingApplications(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Check if user is committee member
	isCommittee := false
	for _, role := range authUser.Roles {
		if role == "committee" || role == "committee_chair" {
			isCommittee = true
			break
		}
	}
	if !isCommittee {
		c.JSON(http.StatusForbidden, gin.H{"error": "Only committee members can access this"})
		return
	}

	var applications []models.Application
	query := database.DB.Preload("Round").Preload("User").Preload("AwardType").Preload("Votes.Committee").
		Where("current_step = ?", "committee")

	// Filter by round if provided
	if roundID := c.Query("roundId"); roundID != "" {
		query = query.Where("round_id = ?", roundID)
	}

	// Filter by campus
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
		"data":    applications,
	})
}

// Vote casts a vote for an application
func (h *CommitteeHandler) Vote(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Check if user is committee member
	isCommittee := false
	for _, role := range authUser.Roles {
		if role == "committee" || role == "committee_chair" {
			isCommittee = true
			break
		}
	}
	if !isCommittee {
		c.JSON(http.StatusForbidden, gin.H{"error": "Only committee members can vote"})
		return
	}

	id := c.Param("applicationId")

	var application models.Application
	if err := database.DB.First(&application, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Application not found"})
		return
	}

	if application.CurrentStep != "committee" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Application is not at committee voting step"})
		return
	}

	var req VoteRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Check if already voted
	var existingVote models.CommitteeVote
	if err := database.DB.Where("application_id = ? AND committee_id = ?", id, authUser.ID).First(&existingVote).Error; err == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "You have already voted for this application"})
		return
	}

	// Create vote
	var comment *string
	if req.Comment != "" {
		comment = &req.Comment
	}

	vote := models.CommitteeVote{
		ApplicationID: application.ID,
		CommitteeID:   authUser.ID,
		Vote:          req.Vote,
		Comment:       comment,
		VotedAt:       time.Now(),
	}

	if err := database.DB.Create(&vote).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to cast vote"})
		return
	}

	// Check if voting is complete and update status
	h.checkVotingComplete(application.ID)

	// Load committee info
	database.DB.Preload("Committee").First(&vote, "id = ?", vote.ID)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    vote,
	})
}

// GetMyVote returns current user's vote for an application
func (h *CommitteeHandler) GetMyVote(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	id := c.Param("applicationId")

	var vote models.CommitteeVote
	if err := database.DB.Where("application_id = ? AND committee_id = ?", id, authUser.ID).First(&vote).Error; err != nil {
		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"data":    nil,
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    vote,
	})
}

// GetResults returns voting results for a round
func (h *CommitteeHandler) GetResults(c *gin.Context) {
	roundID := c.Param("roundId")

	var applications []models.Application
	if err := database.DB.Preload("User").Preload("AwardType").Preload("Votes.Committee").
		Where("round_id = ? AND current_step IN ?", roundID, []string{"committee", "committee_chair", "president", "completed"}).
		Find(&applications).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch results"})
		return
	}

	results := make([]gin.H, len(applications))
	for i, app := range applications {
		approves := 0
		rejects := 0
		for _, vote := range app.Votes {
			if vote.Vote == "approve" {
				approves++
			} else {
				rejects++
			}
		}
		total := len(app.Votes)
		isPassed := total > 0 && approves > total/2

		results[i] = gin.H{
			"applicationId": app.ID,
			"application":   app,
			"totalVotes":    total,
			"approveVotes":  approves,
			"rejectVotes":   rejects,
			"isPassed":      isPassed,
			"votes":         app.Votes,
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    results,
	})
}

// Endorse endorses an application (chair only)
func (h *CommitteeHandler) Endorse(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Check if user is committee chair
	isChair := false
	for _, role := range authUser.Roles {
		if role == "committee_chair" {
			isChair = true
			break
		}
	}
	if !isChair {
		c.JSON(http.StatusForbidden, gin.H{"error": "Only committee chair can endorse"})
		return
	}

	id := c.Param("applicationId")

	var application models.Application
	if err := database.DB.Preload("Votes").First(&application, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Application not found"})
		return
	}

	if application.Status != "committee_approved" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Application must be approved by committee first"})
		return
	}

	var req struct {
		Comment string `json:"comment"`
	}
	c.ShouldBindJSON(&req)

	// Create approval log
	var comment *string
	if req.Comment != "" {
		comment = &req.Comment
	}

	approvalLog := models.ApprovalLog{
		ApplicationID: application.ID,
		ApproverID:    authUser.ID,
		Step:          "committee_chair",
		Action:        "approved",
		Comment:       comment,
	}

	if err := database.DB.Create(&approvalLog).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create approval log"})
		return
	}

	// Update application status
	application.Status = "chair_endorsed"
	application.CurrentStep = "president"

	if err := database.DB.Save(&application).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update application"})
		return
	}

	// Load relations
	database.DB.Preload("Round").Preload("AwardType").First(&application, "id = ?", application.ID)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    application,
	})
}

// GetAssignments returns committee assignments for a round
func (h *CommitteeHandler) GetAssignments(c *gin.Context) {
	roundID := c.Param("roundId")

	var assignments []models.CommitteeAssignment
	if err := database.DB.Preload("User").Where("round_id = ?", roundID).Find(&assignments).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch assignments"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    assignments,
	})
}

// AssignCommittee assigns committee members to a round
func (h *CommitteeHandler) AssignCommittee(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Check if user is admin or student affairs
	hasRole := false
	for _, role := range authUser.Roles {
		if role == "admin" || role == "student_affairs" {
			hasRole = true
			break
		}
	}
	if !hasRole {
		c.JSON(http.StatusForbidden, gin.H{"error": "Only admin or student affairs can assign committee"})
		return
	}

	var req AssignCommitteeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	roundID, err := uuid.Parse(req.RoundID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid round ID"})
		return
	}

	// Delete existing assignments
	database.DB.Where("round_id = ?", roundID).Delete(&models.CommitteeAssignment{})

	// Create new assignments
	var assignments []models.CommitteeAssignment
	for _, userIDStr := range req.UserIDs {
		userID, err := uuid.Parse(userIDStr)
		if err != nil {
			continue
		}

		assignment := models.CommitteeAssignment{
			RoundID: roundID,
			UserID:  userID,
			IsChair: userIDStr == req.ChairUserID,
		}
		assignments = append(assignments, assignment)
	}

	if err := database.DB.Create(&assignments).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create assignments"})
		return
	}

	// Load user info
	database.DB.Preload("User").Where("round_id = ?", roundID).Find(&assignments)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    assignments,
	})
}

// CloseVoting closes voting for a round
func (h *CommitteeHandler) CloseVoting(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Check if user is admin or committee chair
	hasRole := false
	for _, role := range authUser.Roles {
		if role == "admin" || role == "committee_chair" {
			hasRole = true
			break
		}
	}
	if !hasRole {
		c.JSON(http.StatusForbidden, gin.H{"error": "Only admin or committee chair can close voting"})
		return
	}

	roundID := c.Param("roundId")

	// Get all applications in committee step for this round
	var applications []models.Application
	if err := database.DB.Preload("Votes").Where("round_id = ? AND current_step = ?", roundID, "committee").Find(&applications).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch applications"})
		return
	}

	// Update each application based on votes
	for _, app := range applications {
		h.checkVotingComplete(app.ID)
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Voting closed successfully",
	})
}

// Helper function to check if voting is complete and update status
func (h *CommitteeHandler) checkVotingComplete(applicationID uuid.UUID) {
	var application models.Application
	if err := database.DB.Preload("Votes").First(&application, "id = ?", applicationID).Error; err != nil {
		return
	}

	// Get committee count for this round
	var committeeCount int64
	database.DB.Model(&models.CommitteeAssignment{}).Where("round_id = ?", application.RoundID).Count(&committeeCount)

	// If all committee members have voted
	if int64(len(application.Votes)) >= committeeCount && committeeCount > 0 {
		approves := 0
		for _, vote := range application.Votes {
			if vote.Vote == "approve" {
				approves++
			}
		}

		// More than half approved
		if approves > len(application.Votes)/2 {
			application.Status = "committee_approved"
			application.CurrentStep = "committee_chair"
		} else {
			application.Status = "committee_rejected"
			application.CurrentStep = "completed"
		}

		database.DB.Save(&application)
	}
}

// RegisterRoutes registers committee routes
func (h *CommitteeHandler) RegisterRoutes(r *gin.RouterGroup) {
	committee := r.Group("/committee")
	committee.Use(middleware.AuthMiddleware())
	{
		committee.GET("/applications", h.GetPendingApplications)
		committee.POST("/vote/:applicationId", h.Vote)
		committee.GET("/vote/:applicationId/my", h.GetMyVote)
		committee.GET("/results/:roundId", h.GetResults)
		committee.POST("/endorse/:applicationId", h.Endorse)
		committee.GET("/assignments/:roundId", h.GetAssignments)
		committee.POST("/assignments", h.AssignCommittee)
		committee.POST("/close-voting/:roundId", h.CloseVoting)
	}
}
