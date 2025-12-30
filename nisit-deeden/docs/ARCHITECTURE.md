# Nisit Deeden System Architecture

## ภาพรวมระบบ (System Overview)

ระบบนิสิตดีเด่น (Nisit Deeden) เป็นระบบสำหรับจัดการกระบวนการเสนอตนเองเป็นนิสิตดีเด่นของมหาวิทยาลัยเกษตรศาสตร์

## เทคโนโลยีที่ใช้ (Tech Stack)

### Frontend
- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **UI Library:** React 18
- **Styling:** TailwindCSS
- **State Management:** Zustand
- **Form Handling:** React Hook Form + Zod
- **HTTP Client:** Axios

### Backend
- **Language:** Go 1.21+
- **Framework:** Gin (HTTP Router)
- **ORM:** GORM
- **Database:** Neon (PostgreSQL)
- **Authentication:** OAuth 2.0 (Google, KU All Login)
- **File Storage:** S3-compatible (MinIO/AWS S3)

## สถาปัตยกรรมระบบ (System Architecture)

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client Layer                             │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              Next.js Frontend (SSR/CSR)                  │    │
│  │         TypeScript + React + TailwindCSS                 │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                         API Gateway                              │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                    Go Backend (Gin)                      │    │
│  │    ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐   │    │
│  │    │  Auth   │  │  User   │  │ Workflow│  │ Voting  │   │    │
│  │    │ Service │  │ Service │  │ Service │  │ Service │   │    │
│  │    └─────────┘  └─────────┘  └─────────┘  └─────────┘   │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Data Layer                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │    Neon      │  │  File Store  │  │    Redis     │           │
│  │  PostgreSQL  │  │  (S3/MinIO)  │  │   (Cache)    │           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
└─────────────────────────────────────────────────────────────────┘
```

## Database Schema

### Core Tables

#### 1. campuses (วิทยาเขต)
```sql
CREATE TABLE campuses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 2. faculties (คณะ)
```sql
CREATE TABLE faculties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campus_id UUID REFERENCES campuses(id),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(campus_id, code)
);
```

#### 3. departments (ภาควิชา)
```sql
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    faculty_id UUID REFERENCES faculties(id),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(faculty_id, code)
);
```

#### 4. users (ผู้ใช้)
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    student_id VARCHAR(20),
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    campus_id UUID REFERENCES campuses(id),
    faculty_id UUID REFERENCES faculties(id),
    department_id UUID REFERENCES departments(id),
    oauth_provider VARCHAR(50),
    oauth_id VARCHAR(255),
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 5. roles (บทบาท)
```sql
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    permissions JSONB DEFAULT '[]',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Default roles
INSERT INTO roles (name, code) VALUES
    ('นิสิต', 'student'),
    ('หัวหน้าภาควิชา', 'department_head'),
    ('รองคณบดี', 'vice_dean'),
    ('คณบดี', 'dean'),
    ('เจ้าหน้าที่กองพัฒนานิสิต', 'student_affairs'),
    ('คณะกรรมการนิสิตดีเด่น', 'committee'),
    ('ประธานคณะกรรมการ', 'committee_chair'),
    ('อธิการบดี/ผู้แทน', 'president'),
    ('System Admin', 'admin');
```

#### 6. user_roles (ความสัมพันธ์ผู้ใช้-บทบาท)
```sql
CREATE TABLE user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
    campus_id UUID REFERENCES campuses(id),
    faculty_id UUID REFERENCES faculties(id),
    department_id UUID REFERENCES departments(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, role_id, campus_id, faculty_id, department_id)
);
```

#### 7. award_types (ประเภทรางวัล)
```sql
CREATE TABLE award_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    form_schema JSONB NOT NULL DEFAULT '{}',
    required_documents JSONB DEFAULT '[]',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Default award types
INSERT INTO award_types (name, code, description) VALUES
    ('ด้านกิจกรรมเสริมหลักสูตร', 'extracurricular', 'รางวัลสำหรับนิสิตที่มีผลงานด้านกิจกรรมเสริมหลักสูตร'),
    ('ด้านความคิดสร้างสรรค์และนวัตกรรม', 'innovation', 'รางวัลสำหรับนิสิตที่มีผลงานด้านความคิดสร้างสรรค์และนวัตกรรม'),
    ('ด้านความประพฤติดี', 'good_conduct', 'รางวัลสำหรับนิสิตที่มีความประพฤติดี');
```

#### 8. application_rounds (รอบการสมัคร)
```sql
CREATE TABLE application_rounds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campus_id UUID REFERENCES campuses(id),
    academic_year INT NOT NULL,
    semester VARCHAR(20) NOT NULL, -- 'first' or 'second'
    name VARCHAR(255) NOT NULL,
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    status VARCHAR(50) DEFAULT 'draft', -- draft, open, closed, completed
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 9. applications (ใบสมัคร)
```sql
CREATE TABLE applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    round_id UUID REFERENCES application_rounds(id),
    user_id UUID REFERENCES users(id),
    award_type_id UUID REFERENCES award_types(id),
    form_data JSONB NOT NULL DEFAULT '{}',
    status VARCHAR(50) DEFAULT 'draft',
    -- draft, submitted, dept_approved, dept_rejected,
    -- vice_dean_approved, vice_dean_rejected,
    -- dean_approved, dean_rejected,
    -- affairs_reviewed, committee_pending,
    -- committee_approved, committee_rejected,
    -- chair_endorsed, president_approved, announced
    current_step VARCHAR(50) DEFAULT 'draft',
    submitted_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(round_id, user_id)
);
```

#### 10. application_documents (เอกสารประกอบ)
```sql
CREATE TABLE application_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID REFERENCES applications(id) ON DELETE CASCADE,
    document_type VARCHAR(100) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path TEXT NOT NULL,
    file_size BIGINT,
    mime_type VARCHAR(100),
    version INT DEFAULT 1,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 11. approval_logs (ประวัติการอนุมัติ)
