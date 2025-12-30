package handlers

import (
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/ku-nisit-deeden/backend/internal/database"
	"github.com/ku-nisit-deeden/backend/internal/middleware"
	"github.com/ku-nisit-deeden/backend/internal/models"
)

type ReportHandler struct{}

func NewReportHandler() *ReportHandler {
	return &ReportHandler{}
}

type ReportStats struct {
	TotalApplications    int64           `json:"totalApplications"`
	ApprovedApplications int64           `json:"approvedApplications"`
	RejectedApplications int64           `json:"rejectedApplications"`
	PendingApplications  int64           `json:"pendingApplications"`
	ByAwardType          []TypeCount     `json:"byAwardType"`
	ByCampus             []TypeCount     `json:"byCampus"`
	ByFaculty            []TypeCount     `json:"byFaculty"`
	ByMonth              []MonthlyCount  `json:"byMonth"`
}

type TypeCount struct {
	Type  string `json:"type"`
	Count int64  `json:"count"`
}

type MonthlyCount struct {
	Month string `json:"month"`
	Count int64  `json:"count"`
}

// GetStats returns report statistics
func (h *ReportHandler) GetStats(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Check admin permission
	/*
	if !middleware.HasAnyRole(authUser, []string{"admin", "student_affairs"}) {
		c.JSON(http.StatusForbidden, gin.H{"error": "Forbidden"})
		return
	}
		*/

	yearStr := c.Query("year")
	campusID := c.Query("campusId")

	year := time.Now().Year() + 543
	if yearStr != "" {
		if y, err := strconv.Atoi(yearStr); err == nil {
			year = y
		}
	}

	stats := ReportStats{}

	// Base query
	baseQuery := database.DB.Model(&models.Application{}).
		Joins("JOIN application_rounds ON applications.round_id = application_rounds.id").
		Where("application_rounds.academic_year = ?", year)

	if campusID != "" {
		baseQuery = baseQuery.Where("application_rounds.campus_id = ?", campusID)
	}

	// Total applications
	baseQuery.Count(&stats.TotalApplications)

	// By status
	database.DB.Model(&models.Application{}).
		Joins("JOIN application_rounds ON applications.round_id = application_rounds.id").
		Where("application_rounds.academic_year = ? AND applications.status = ?", year, "approved").
		Count(&stats.ApprovedApplications)

	database.DB.Model(&models.Application{}).
		Joins("JOIN application_rounds ON applications.round_id = application_rounds.id").
		Where("application_rounds.academic_year = ? AND applications.status = ?", year, "rejected").
		Count(&stats.RejectedApplications)

	database.DB.Model(&models.Application{}).
		Joins("JOIN application_rounds ON applications.round_id = application_rounds.id").
		Where("application_rounds.academic_year = ? AND applications.status IN ?", year, []string{"submitted", "under_review"}).
		Count(&stats.PendingApplications)

	// By award type
	var awardTypeResults []struct {
		Name  string
		Count int64
	}
	database.DB.Model(&models.Application{}).
		Select("award_types.name as name, COUNT(*) as count").
		Joins("JOIN award_types ON applications.award_type_id = award_types.id").
		Joins("JOIN application_rounds ON applications.round_id = application_rounds.id").
		Where("application_rounds.academic_year = ?", year).
		Group("award_types.name").
		Scan(&awardTypeResults)

	for _, r := range awardTypeResults {
		stats.ByAwardType = append(stats.ByAwardType, TypeCount{
			Type:  r.Name,
			Count: r.Count,
		})
	}

	// By campus
	var campusResults []struct {
		Name  string
		Count int64
	}
	database.DB.Model(&models.Application{}).
		Select("campuses.name as name, COUNT(*) as count").
		Joins("JOIN application_rounds ON applications.round_id = application_rounds.id").
		Joins("JOIN campuses ON application_rounds.campus_id = campuses.id").
		Where("application_rounds.academic_year = ?", year).
		Group("campuses.name").
		Scan(&campusResults)

	for _, r := range campusResults {
		stats.ByCampus = append(stats.ByCampus, TypeCount{
			Type:  r.Name,
			Count: r.Count,
		})
	}

	// By faculty
	var facultyResults []struct {
		Name  string
		Count int64
	}
	database.DB.Model(&models.Application{}).
		Select("faculties.name as name, COUNT(*) as count").
		Joins("JOIN users ON applications.user_id = users.id").
		Joins("JOIN faculties ON users.faculty_id = faculties.id").
		Joins("JOIN application_rounds ON applications.round_id = application_rounds.id").
		Where("application_rounds.academic_year = ?", year).
		Group("faculties.name").
		Order("count DESC").
		Limit(10).
		Scan(&facultyResults)

	for _, r := range facultyResults {
		stats.ByFaculty = append(stats.ByFaculty, TypeCount{
			Type:  r.Name,
			Count: r.Count,
		})
	}

	// By month
	months := []string{"ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."}
	for i, month := range months {
		var count int64
		database.DB.Model(&models.Application{}).
			Joins("JOIN application_rounds ON applications.round_id = application_rounds.id").
			Where("application_rounds.academic_year = ? AND EXTRACT(MONTH FROM applications.created_at) = ?", year, i+1).
			Count(&count)

		stats.ByMonth = append(stats.ByMonth, MonthlyCount{
			Month: month,
			Count: count,
		})
	}

	c.JSON(http.StatusOK, stats)
}

