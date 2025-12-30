# ระบบนิสิตดีเด่น (Nisit Deeden)

ระบบสมัครและพิจารณานิสิตดีเด่น มหาวิทยาลัยเกษตรศาสตร์

## ภาพรวมระบบ

ระบบนิสิตดีเด่นเป็นแพลตฟอร์มดิจิทัลสำหรับการจัดการกระบวนการสมัครและพิจารณารางวัลนิสิตดีเด่นของมหาวิทยาลัยเกษตรศาสตร์ ครอบคลุมทุกวิทยาเขต

### คุณสมบัติหลัก

- **ระบบสมัครออนไลน์** - นิสิตสามารถสมัครรางวัลนิสิตดีเด่น 3 ประเภท
- **Workflow อนุมัติ** - ระบบอนุมัติตามสายบังคับบัญชา 8 ขั้นตอน
- **ระบบโหวตคณะกรรมการ** - คณะกรรมการโหวตและลงนามรับรองแบบดิจิทัล
- **Multi-campus** - รองรับทุกวิทยาเขตของ มก.
- **รายงานและสถิติ** - Dashboard และรายงานแบบ Real-time

## เทคโนโลยีที่ใช้

### Frontend
- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **UI Library:** React 18
- **Styling:** TailwindCSS
- **State Management:** Zustand
- **HTTP Client:** Axios
- **Icons:** Lucide React

### Backend
- **Language:** Go (Golang) 1.21
- **Framework:** Gin
- **ORM:** GORM
- **Database:** PostgreSQL (Neon)
- **Authentication:** JWT + OAuth 2.0

## โครงสร้างโปรเจค

```
nisit-deeden/
├── frontend/                 # Next.js Frontend
│   ├── src/
│   │   ├── app/             # App Router pages
│   │   ├── components/      # React components
│   │   ├── lib/             # Utilities & API
│   │   └── types/           # TypeScript types
│   └── package.json
│
├── backend/                  # Go Backend
│   ├── cmd/
│   │   └── server/          # Main entry point
│   ├── internal/
│   │   ├── config/          # Configuration
│   │   ├── database/        # Database connection
│   │   ├── handlers/        # HTTP handlers
│   │   ├── middleware/      # Middlewares
│   │   ├── models/          # Data models
│   │   └── services/        # Business logic
│   └── pkg/
│       └── auth/            # Auth utilities
│
└── docs/                     # Documentation
```

## การติดตั้ง

### ความต้องการ

- Node.js 18+
- Go 1.21+
- PostgreSQL (หรือ Neon account)

### Frontend

```bash
cd frontend
pnpm install
cp .env.example .env.local
# แก้ไข .env.local ตามต้องการ
pnpm dev
```

### Backend

```bash
cd backend
go mod download
cp .env.example .env
# แก้ไข .env ตามต้องการ
go run cmd/server/main.go
```

## Environment Variables

### Frontend (.env.local)

```env
NEXT_PUBLIC_API_URL=http://localhost:8080/api
NEXT_PUBLIC_APP_NAME=ระบบนิสิตดีเด่น
```

### Backend (.env)

```env
# Server
SERVER_PORT=8080
ENV=development

# Database
DATABASE_URL=postgresql://user:pass@host/db?sslmode=require

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRATION=24

# OAuth
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
KU_CLIENT_ID=xxx
KU_CLIENT_SECRET=xxx

# Frontend URL
FRONTEND_URL=http://localhost:3000
```

## บทบาทผู้ใช้

| บทบาท | รหัส | สิทธิ์ |
|-------|------|--------|
| นิสิต | student | สมัครรางวัล, ดูสถานะ |
| หัวหน้าภาควิชา | department_head | อนุมัติขั้นที่ 1 |
| รองคณบดี | vice_dean | อนุมัติขั้นที่ 2 |
| คณบดี | dean | อนุมัติขั้นที่ 3 |
| กองพัฒนานิสิต | student_affairs | อนุมัติขั้นที่ 4, จัดการระบบ |
| คณะกรรมการ | committee | โหวต |
| ประธานคณะกรรมการ | committee_chair | โหวต, ลงนามรับรอง |
| อธิการบดี | president | อนุมัติขั้นสุดท้าย |
| ผู้ดูแลระบบ | admin | จัดการทุกอย่าง |

## ประเภทรางวัล

1. **ด้านกิจกรรมเสริมหลักสูตร** (extracurricular)
2. **ด้านความคิดสร้างสรรค์และนวัตกรรม** (innovation)
3. **ด้านความประพฤติดี** (good_conduct)

## Workflow การอนุมัติ

```
นิสิตส่งใบสมัคร
    ↓
หัวหน้าภาควิชา
    ↓
รองคณบดี
    ↓
คณบดี
    ↓
กองพัฒนานิสิต
    ↓
คณะกรรมการ (โหวต)
    ↓
ประธานคณะกรรมการ (ลงนาม)
    ↓
อธิการบดี
    ↓
ประกาศผล
```

## API Endpoints

### Authentication
- `GET /api/auth/login/:provider` - OAuth login URL
- `GET /api/auth/callback/:provider` - OAuth callback
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout

### Applications
- `GET /api/applications` - List applications
- `GET /api/applications/:id` - Get application
- `POST /api/applications` - Create application
- `PUT /api/applications/:id` - Update application
- `POST /api/applications/:id/submit` - Submit application
- `DELETE /api/applications/:id` - Delete application

### Approvals
- `GET /api/approvals` - List pending approvals
- `POST /api/approvals/:id/approve` - Approve
- `POST /api/approvals/:id/reject` - Reject
- `POST /api/approvals/:id/return` - Return for revision

### Committee
- `GET /api/committee/applications` - List for voting
- `POST /api/committee/vote` - Submit vote
- `POST /api/committee/endorse/:id` - Endorse (chair only)

### Admin
- `GET /api/admin/users` - List users
- `PUT /api/admin/users/:id` - Update user
- `GET /api/admin/rounds` - List rounds
- `POST /api/admin/rounds` - Create round
- `GET /api/reports/stats` - Get statistics

## การ Deploy

### Frontend (Vercel)

```bash
vercel --prod
```

### Backend (Docker)

```bash
docker build -t nisit-deeden-api .
docker run -p 8080:8080 --env-file .env nisit-deeden-api
```

## การพัฒนาเพิ่มเติม

### TODO
- [ ] Email notifications (SMTP)
- [ ] Line notifications
- [ ] PDF certificate generation
- [ ] Excel export
- [ ] Mobile app (React Native)
- [ ] Audit logging
- [ ] Rate limiting
- [ ] API documentation (Swagger)

## License

MIT License - Kasetsart University

## ติดต่อ

- **ทีมพัฒนา:** กองพัฒนานิสิต มหาวิทยาลัยเกษตรศาสตร์
- **Email:** student.affairs@ku.ac.th
