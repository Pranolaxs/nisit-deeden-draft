package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/ku-nisit-deeden/backend/internal/database"
	"github.com/ku-nisit-deeden/backend/internal/models"
	"github.com/ku-nisit-deeden/backend/pkg/auth"
)

type AuthUser struct {
	ID           uuid.UUID
	Email        string
	Roles        []string
	CampusID     *uuid.UUID
	FacultyID    *uuid.UUID
	DepartmentID *uuid.UUID
}

func AuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Authorization header required"})
			c.Abort()
			return
		}

		parts := strings.Split(authHeader, " ")
		if len(parts) != 2 || parts[0] != "Bearer" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid authorization header format"})
			c.Abort()
			return
		}

		claims, err := auth.ValidateToken(parts[1])
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
			c.Abort()
			return
		}

		// Get user from database
		var user models.User
		if err := database.DB.Preload("Roles.Role").First(&user, "id = ?", claims.UserID).Error; err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "User not found"})
			c.Abort()
			return
		}

		if !user.IsActive {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "User is inactive"})
			c.Abort()
			return
		}

		// Extract roles
		roles := make([]string, len(user.Roles))
		for i, ur := range user.Roles {
			roles[i] = ur.Role.Code
		}

		// Set user in context
		authUser := AuthUser{
			ID:           user.ID,
			Email:        user.Email,
			Roles:        roles,
			CampusID:     user.CampusID,
			FacultyID:    user.FacultyID,
			DepartmentID: user.DepartmentID,
		}
		c.Set("user", authUser)
		c.Next()
	}
}

func RequireRoles(roles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		user, exists := c.Get("user")
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
			c.Abort()
			return
		}

		authUser := user.(AuthUser)
		hasRole := false
		for _, requiredRole := range roles {
			for _, userRole := range authUser.Roles {
				if userRole == requiredRole {
					hasRole = true
					break
				}
			}
			if hasRole {
				break
			}
		}

		if !hasRole {
			c.JSON(http.StatusForbidden, gin.H{"error": "Insufficient permissions"})
			c.Abort()
			return
		}

		c.Next()
	}
}

func GetAuthUser(c *gin.Context) *AuthUser {
	user, exists := c.Get("user")
	if !exists {
		return nil
	}
	authUser := user.(AuthUser)
	return &authUser
}
