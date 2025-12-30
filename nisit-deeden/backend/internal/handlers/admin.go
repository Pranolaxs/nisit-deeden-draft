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

type AdminHandler struct{}

func NewAdminHandler() *AdminHandler {
	return &AdminHandler{}
}

// ==================== Users ====================

type UpdateUserRequest struct {
	FirstName    string   `json:"firstName"`
	LastName     string   `json:"lastName"`
	StudentID    string   `json:"studentId"`
	CampusID     string   `json:"campusId"`
	FacultyID    string   `json:"facultyId"`
	DepartmentID string   `json:"departmentId"`
	IsActive     *bool    `json:"isActive"`
	RoleCodes    []string `json:"roleCodes"`
}

func (h *AdminHandler) ListUsers(c *gin.Context) {
	var users []models.User
	query := database.DB.Preload("Roles.Role").Preload("Campus").Preload("Faculty").Preload("Department")

	// Filter by campus
	if campusID := c.Query("campusId"); campusID != "" {
		query = query.Where("campus_id = ?", campusID)
	}

	// Filter by faculty
	if facultyID := c.Query("facultyId"); facultyID != "" {
		query = query.Where("faculty_id = ?", facultyID)
	}

	// Filter by role
	if roleCode := c.Query("role"); roleCode != "" {
		query = query.Joins("JOIN user_roles ON users.id = user_roles.user_id").
			Joins("JOIN roles ON user_roles.role_id = roles.id").
			Where("roles.code = ?", roleCode)
	}

	// Search
	if search := c.Query("search"); search != "" {
		query = query.Where("first_name ILIKE ? OR last_name ILIKE ? OR email ILIKE ? OR student_id ILIKE ?",
			"%"+search+"%", "%"+search+"%", "%"+search+"%", "%"+search+"%")
	}

	if err := query.Find(&users).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch users"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"data":       users,
			"total":      len(users),
			"page":       1,
			"pageSize":   len(users),
			"totalPages": 1,
		},
	})
}

func (h *AdminHandler) GetUser(c *gin.Context) {
	id := c.Param("id")

	var user models.User
	if err := database.DB.Preload("Roles.Role").Preload("Campus").Preload("Faculty").Preload("Department").
		First(&user, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    user,
	})
}

func (h *AdminHandler) UpdateUser(c *gin.Context) {
	id := c.Param("id")

	var user models.User
	if err := database.DB.First(&user, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	var req UpdateUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	updates := make(map[string]interface{})

	if req.FirstName != "" {
		updates["first_name"] = req.FirstName
	}
	if req.LastName != "" {
		updates["last_name"] = req.LastName
	}
	if req.StudentID != "" {
		updates["student_id"] = req.StudentID
	}
	if req.CampusID != "" {
		campusID, _ := uuid.Parse(req.CampusID)
		updates["campus_id"] = campusID
	}
	if req.FacultyID != "" {
		facultyID, _ := uuid.Parse(req.FacultyID)
		updates["faculty_id"] = facultyID
	}
	if req.DepartmentID != "" {
		departmentID, _ := uuid.Parse(req.DepartmentID)
		updates["department_id"] = departmentID
	}
	if req.IsActive != nil {
		updates["is_active"] = *req.IsActive
	}

	if err := database.DB.Model(&user).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update user"})
		return
	}

	// Update roles if provided
	if len(req.RoleCodes) > 0 {
		// Delete existing roles
		database.DB.Where("user_id = ?", user.ID).Delete(&models.UserRole{})

		// Add new roles
		for _, roleCode := range req.RoleCodes {
			var role models.Role
			if err := database.DB.Where("code = ?", roleCode).First(&role).Error; err == nil {
				userRole := models.UserRole{
					UserID: user.ID,
					RoleID: role.ID,
				}
				database.DB.Create(&userRole)
			}
		}
	}

	// Load updated user
	database.DB.Preload("Roles.Role").Preload("Campus").Preload("Faculty").Preload("Department").
		First(&user, "id = ?", id)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    user,
	})
}

// ==================== Rounds ====================

