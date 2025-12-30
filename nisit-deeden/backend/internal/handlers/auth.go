package handlers

import (
	"context"
	"net/http"

	"github.com/gin-gonic/gin"
	//"github.com/ku-nisit-deeden/backend/internal/config"
	"github.com/ku-nisit-deeden/backend/internal/database"
	"github.com/ku-nisit-deeden/backend/internal/middleware"
	"github.com/ku-nisit-deeden/backend/internal/models"
	"github.com/ku-nisit-deeden/backend/pkg/auth"
	"golang.org/x/oauth2"
)

type AuthHandler struct{}

func NewAuthHandler() *AuthHandler {
	return &AuthHandler{}
}

// GetLoginURL returns the OAuth login URL
func (h *AuthHandler) GetLoginURL(c *gin.Context) {
	provider := c.Param("provider")

	var oauthConfig *oauth2.Config
	switch provider {
	case "google":
		oauthConfig = auth.GetGoogleOAuthConfig()
	case "ku":
		oauthConfig = auth.GetKUOAuthConfig()
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid provider"})
		return
	}

	state := "state-token" // In production, use a secure random state
	url := oauthConfig.AuthCodeURL(state, oauth2.AccessTypeOffline)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"url": url,
		},
	})
}

// HandleCallback handles OAuth callback
func (h *AuthHandler) HandleCallback(c *gin.Context) {
	provider := c.Param("provider")

	var req struct {
		Code string `json:"code" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Code is required"})
		return
	}

	var oauthConfig *oauth2.Config
	var getUserInfo func(*oauth2.Token) (*auth.OAuthUserInfo, error)

	switch provider {
	case "google":
		oauthConfig = auth.GetGoogleOAuthConfig()
		getUserInfo = auth.GetGoogleUserInfo
	case "ku":
		oauthConfig = auth.GetKUOAuthConfig()
		getUserInfo = auth.GetKUUserInfo
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid provider"})
		return
	}

	// Exchange code for token
	token, err := oauthConfig.Exchange(context.Background(), req.Code)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to exchange code"})
		return
	}

	// Get user info
	userInfo, err := getUserInfo(token)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get user info"})
		return
	}

	// Find or create user
	var user models.User
	result := database.DB.Where("email = ?", userInfo.Email).First(&user)

	if result.Error != nil {
		// Create new user
		user = models.User{
			Email:         userInfo.Email,
			FirstName:     userInfo.FirstName,
			LastName:      userInfo.LastName,
			OAuthProvider: &provider,
			OAuthID:       &userInfo.ID,
			AvatarURL:     &userInfo.Picture,
			IsActive:      true,
		}

		if userInfo.StudentID != "" {
			user.StudentID = &userInfo.StudentID
		}

		if err := database.DB.Create(&user).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create user"})
			return
		}

		// Assign default student role
		var studentRole models.Role
		if err := database.DB.Where("code = ?", "student").First(&studentRole).Error; err == nil {
			userRole := models.UserRole{
				UserID: user.ID,
				RoleID: studentRole.ID,
			}
			database.DB.Create(&userRole)
		}
	} else {
		// Update existing user
		updates := map[string]interface{}{
			"first_name":     userInfo.FirstName,
			"last_name":      userInfo.LastName,
			"avatar_url":     userInfo.Picture,
			"oauth_provider": provider,
			"oauth_id":       userInfo.ID,
		}
		database.DB.Model(&user).Updates(updates)
	}

	// Load user with roles
	database.DB.Preload("Roles.Role").First(&user, "id = ?", user.ID)

	// Extract role codes
	roles := make([]string, len(user.Roles))
	for i, ur := range user.Roles {
		roles[i] = ur.Role.Code
	}

	// Generate JWT token
	jwtToken, err := auth.GenerateToken(user.ID, user.Email, roles)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate token"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"user":  user,
			"token": jwtToken,
		},
	})
}

// GetCurrentUser returns the current authenticated user
func (h *AuthHandler) GetCurrentUser(c *gin.Context) {
	authUser := middleware.GetAuthUser(c)
	if authUser == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var user models.User
	if err := database.DB.Preload("Roles.Role").Preload("Campus").Preload("Faculty").Preload("Department").First(&user, "id = ?", authUser.ID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    user,
	})
}

// Logout handles user logout
func (h *AuthHandler) Logout(c *gin.Context) {
	// In a stateless JWT system, logout is handled client-side
	// Here we could add token to a blacklist if needed
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Logged out successfully",
	})
}

// RefreshToken refreshes the JWT token
func (h *AuthHandler) RefreshToken(c *gin.Context) {
	authHeader := c.GetHeader("Authorization")
	if authHeader == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Authorization header required"})
		return
	}

	tokenString := authHeader[7:] // Remove "Bearer "
	newToken, err := auth.RefreshToken(tokenString)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"token": newToken,
		},
	})
}

// RegisterRoutes registers auth routes
func (h *AuthHandler) RegisterRoutes(r *gin.RouterGroup) {
	auth := r.Group("/auth")
	{
		auth.GET("/login/:provider", h.GetLoginURL)
		auth.POST("/callback/:provider", h.HandleCallback)
		auth.POST("/logout", middleware.AuthMiddleware(), h.Logout)
		auth.GET("/me", middleware.AuthMiddleware(), h.GetCurrentUser)
		auth.POST("/refresh", h.RefreshToken)
	}
}
