package services

import (
	"fmt"
	"log"

	"github.com/google/uuid"
	"github.com/ku-nisit-deeden/backend/internal/database"
	"github.com/ku-nisit-deeden/backend/internal/models"
)

type NotificationService struct{}

func NewNotificationService() *NotificationService {
	return &NotificationService{}
}

// NotifyApplicationSubmitted notifies approvers when an application is submitted
func (s *NotificationService) NotifyApplicationSubmitted(application *models.Application) error {
	// Find department head for the applicant's department
	var departmentHeads []models.User
	database.DB.Joins("JOIN user_roles ON users.id = user_roles.user_id").
		Joins("JOIN roles ON user_roles.role_id = roles.id").
		Where("roles.code = ? AND users.department_id = ?", "department_head", application.User.DepartmentID).
		Find(&departmentHeads)

	for _, dh := range departmentHeads {
		notification := models.Notification{
			UserID:  dh.ID,
			Title:   "ใบสมัครใหม่รอการพิจารณา",
			Message: fmt.Sprintf("นิสิต %s %s ได้ส่งใบสมัครนิสิตดีเด่นรอการพิจารณา", application.User.FirstName, application.User.LastName),
			Type:    "info",
			Link:    stringPtr(fmt.Sprintf("/approvals?applicationId=%s", application.ID)),
		}
		if err := database.DB.Create(&notification).Error; err != nil {
			log.Printf("Failed to create notification: %v", err)
		}
	}

	return nil
}

// NotifyApplicationApproved notifies the applicant and next approver
func (s *NotificationService) NotifyApplicationApproved(application *models.Application, step string, approverName string) error {
	// Notify applicant
	notification := models.Notification{
		UserID:  application.UserID,
		Title:   "ใบสมัครได้รับการเห็นชอบ",
		Message: fmt.Sprintf("ใบสมัครของคุณได้รับการเห็นชอบจาก%s", getStepName(step)),
		Type:    "success",
		Link:    stringPtr(fmt.Sprintf("/applications/%s", application.ID)),
	}
	if err := database.DB.Create(&notification).Error; err != nil {
		log.Printf("Failed to create notification: %v", err)
	}

	// Notify next approver based on current step
	s.notifyNextApprover(application)

	return nil
}

// NotifyApplicationRejected notifies the applicant
func (s *NotificationService) NotifyApplicationRejected(application *models.Application, step string, reason string) error {
	notification := models.Notification{
		UserID:  application.UserID,
		Title:   "ใบสมัครไม่ได้รับการเห็นชอบ",
		Message: fmt.Sprintf("ใบสมัครของคุณไม่ได้รับการเห็นชอบจาก%s เหตุผล: %s", getStepName(step), reason),
		Type:    "error",
		Link:    stringPtr(fmt.Sprintf("/applications/%s", application.ID)),
	}
	return database.DB.Create(&notification).Error
}

// NotifyApplicationReturned notifies the applicant
func (s *NotificationService) NotifyApplicationReturned(application *models.Application, step string, reason string) error {
	notification := models.Notification{
		UserID:  application.UserID,
		Title:   "ใบสมัครถูกส่งกลับเพื่อแก้ไข",
		Message: fmt.Sprintf("ใบสมัครของคุณถูกส่งกลับจาก%s เพื่อแก้ไข: %s", getStepName(step), reason),
		Type:    "warning",
		Link:    stringPtr(fmt.Sprintf("/applications/%s/edit", application.ID)),
	}
	return database.DB.Create(&notification).Error
}

// NotifyCommitteeVotingOpen notifies committee members
func (s *NotificationService) NotifyCommitteeVotingOpen(roundID uuid.UUID) error {
	// Find committee members for this round
	var assignments []models.CommitteeAssignment
	database.DB.Where("round_id = ?", roundID).Find(&assignments)

	for _, assignment := range assignments {
		notification := models.Notification{
			UserID:  assignment.UserID,
			Title:   "เปิดการโหวตนิสิตดีเด่น",
			Message: "มีใบสมัครนิสิตดีเด่นรอการโหวตจากคณะกรรมการ",
			Type:    "info",
			Link:    stringPtr("/committee"),
		}
		if err := database.DB.Create(&notification).Error; err != nil {
			log.Printf("Failed to create notification: %v", err)
		}
	}

	return nil
}