type CreateRoundRequest struct {
	CampusID     string `json:"campusId" binding:"required"`
	AcademicYear int    `json:"academicYear" binding:"required"`
	Semester     string `json:"semester" binding:"required"`
	Name         string `json:"name" binding:"required"`
	StartDate    string `json:"startDate" binding:"required"`
	EndDate      string `json:"endDate" binding:"required"`
}

func (h *AdminHandler) ListRounds(c *gin.Context) {
	var rounds []models.ApplicationRound
	query := database.DB.Preload("Campus").Preload("Creator")

	// Filter by campus
	if campusID := c.Query("campusId"); campusID != "" {
		query = query.Where("campus_id = ?", campusID)
	}

	// Filter by status
	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}

	// Filter by academic year
	if year := c.Query("academicYear"); year != "" {
		query = query.Where("academic_year = ?", year)
	}

	if err := query.Order("created_at DESC").Find(&rounds).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch rounds"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"data":       rounds,
			"total":      len(rounds),
			"page":       1,
			"pageSize":   len(rounds),
			"totalPages": 1,
		},
	})
}

func (h *AdminHandler) GetRound(c *gin.Context) {
	id := c.Param("id")

	var round models.ApplicationRound
	if err := database.DB.Preload("Campus").Preload("Creator").First(&round, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Round not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    round,
	})
}

func (h *AdminHandler) CreateRound(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var req CreateRoundRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	campusID, err := uuid.Parse(req.CampusID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid campus ID"})
		return
	}

	startDate, err := time.Parse("2006-01-02", req.StartDate)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid start date format"})
		return
	}

	endDate, err := time.Parse("2006-01-02", req.EndDate)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid end date format"})
		return
	}

	round := models.ApplicationRound{
		CampusID:     campusID,
		AcademicYear: req.AcademicYear,
		Semester:     req.Semester,
		Name:         req.Name,
		StartDate:    startDate,
		EndDate:      endDate,
		Status:       "draft",
		CreatedBy:    authUser.ID,
	}

	if err := database.DB.Create(&round).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create round"})
		return
	}

	// Load relations
	database.DB.Preload("Campus").Preload("Creator").First(&round, "id = ?", round.ID)

	c.JSON(http.StatusCreated, gin.H{
		"success": true,
		"data":    round,
	})
}

func (h *AdminHandler) UpdateRound(c *gin.Context) {
	id := c.Param("id")

	var round models.ApplicationRound
	if err := database.DB.First(&round, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Round not found"})
		return
	}

	var req CreateRoundRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	updates := make(map[string]interface{})

	if req.CampusID != "" {
		campusID, _ := uuid.Parse(req.CampusID)
		updates["campus_id"] = campusID
	}
	if req.AcademicYear > 0 {
		updates["academic_year"] = req.AcademicYear
	}
	if req.Semester != "" {
		updates["semester"] = req.Semester
	}
	if req.Name != "" {
		updates["name"] = req.Name
	}
	if req.StartDate != "" {
		startDate, _ := time.Parse("2006-01-02", req.StartDate)
		updates["start_date"] = startDate
	}
	if req.EndDate != "" {
		endDate, _ := time.Parse("2006-01-02", req.EndDate)
		updates["end_date"] = endDate
	}

	if err := database.DB.Model(&round).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update round"})
		return
	}

	// Load relations
	database.DB.Preload("Campus").Preload("Creator").First(&round, "id = ?", round.ID)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    round,
	})
}

