package config

import (
	"os"
	"strconv"

	"github.com/joho/godotenv"
)

type Config struct {
	// Server
	ServerPort string
	ServerHost string
	Env        string

	// Database (Neon)
	DatabaseURL string

	// JWT
	JWTSecret     string
	JWTExpiration int // hours

	// OAuth
	GoogleClientID     string
	GoogleClientSecret string
	GoogleRedirectURL  string

	KUClientID     string
	KUClientSecret string
	KURedirectURL  string
	KUAuthURL      string
	KUTokenURL     string
	KUUserInfoURL  string

	// Storage
	StorageType      string // local, s3
	StoragePath      string
	S3Bucket         string
	S3Region         string
	S3AccessKey      string
	S3SecretKey      string
	S3Endpoint       string

	// Frontend
	FrontendURL string

	// Email
	SMTPHost     string
	SMTPPort     int
	SMTPUser     string
	SMTPPassword string
	SMTPFrom     string
}

var AppConfig *Config

func Load() error {
	// Load .env file if exists
	godotenv.Load()

	AppConfig = &Config{
		// Server
		ServerPort: getEnv("SERVER_PORT", "8080"),
		ServerHost: getEnv("SERVER_HOST", "0.0.0.0"),
		Env:        getEnv("ENV", "development"),

		// Database
		DatabaseURL: getEnv("DATABASE_URL", ""),

		// JWT
		JWTSecret:     getEnv("JWT_SECRET", "your-secret-key-change-in-production"),
		JWTExpiration: getEnvInt("JWT_EXPIRATION", 24),

		// OAuth - Google
		GoogleClientID:     getEnv("GOOGLE_CLIENT_ID", ""),
		GoogleClientSecret: getEnv("GOOGLE_CLIENT_SECRET", ""),
		GoogleRedirectURL:  getEnv("GOOGLE_REDIRECT_URL", "http://localhost:8080/api/auth/callback/google"),

		// OAuth - KU All Login
		KUClientID:     getEnv("KU_CLIENT_ID", ""),
		KUClientSecret: getEnv("KU_CLIENT_SECRET", ""),
		KURedirectURL:  getEnv("KU_REDIRECT_URL", "http://localhost:8080/api/auth/callback/ku"),
		KUAuthURL:      getEnv("KU_AUTH_URL", "https://login.ku.ac.th/oauth2/authorize"),
		KUTokenURL:     getEnv("KU_TOKEN_URL", "https://login.ku.ac.th/oauth2/token"),
		KUUserInfoURL:  getEnv("KU_USERINFO_URL", "https://login.ku.ac.th/oauth2/userinfo"),

		// Storage
		StorageType:  getEnv("STORAGE_TYPE", "local"),
		StoragePath:  getEnv("STORAGE_PATH", "./uploads"),
		S3Bucket:     getEnv("S3_BUCKET", ""),
		S3Region:     getEnv("S3_REGION", ""),
		S3AccessKey:  getEnv("S3_ACCESS_KEY", ""),
		S3SecretKey:  getEnv("S3_SECRET_KEY", ""),
		S3Endpoint:   getEnv("S3_ENDPOINT", ""),

		// Frontend
		FrontendURL: getEnv("FRONTEND_URL", "http://localhost:3000"),

		// Email
		SMTPHost:     getEnv("SMTP_HOST", ""),
		SMTPPort:     getEnvInt("SMTP_PORT", 587),
		SMTPUser:     getEnv("SMTP_USER", ""),
		SMTPPassword: getEnv("SMTP_PASSWORD", ""),
		SMTPFrom:     getEnv("SMTP_FROM", "noreply@ku.ac.th"),
	}

	return nil
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}

func getEnvInt(key string, defaultValue int) int {
	if value := os.Getenv(key); value != "" {
		if intVal, err := strconv.Atoi(value); err == nil {
			return intVal
		}
	}
	return defaultValue
}