```sql
CREATE TABLE approval_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID REFERENCES applications(id) ON DELETE CASCADE,
    approver_id UUID REFERENCES users(id),
    step VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL, -- approved, rejected, returned
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 12. committee_assignments (การกำหนดคณะกรรมการ)
```sql
CREATE TABLE committee_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    round_id UUID REFERENCES application_rounds(id),
    user_id UUID REFERENCES users(id),
    is_chair BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(round_id, user_id)
);
```

#### 13. committee_votes (การโหวต)
```sql
CREATE TABLE committee_votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID REFERENCES applications(id) ON DELETE CASCADE,
    committee_id UUID REFERENCES users(id),
    vote VARCHAR(20) NOT NULL, -- approve, reject
    comment TEXT,
    voted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(application_id, committee_id)
);
```

#### 14. notifications (การแจ้งเตือน)
```sql
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50), -- info, success, warning, error
    link TEXT,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 15. audit_logs (บันทึกการใช้งาน)
```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100),
    entity_id UUID,
    old_data JSONB,
    new_data JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login with OAuth
- `POST /api/auth/callback/:provider` - OAuth callback
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users` - List users (Admin)
- `GET /api/users/:id` - Get user details
- `PUT /api/users/:id` - Update user
- `POST /api/users/:id/roles` - Assign role
- `DELETE /api/users/:id/roles/:roleId` - Remove role

### Applications
- `GET /api/applications` - List applications
- `POST /api/applications` - Create application
- `GET /api/applications/:id` - Get application details
- `PUT /api/applications/:id` - Update application
- `POST /api/applications/:id/submit` - Submit application
- `POST /api/applications/:id/documents` - Upload document
- `DELETE /api/applications/:id/documents/:docId` - Delete document

### Approvals
- `GET /api/approvals/pending` - Get pending approvals
- `POST /api/approvals/:applicationId/approve` - Approve
- `POST /api/approvals/:applicationId/reject` - Reject
- `POST /api/approvals/:applicationId/return` - Return for revision

### Committee
- `GET /api/committee/applications` - List applications for voting
- `POST /api/committee/vote/:applicationId` - Cast vote
- `GET /api/committee/results/:roundId` - Get voting results
- `POST /api/committee/endorse/:applicationId` - Chair endorsement

### Rounds
- `GET /api/rounds` - List rounds
- `POST /api/rounds` - Create round
- `PUT /api/rounds/:id` - Update round
- `POST /api/rounds/:id/open` - Open round
- `POST /api/rounds/:id/close` - Close round

### Reports
- `GET /api/reports/summary` - Summary report
- `GET /api/reports/applications` - Applications report
- `GET /api/reports/export` - Export report (PDF/Excel)

### Admin
- `GET /api/admin/campuses` - List campuses
- `POST /api/admin/campuses` - Create campus
- `GET /api/admin/faculties` - List faculties
- `POST /api/admin/faculties` - Create faculty
- `GET /api/admin/departments` - List departments
- `POST /api/admin/departments` - Create department
- `GET /api/admin/award-types` - List award types
- `PUT /api/admin/award-types/:id` - Update award type

## Workflow States

```
                    ┌──────────┐
                    │  Draft   │
                    └────┬─────┘
                         │ submit
                         ▼
                ┌────────────────┐
                │   Submitted    │
                └───────┬────────┘
                        │
           ┌────────────┼────────────┐
           │            │            │
           ▼            │            ▼
    ┌──────────┐        │     ┌──────────┐
    │ Dept     │        │     │ Dept     │
    │ Approved │        │     │ Rejected │
    └────┬─────┘        │     └──────────┘
         │              │
         ▼              │
    ┌──────────┐        │
    │Vice Dean │        │
    │ Approved │        │
    └────┬─────┘        │
         │              │
         ▼              │
    ┌──────────┐        │
    │  Dean    │        │
    │ Approved │        │
    └────┬─────┘        │
         │              │
         ▼              │
    ┌──────────┐        │
    │ Affairs  │        │
    │ Reviewed │        │
    └────┬─────┘        │
         │              │
         ▼              │
    ┌──────────┐        │
    │Committee │        │
    │ Voting   │        │
    └────┬─────┘        │
         │              │
    ┌────┴────┐         │
    │         │         │
    ▼         ▼         │
┌────────┐ ┌────────┐   │
│Approved│ │Rejected│   │
└───┬────┘ └────────┘   │
    │                   │
    ▼                   │
┌────────────┐          │
│   Chair    │          │
│  Endorsed  │          │
└─────┬──────┘          │
      │                 │
      ▼                 │
┌────────────┐          │
│ President  │          │
│  Approved  │          │
└─────┬──────┘          │
      │                 │
      ▼                 │
┌────────────┐          │
│ Announced  │          │
└────────────┘          │
```

## Security Considerations

1. **Authentication:** OAuth 2.0 with JWT tokens
2. **Authorization:** RBAC with campus/faculty/department isolation
3. **Data Isolation:** Row-level security based on campus
4. **Audit Trail:** All actions logged
5. **Input Validation:** Zod schemas on frontend, Go validation on backend
6. **File Upload:** Type/size restrictions, virus scanning
7. **Rate Limiting:** API rate limiting per user
8. **HTTPS:** All communications encrypted

## Deployment

### Development
- Frontend: `npm run dev` (port 3000)
- Backend: `go run main.go` (port 8080)

### Production
- Frontend: Vercel / Docker
- Backend: Docker / Kubernetes
- Database: Neon PostgreSQL
- File Storage: AWS S3 / MinIO