func (h *AdminHandler) UpdateRoundStatus(c *gin.Context) {
	id := c.Param("id")

	var round models.ApplicationRound
	if err := database.DB.First(&round, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Round not found"})
		return
	}

	var req struct {
		Status string `json:"status" binding:"required,oneof=draft open closed completed"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	round.Status = req.Status
	if err := database.DB.Save(&round).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update round status"})
		return
	}

	// Load relations
	database.DB.Preload("Campus").Preload("Creator").First(&round, "id = ?", round.ID)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    round,
	})
}

// ==================== Award Types ====================

func (h *AdminHandler) ListAwardTypes(c *gin.Context) {
	var awardTypes []models.AwardType
	if err := database.DB.Find(&awardTypes).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch award types"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    awardTypes,
	})
}

func (h *AdminHandler) GetAwardType(c *gin.Context) {
	id := c.Param("id")

	var awardType models.AwardType
	if err := database.DB.First(&awardType, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Award type not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    awardType,
	})
}

// ==================== Campuses ====================

func (h *AdminHandler) ListCampuses(c *gin.Context) {
	var campuses []models.Campus
	if err := database.DB.Find(&campuses).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch campuses"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    campuses,
	})
}

// ==================== Faculties ====================

func (h *AdminHandler) ListFaculties(c *gin.Context) {
	var faculties []models.Faculty
	query := database.DB.Preload("Campus")

	if campusID := c.Query("campusId"); campusID != "" {
		query = query.Where("campus_id = ?", campusID)
	}

	if err := query.Find(&faculties).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch faculties"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    faculties,
	})
}

// ==================== Departments ====================

func (h *AdminHandler) ListDepartments(c *gin.Context) {
	var departments []models.Department
	query := database.DB.Preload("Faculty.Campus")

	if facultyID := c.Query("facultyId"); facultyID != "" {
		query = query.Where("faculty_id = ?", facultyID)
	}

	if err := query.Find(&departments).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch departments"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    departments,
	})
}

// ==================== Roles ====================

func (h *AdminHandler) ListRoles(c *gin.Context) {
	var roles []models.Role
	if err := database.DB.Find(&roles).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch roles"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    roles,
	})
}

// ==================== Dashboard Stats ====================

func (h *AdminHandler) GetDashboardStats(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var stats struct {
		TotalApplications   int64 `json:"totalApplications"`
		PendingApplications int64 `json:"pendingApplications"`
		ApprovedApplications int64 `json:"approvedApplications"`
		RejectedApplications int64 `json:"rejectedApplications"`
		TotalUsers          int64 `json:"totalUsers"`
		ActiveRounds        int64 `json:"activeRounds"`
	}

	// Base query with campus filter
	baseQuery := database.DB.Model(&models.Application{})
	if authUser.CampusID != nil {
		baseQuery = baseQuery.Joins("JOIN application_rounds ON applications.round_id = application_rounds.id").
			Where("application_rounds.campus_id = ?", authUser.CampusID)
	}

	baseQuery.Count(&stats.TotalApplications)

	// Pending
	database.DB.Model(&models.Application{}).
		Where("status IN ?", []string{"submitted", "dept_approved", "vice_dean_approved", "dean_approved", "affairs_reviewed"}).
		Count(&stats.PendingApplications)

	// Approved
	database.DB.Model(&models.Application{}).
		Where("status IN ?", []string{"committee_approved", "chair_endorsed", "president_approved"}).
		Count(&stats.ApprovedApplications)

	// Rejected
	database.DB.Model(&models.Application{}).
		Where("status LIKE ?", "%rejected%").
		Count(&stats.RejectedApplications)

	// Users
	database.DB.Model(&models.User{}).Count(&stats.TotalUsers)

	// Active rounds
	database.DB.Model(&models.ApplicationRound{}).Where("status = ?", "open").Count(&stats.ActiveRounds)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    stats,
	})
}

// RegisterRoutes registers admin routes
func (h *AdminHandler) RegisterRoutes(r *gin.RouterGroup) {
	admin := r.Group("/admin")
	admin.Use(middleware.AuthMiddleware())
	{
		// Users
		admin.GET("/users", h.ListUsers)
		admin.GET("/users/:id", h.GetUser)
		admin.PUT("/users/:id", h.UpdateUser)

		// Rounds
		admin.GET("/rounds", h.ListRounds)
		admin.GET("/rounds/:id", h.GetRound)
		admin.POST("/rounds", h.CreateRound)
		admin.PUT("/rounds/:id", h.UpdateRound)
		admin.PATCH("/rounds/:id/status", h.UpdateRoundStatus)

		// Award Types
		admin.GET("/award-types", h.ListAwardTypes)
		admin.GET("/award-types/:id", h.GetAwardType)

		// Organization structure
		admin.GET("/campuses", h.ListCampuses)
		admin.GET("/faculties", h.ListFaculties)
		admin.GET("/departments", h.ListDepartments)

		// Roles
		admin.GET("/roles", h.ListRoles)

		// Dashboard
		admin.GET("/dashboard/stats", h.GetDashboardStats)
	}
}