// NotifyCommitteeVoteComplete notifies chair when voting is complete
func (s *NotificationService) NotifyCommitteeVoteComplete(application *models.Application) error {
	// Find committee chair
	var chairAssignment models.CommitteeAssignment
	if err := database.DB.Where("round_id = ? AND is_chair = ?", application.RoundID, true).First(&chairAssignment).Error; err != nil {
		return err
	}

	notification := models.Notification{
		UserID:  chairAssignment.UserID,
		Title:   "การโหวตเสร็จสิ้น",
		Message: fmt.Sprintf("การโหวตใบสมัครของ %s %s เสร็จสิ้นแล้ว รอการลงนามรับรอง", application.User.FirstName, application.User.LastName),
		Type:    "info",
		Link:    stringPtr(fmt.Sprintf("/committee?applicationId=%s", application.ID)),
	}
	return database.DB.Create(&notification).Error
}

// NotifyFinalApproval notifies the applicant of final result
func (s *NotificationService) NotifyFinalApproval(application *models.Application, approved bool) error {
	var title, message, notifType string
	if approved {
		title = "ขอแสดงความยินดี! คุณได้รับรางวัลนิสิตดีเด่น"
		message = "ใบสมัครของคุณผ่านการพิจารณาและได้รับรางวัลนิสิตดีเด่น"
		notifType = "success"
	} else {
		title = "ผลการพิจารณานิสิตดีเด่น"
		message = "ใบสมัครของคุณไม่ผ่านการพิจารณาในครั้งนี้"
		notifType = "info"
	}

	notification := models.Notification{
		UserID:  application.UserID,
		Title:   title,
		Message: message,
		Type:    notifType,
		Link:    stringPtr(fmt.Sprintf("/applications/%s", application.ID)),
	}
	return database.DB.Create(&notification).Error
}

// Helper function to notify next approver
func (s *NotificationService) notifyNextApprover(application *models.Application) {
	var users []models.User
	var roleCode string

	switch application.CurrentStep {
	case "vice_dean":
		roleCode = "vice_dean"
		database.DB.Joins("JOIN user_roles ON users.id = user_roles.user_id").
			Joins("JOIN roles ON user_roles.role_id = roles.id").
			Where("roles.code = ? AND users.faculty_id = ?", roleCode, application.User.FacultyID).
			Find(&users)
	case "dean":
		roleCode = "dean"
		database.DB.Joins("JOIN user_roles ON users.id = user_roles.user_id").
			Joins("JOIN roles ON user_roles.role_id = roles.id").
			Where("roles.code = ? AND users.faculty_id = ?", roleCode, application.User.FacultyID).
			Find(&users)
	case "student_affairs":
		roleCode = "student_affairs"
		database.DB.Joins("JOIN user_roles ON users.id = user_roles.user_id").
			Joins("JOIN roles ON user_roles.role_id = roles.id").
			Where("roles.code = ?", roleCode).
			Find(&users)
	case "committee":
		// Notify all committee members
		var assignments []models.CommitteeAssignment
		database.DB.Where("round_id = ?", application.RoundID).Find(&assignments)
		for _, a := range assignments {
			notification := models.Notification{
				UserID:  a.UserID,
				Title:   "ใบสมัครใหม่รอการโหวต",
				Message: fmt.Sprintf("ใบสมัครของ %s %s รอการโหวตจากคณะกรรมการ", application.User.FirstName, application.User.LastName),
				Type:    "info",
				Link:    stringPtr("/committee"),
			}
			database.DB.Create(&notification)
		}
		return
	default:
		return
	}

	for _, user := range users {
		notification := models.Notification{
			UserID:  user.ID,
			Title:   "ใบสมัครรอการพิจารณา",
			Message: fmt.Sprintf("ใบสมัครของ %s %s รอการพิจารณาจากคุณ", application.User.FirstName, application.User.LastName),
			Type:    "info",
			Link:    stringPtr("/approvals"),
		}
		database.DB.Create(&notification)
	}
}

func getStepName(step string) string {
	names := map[string]string{
		"department_head": "หัวหน้าภาควิชา",
		"vice_dean":       "รองคณบดี",
		"dean":            "คณบดี",
		"student_affairs": "กองพัฒนานิสิต",
		"committee":       "คณะกรรมการ",
		"committee_chair": "ประธานคณะกรรมการ",
		"president":       "อธิการบดี",
	}
	if name, ok := names[step]; ok {
		return name
	}
	return step
}

func stringPtr(s string) *string {
	return &s
}
