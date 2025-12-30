package main

import (
	"fmt"
	"log"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/ku-nisit-deeden/backend/internal/config"
	"github.com/ku-nisit-deeden/backend/internal/database"
	"github.com/ku-nisit-deeden/backend/internal/handlers"
	"github.com/ku-nisit-deeden/backend/internal/middleware"
)

func main() {
	// Load configuration
	if err := config.Load(); err != nil {
		log.Fatalf("Failed to load config: %v", err)
	}

	// Connect to database
	if err := database.Connect(); err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer database.Close()

	// Run migrations
	if err := database.Migrate(); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	// Seed database
	if err := database.Seed(); err != nil {
		log.Printf("Warning: Failed to seed database: %v", err)
	}

	// Create upload directory
	if err := os.MkdirAll(config.AppConfig.StoragePath, 0755); err != nil {
		log.Printf("Warning: Failed to create upload directory: %v", err)
	}

	// Set Gin mode
	if config.AppConfig.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	// Create router
	r := gin.Default()

	// Middleware
	r.Use(middleware.CORSMiddleware())

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"status":  "healthy",
			"service": "nisit-deeden-api",
		})
	})

	// API routes
	api := r.Group("/api")
	{
		// Register handlers
		authHandler := handlers.NewAuthHandler()
		authHandler.RegisterRoutes(api)

		applicationHandler := handlers.NewApplicationHandler()
		applicationHandler.RegisterRoutes(api)

		approvalHandler := handlers.NewApprovalHandler()
		approvalHandler.RegisterRoutes(api)

		committeeHandler := handlers.NewCommitteeHandler()
		committeeHandler.RegisterRoutes(api)

		adminHandler := handlers.NewAdminHandler()
		adminHandler.RegisterRoutes(api)
	}

	// Serve uploaded files
	r.Static("/uploads", config.AppConfig.StoragePath)

	// Start server
	addr := fmt.Sprintf("%s:%s", config.AppConfig.ServerHost, config.AppConfig.ServerPort)
	log.Printf("Server starting on %s", addr)
	if err := r.Run(addr); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
