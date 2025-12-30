package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// Base model with UUID
type BaseModel struct {
	ID        uuid.UUID      `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	CreatedAt time.Time      `json:"createdAt"`
	UpdatedAt time.Time      `json:"updatedAt"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

// Campus - วิทยาเขต
type Campus struct {
	BaseModel
	Name       string     `gorm:"size:255;not null" json:"name"`
	Code       string     `gorm:"size:50;uniqueIndex;not null" json:"code"`
	Faculties  []Faculty  `gorm:"foreignKey:CampusID" json:"faculties,omitempty"`
}

// Faculty - คณะ
type Faculty struct {
	BaseModel
	CampusID    uuid.UUID    `gorm:"type:uuid;not null" json:"campusId"`
	Campus      *Campus      `gorm:"foreignKey:CampusID" json:"campus,omitempty"`
	Name        string       `gorm:"size:255;not null" json:"name"`
	Code        string       `gorm:"size:50;not null" json:"code"`
	Departments []Department `gorm:"foreignKey:FacultyID" json:"departments,omitempty"`
}

// Department - ภาควิชา
type Department struct {
	BaseModel
	FacultyID uuid.UUID `gorm:"type:uuid;not null" json:"facultyId"`
	Faculty   *Faculty  `gorm:"foreignKey:FacultyID" json:"faculty,omitempty"`
	Name      string    `gorm:"size:255;not null" json:"name"`
	Code      string    `gorm:"size:50;not null" json:"code"`
}

// User - ผู้ใช้
type User struct {
	BaseModel
	Email         string      `gorm:"size:255;uniqueIndex;not null" json:"email"`
	StudentID     *string     `gorm:"size:20" json:"studentId,omitempty"`
	FirstName     string      `gorm:"size:255;not null" json:"firstName"`
	LastName      string      `gorm:"size:255;not null" json:"lastName"`
	CampusID      *uuid.UUID  `gorm:"type:uuid" json:"campusId,omitempty"`
	Campus        *Campus     `gorm:"foreignKey:CampusID" json:"campus,omitempty"`
	FacultyID     *uuid.UUID  `gorm:"type:uuid" json:"facultyId,omitempty"`
	Faculty       *Faculty    `gorm:"foreignKey:FacultyID" json:"faculty,omitempty"`
	DepartmentID  *uuid.UUID  `gorm:"type:uuid" json:"departmentId,omitempty"`
	Department    *Department `gorm:"foreignKey:DepartmentID" json:"department,omitempty"`
	OAuthProvider *string     `gorm:"size:50" json:"-"`
	OAuthID       *string     `gorm:"size:255" json:"-"`
	AvatarURL     *string     `gorm:"type:text" json:"avatarUrl,omitempty"`
	IsActive      bool        `gorm:"default:true" json:"isActive"`
	Roles         []UserRole  `gorm:"foreignKey:UserID" json:"roles,omitempty"`
}

// Role - บทบาท
type Role struct {
	BaseModel
	Name        string  `gorm:"size:100;not null" json:"name"`
	Code        string  `gorm:"size:50;uniqueIndex;not null" json:"code"`
	Description string `gorm:"type:text" json:"description,omitempty"`
	Permissions string  `gorm:"type:jsonb;default:'[]'" json:"permissions"`
}

// UserRole - ความสัมพันธ์ผู้ใช้-บทบาท
type UserRole struct {
	BaseModel
	UserID       uuid.UUID   `gorm:"type:uuid;not null" json:"userId"`
	User         *User       `gorm:"foreignKey:UserID" json:"user,omitempty"`
	RoleID       uuid.UUID   `gorm:"type:uuid;not null" json:"roleId"`
	Role         *Role       `gorm:"foreignKey:RoleID" json:"role,omitempty"`
	CampusID     *uuid.UUID  `gorm:"type:uuid" json:"campusId,omitempty"`
	Campus       *Campus     `gorm:"foreignKey:CampusID" json:"campus,omitempty"`
	FacultyID    *uuid.UUID  `gorm:"type:uuid" json:"facultyId,omitempty"`
	Faculty      *Faculty    `gorm:"foreignKey:FacultyID" json:"faculty,omitempty"`
	DepartmentID *uuid.UUID  `gorm:"type:uuid" json:"departmentId,omitempty"`
	Department   *Department `gorm:"foreignKey:DepartmentID" json:"department,omitempty"`
}

// AwardType - ประเภทรางวัล
type AwardType struct {
	BaseModel
	Name              string `gorm:"size:255;not null" json:"name"`
	Code              string `gorm:"size:50;uniqueIndex;not null" json:"code"`
	Description       string `gorm:"type:text" json:"description,omitempty"`
	FormSchema        string `gorm:"type:jsonb;default:'[]'" json:"formSchema"`
	RequiredDocuments string `gorm:"type:jsonb;default:'[]'" json:"requiredDocuments"`
	IsActive          bool   `gorm:"default:true" json:"isActive"`
}

// ApplicationRound - รอบการสมัคร
type ApplicationRound struct {
	BaseModel
	CampusID     uuid.UUID  `gorm:"type:uuid;not null" json:"campusId"`
	Campus       *Campus    `gorm:"foreignKey:CampusID" json:"campus,omitempty"`
	AcademicYear int        `gorm:"not null" json:"academicYear"`
	Semester     string     `gorm:"size:20;not null" json:"semester"` // first, second
	Name         string     `gorm:"size:255;not null" json:"name"`
	StartDate    time.Time  `gorm:"not null" json:"startDate"`
	EndDate      time.Time  `gorm:"not null" json:"endDate"`
	Status       string     `gorm:"size:50;default:'draft'" json:"status"` // draft, open, closed, completed
	CreatedBy    uuid.UUID  `gorm:"type:uuid" json:"createdBy"`
	Creator      *User      `gorm:"foreignKey:CreatedBy" json:"creator,omitempty"`
}

// Application - ใบสมัคร
type Application struct {
	BaseModel
	RoundID     uuid.UUID             `gorm:"type:uuid;not null" json:"roundId"`
	Round       *ApplicationRound     `gorm:"foreignKey:RoundID" json:"round,omitempty"`
	UserID      uuid.UUID             `gorm:"type:uuid;not null" json:"userId"`
	User        *User                 `gorm:"foreignKey:UserID" json:"user,omitempty"`
	AwardTypeID uuid.UUID             `gorm:"type:uuid;not null" json:"awardTypeId"`
	AwardType   *AwardType            `gorm:"foreignKey:AwardTypeID" json:"awardType,omitempty"`
	FormData    string                `gorm:"type:jsonb;default:'{}'" json:"formData"`
	Status      string                `gorm:"size:50;default:'draft'" json:"status"`
	CurrentStep string                `gorm:"size:50;default:'draft'" json:"currentStep"`
	SubmittedAt *time.Time            `json:"submittedAt,omitempty"`
	Documents   []ApplicationDocument `gorm:"foreignKey:ApplicationID" json:"documents,omitempty"`
	ApprovalLogs []ApprovalLog        `gorm:"foreignKey:ApplicationID" json:"approvalLogs,omitempty"`
	Votes       []CommitteeVote       `gorm:"foreignKey:ApplicationID" json:"votes,omitempty"`
}

// ApplicationDocument - เอกสารประกอบ
type ApplicationDocument struct {
	BaseModel
	ApplicationID uuid.UUID `gorm:"type:uuid;not null" json:"applicationId"`
	DocumentType  string    `gorm:"size:100;not null" json:"documentType"`
	FileName      string    `gorm:"size:255;not null" json:"fileName"`
	FilePath      string    `gorm:"type:text;not null" json:"filePath"`
	FileSize      int64     `json:"fileSize"`
	MimeType      string    `gorm:"size:100" json:"mimeType"`
	Version       int       `gorm:"default:1" json:"version"`
	UploadedAt    time.Time `gorm:"default:CURRENT_TIMESTAMP" json:"uploadedAt"`
}

// ApprovalLog - ประวัติการอนุมัติ
type ApprovalLog struct {
	BaseModel
	ApplicationID uuid.UUID `gorm:"type:uuid;not null" json:"applicationId"`
	ApproverID    uuid.UUID `gorm:"type:uuid;not null" json:"approverId"`
	Approver      *User     `gorm:"foreignKey:ApproverID" json:"approver,omitempty"`
	Step          string    `gorm:"size:50;not null" json:"step"`
	Action        string    `gorm:"size:50;not null" json:"action"` // approved, rejected, returned
	Comment       *string   `gorm:"type:text" json:"comment,omitempty"`
}

// CommitteeAssignment - การกำหนดคณะกรรมการ
type CommitteeAssignment struct {
	BaseModel
	RoundID uuid.UUID `gorm:"type:uuid;not null" json:"roundId"`
	Round   *ApplicationRound `gorm:"foreignKey:RoundID" json:"round,omitempty"`
	UserID  uuid.UUID `gorm:"type:uuid;not null" json:"userId"`
	User    *User     `gorm:"foreignKey:UserID" json:"user,omitempty"`
	IsChair bool      `gorm:"default:false" json:"isChair"`
}

// CommitteeVote - การโหวต
type CommitteeVote struct {
	BaseModel
	ApplicationID uuid.UUID `gorm:"type:uuid;not null" json:"applicationId"`
	CommitteeID   uuid.UUID `gorm:"type:uuid;not null" json:"committeeId"`
	Committee     *User     `gorm:"foreignKey:CommitteeID" json:"committee,omitempty"`
	Vote          string    `gorm:"size:20;not null" json:"vote"` // approve, reject
	Comment       *string   `gorm:"type:text" json:"comment,omitempty"`
	VotedAt       time.Time `gorm:"default:CURRENT_TIMESTAMP" json:"votedAt"`
}

// Notification - การแจ้งเตือน
type Notification struct {
	BaseModel
	UserID  uuid.UUID `gorm:"type:uuid;not null" json:"userId"`
	User    *User     `gorm:"foreignKey:UserID" json:"user,omitempty"`
	Title   string    `gorm:"size:255;not null" json:"title"`
	Message string    `gorm:"type:text;not null" json:"message"`
	Type    string    `gorm:"size:50" json:"type"` // info, success, warning, error
	Link    *string   `gorm:"type:text" json:"link,omitempty"`
	IsRead  bool      `gorm:"default:false" json:"isRead"`
}

// AuditLog - บันทึกการใช้งาน
type AuditLog struct {
	BaseModel
	UserID     *uuid.UUID `gorm:"type:uuid" json:"userId,omitempty"`
	User       *User      `gorm:"foreignKey:UserID" json:"user,omitempty"`
	Action     string     `gorm:"size:100;not null" json:"action"`
	EntityType string     `gorm:"size:100" json:"entityType,omitempty"`
	EntityID   *uuid.UUID `gorm:"type:uuid" json:"entityId,omitempty"`
	OldData    *string    `gorm:"type:jsonb" json:"oldData,omitempty"`
	NewData    *string    `gorm:"type:jsonb" json:"newData,omitempty"`
	IPAddress  *string    `gorm:"size:45" json:"ipAddress,omitempty"`
	UserAgent  *string    `gorm:"type:text" json:"userAgent,omitempty"`
}

// TableName overrides
func (Campus) TableName() string              { return "campuses" }
func (Faculty) TableName() string             { return "faculties" }
func (Department) TableName() string          { return "departments" }
func (User) TableName() string                { return "users" }
func (Role) TableName() string                { return "roles" }
func (UserRole) TableName() string            { return "user_roles" }
func (AwardType) TableName() string           { return "award_types" }
func (ApplicationRound) TableName() string    { return "application_rounds" }
func (Application) TableName() string         { return "applications" }
func (ApplicationDocument) TableName() string { return "application_documents" }
func (ApprovalLog) TableName() string         { return "approval_logs" }
func (CommitteeAssignment) TableName() string { return "committee_assignments" }
func (CommitteeVote) TableName() string       { return "committee_votes" }
func (Notification) TableName() string        { return "notifications" }
func (AuditLog) TableName() string            { return "audit_logs" }
