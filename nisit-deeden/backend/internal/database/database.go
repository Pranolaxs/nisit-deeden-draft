package database

import (
	"fmt"
	"log"
	"time"

	"github.com/ku-nisit-deeden/backend/internal/config"
	"github.com/ku-nisit-deeden/backend/internal/models"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

var DB *gorm.DB

func Connect() error {
	var err error

	dsn := config.AppConfig.DatabaseURL
	if dsn == "" {
		return fmt.Errorf("DATABASE_URL is not set")
	}

	// Configure GORM logger
	logLevel := logger.Silent
	if config.AppConfig.Env == "development" {
		logLevel = logger.Info
	}

	DB, err = gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logLevel),
	})
	if err != nil {
		return fmt.Errorf("failed to connect to database: %w", err)
	}

	// Get underlying SQL DB
	sqlDB, err := DB.DB()
	if err != nil {
		return fmt.Errorf("failed to get database instance: %w", err)
	}

	// Configure connection pool
	sqlDB.SetMaxIdleConns(10)
	sqlDB.SetMaxOpenConns(100)
	sqlDB.SetConnMaxLifetime(time.Hour)

	log.Println("Database connected successfully")
	return nil
}

func Migrate() error {
	log.Println("Running database migrations...")

	err := DB.AutoMigrate(
		&models.Campus{},
		&models.Faculty{},
		&models.Department{},
		&models.User{},
		&models.Role{},
		&models.UserRole{},
		&models.AwardType{},
		&models.ApplicationRound{},
		&models.Application{},
		&models.ApplicationDocument{},
		&models.ApprovalLog{},
		&models.CommitteeAssignment{},
		&models.CommitteeVote{},
		&models.Notification{},
		&models.AuditLog{},
	)
	if err != nil {
		return fmt.Errorf("failed to migrate database: %w", err)
	}

	log.Println("Database migrations completed")
	return nil
}

func Seed() error {
	log.Println("Seeding database...")

	// Seed default roles
	roles := []models.Role{
		{Code: "student", Name: "นิสิต", Description: "นิสิตที่สมัครรางวัลนิสิตดีเด่น"},
		{Code: "department_head", Name: "หัวหน้าภาควิชา", Description: "หัวหน้าภาควิชาที่พิจารณาใบสมัคร"},
		{Code: "vice_dean", Name: "รองคณบดี", Description: "รองคณบดีที่พิจารณาใบสมัคร"},
		{Code: "dean", Name: "คณบดี", Description: "คณบดีที่พิจารณาใบสมัคร"},
		{Code: "student_affairs", Name: "เจ้าหน้าที่กองพัฒนานิสิต", Description: "เจ้าหน้าที่ตรวจสอบและจัดการใบสมัคร"},
		{Code: "committee", Name: "คณะกรรมการนิสิตดีเด่น", Description: "คณะกรรมการที่โหวตพิจารณา"},
		{Code: "committee_chair", Name: "ประธานคณะกรรมการ", Description: "ประธานคณะกรรมการที่ลงนามรับรอง"},
		{Code: "president", Name: "อธิการบดี/ผู้แทน", Description: "อธิการบดีหรือผู้แทนที่ลงนามประกาศ"},
		{Code: "admin", Name: "System Admin", Description: "ผู้ดูแลระบบ"},
	}

	for _, role := range roles {
		var existing models.Role
		if err := DB.Where("code = ?", role.Code).First(&existing).Error; err != nil {
			if err := DB.Create(&role).Error; err != nil {
				log.Printf("Failed to create role %s: %v", role.Code, err)
			}
		}
	}

	// Seed default award types
	awardTypes := []models.AwardType{
		{
			Code:        "extracurricular",
			Name:        "ด้านกิจกรรมเสริมหลักสูตร",
			Description: "รางวัลสำหรับนิสิตที่มีผลงานด้านกิจกรรมเสริมหลักสูตร เช่น กิจกรรมนิสิต ชมรม องค์กรนิสิต",
			FormSchema:  `[{"name":"activityHours","label":"จำนวนชั่วโมงกิจกรรม","type":"number","required":true},{"name":"achievements","label":"ผลงานและความสำเร็จ","type":"textarea","required":true}]`,
			RequiredDocuments: `["ใบรับรองชั่วโมงกิจกรรม","หลักฐานการเข้าร่วมกิจกรรม"]`,
			IsActive:    true,
		},
		{
			Code:        "innovation",
			Name:        "ด้านความคิดสร้างสรรค์และนวัตกรรม",
			Description: "รางวัลสำหรับนิสิตที่มีผลงานด้านความคิดสร้างสรรค์และนวัตกรรม เช่น สิ่งประดิษฐ์ งานวิจัย",
			FormSchema:  `[{"name":"projectTitle","label":"ชื่อโครงการ/ผลงาน","type":"text","required":true},{"name":"projectDescription","label":"รายละเอียดโครงการ","type":"textarea","required":true}]`,
			RequiredDocuments: `["เอกสารรายละเอียดผลงาน","หลักฐานการได้รับรางวัล/การตีพิมพ์"]`,
			IsActive:    true,
		},
		{
			Code:        "good_conduct",
			Name:        "ด้านความประพฤติดี",
			Description: "รางวัลสำหรับนิสิตที่มีความประพฤติดี มีจิตอาสา ช่วยเหลือสังคม",
			FormSchema:  `[{"name":"achievements","label":"ผลงานด้านความประพฤติดี","type":"textarea","required":true}]`,
			RequiredDocuments: `["หนังสือรับรองความประพฤติ","หลักฐานการทำกิจกรรมจิตอาสา"]`,
			IsActive:    true,
		},
	}

	for _, awardType := range awardTypes {
		var existing models.AwardType
		if err := DB.Where("code = ?", awardType.Code).First(&existing).Error; err != nil {
			if err := DB.Create(&awardType).Error; err != nil {
				log.Printf("Failed to create award type %s: %v", awardType.Code, err)
			}
		}
	}

	// Seed default campuses
	campuses := []models.Campus{
		{Code: "bangkhen", Name: "วิทยาเขตบางเขน"},
		{Code: "kamphaengsaen", Name: "วิทยาเขตกำแพงแสน"},
		{Code: "sriracha", Name: "วิทยาเขตศรีราชา"},
		{Code: "sakon", Name: "วิทยาเขตเฉลิมพระเกียรติ จังหวัดสกลนคร"},
	}

	for _, campus := range campuses {
		var existing models.Campus
		if err := DB.Where("code = ?", campus.Code).First(&existing).Error; err != nil {
			if err := DB.Create(&campus).Error; err != nil {
				log.Printf("Failed to create campus %s: %v", campus.Code, err)
			}
		}
	}

	log.Println("Database seeding completed")
	return nil
}

func Close() error {
	sqlDB, err := DB.DB()
	if err != nil {
		return err
	}
	return sqlDB.Close()
}