// ExportReport exports report to Excel or PDF
func (h *ReportHandler) ExportReport(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Check admin permission
	/*
	if !middleware.HasAnyRole(authUser, []string{"admin", "student_affairs"}) {
		c.JSON(http.StatusForbidden, gin.H{"error": "Forbidden"})
		return
	}
		*/

	format := c.Query("format")
	yearStr := c.Query("year")
	campusID := c.Query("campusId")

	year := time.Now().Year() + 543
	if yearStr != "" {
		if y, err := strconv.Atoi(yearStr); err == nil {
			year = y
		}
	}

	// Get applications
	var applications []models.Application
	query := database.DB.
		Preload("User").
		Preload("User.Campus").
		Preload("User.Faculty").
		Preload("User.Department").
		Preload("AwardType").
		Preload("Round").
		Joins("JOIN application_rounds ON applications.round_id = application_rounds.id").
		Where("application_rounds.academic_year = ?", year)

	if campusID != "" {
		query = query.Where("application_rounds.campus_id = ?", campusID)
	}

	query.Find(&applications)

	if format == "excel" {
		// Generate Excel file
		// This would use a library like excelize
		c.JSON(http.StatusOK, gin.H{
			"message": "Excel export not implemented yet",
		})
	} else if format == "pdf" {
		// Generate PDF file
		// This would use a library like gofpdf
		c.JSON(http.StatusOK, gin.H{
			"message": "PDF export not implemented yet",
		})
	} else {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid format"})
	}
}

// GetApplicationsReport returns detailed applications report
func (h *ReportHandler) GetApplicationsReport(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Check admin permission
	/*
	if !middleware.HasAnyRole(authUser, []string{"admin", "student_affairs"}) {
		c.JSON(http.StatusForbidden, gin.H{"error": "Forbidden"})
		return
	}
		*/

	yearStr := c.Query("year")
	campusID := c.Query("campusId")
	status := c.Query("status")
	awardTypeID := c.Query("awardTypeId")

	year := time.Now().Year() + 543
	if yearStr != "" {
		if y, err := strconv.Atoi(yearStr); err == nil {
			year = y
		}
	}

	var applications []models.Application
	query := database.DB.
		Preload("User").
		Preload("User.Campus").
		Preload("User.Faculty").
		Preload("User.Department").
		Preload("AwardType").
		Preload("Round").
		Preload("ApprovalLogs").
		Preload("ApprovalLogs.Approver").
		Joins("JOIN application_rounds ON applications.round_id = application_rounds.id").
		Where("application_rounds.academic_year = ?", year)

	if campusID != "" {
		query = query.Where("application_rounds.campus_id = ?", campusID)
	}

	if status != "" {
		query = query.Where("applications.status = ?", status)
	}

	if awardTypeID != "" {
		query = query.Where("applications.award_type_id = ?", awardTypeID)
	}

	query.Order("applications.created_at DESC").Find(&applications)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    applications,
	})
}

// RegisterRoutes registers report routes
func (h *ReportHandler) RegisterRoutes(r *gin.RouterGroup) {
	reports := r.Group("/reports")
	reports.Use(middleware.AuthMiddleware())
	{
		reports.GET("/stats", h.GetStats)
		reports.GET("/export", h.ExportReport)
		reports.GET("/applications", h.GetApplicationsReport)
	}
}
