# SAHROS B2B SaaS Architecture

## 🏗️ Three Pillars + One User Type

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           SAHROS SaaS Platform                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  PILLAR 1: SUPER ADMIN (Platform Owner - You)                              │
│  └─ Manages entire SaaS platform                                           │
│  └─ Creates/Manages Companies                                              │
│  └─ Sets subscription plans                                                │
│  └─ Views platform-wide analytics                                          │
│  └─ Access: /super-admin                                                   │
│                                                                             │
│  PILLAR 2: COMPANY ADMIN (B2B Clients - e.g., Bambly)                      │
│  └─ Purchases subscription (monthly/one-time)                              │
│  └─ Manages their own recruiters                                           │
│  └─ Customizes company branding                                            │
│  └─ Creates recruiter accounts                                             │
│  └─ Access: /dashboard (role: ADMIN)                                       │
│                                                                             │
│  PILLAR 3: RECRUITERS (HR Team Members)                                    │
│  └─ Creates Job postings                                                   │
│  └─ Reviews CVs & Candidates                                               │
│  └─ Conducts AI Interviews                                                 │
│  └─ Makes hiring decisions                                                 │
│  └─ Access: /dashboard (role: HR)                                          │
│                                                                             │
│  USER TYPE: CANDIDATES (Job Applicants)                                    │
│  └─ Applies for jobs                                                       │
│  └─ Takes AI Assessments                                                   │
│  └─ Attends AI Interviews                                                  │
│  └─ Tracks application status                                              │
│  └─ Access: /portal                                                        │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## 🔐 Access Points

| Portal | URL | Who Uses It |
|--------|-----|-------------|
| Super Admin Panel | `/super-admin` | SAHROS Team (You) |
| Company Dashboard | `/dashboard` | ADMIN & HR of companies |
| Candidate Portal | `/portal` | Job Applicants |
| Public Job Board | `/jobs/view/[id]` | Anyone (no login) |

## 👤 User Roles

| Role | Description | Can Access |
|------|-------------|------------|
| `SUPER_ADMIN` | Platform owner | Super Admin Panel, all data |
| `ADMIN` | Company owner/manager | Company Dashboard, their company data |
| `HR` | Recruiter | Company Dashboard, their company data |
| `CANDIDATE` | Job applicant | Candidate Portal, their applications |

## 💰 Subscription Plans

| Plan | Price | Max Jobs | Max Recruiters | Candidates/Month |
|------|-------|----------|----------------|------------------|
| FREE_TRIAL | $0 | 2 | 1 | 10 |
| STARTER | $49/mo | 5 | 3 | 50 |
| PRO | $149/mo | 25 | 10 | 200 |
| ENTERPRISE | $499/mo | Unlimited | Unlimited | Unlimited |

## 🔧 API Endpoints

### Super Admin APIs (`/api/super-admin/*`)
- `GET /dashboard` - Platform stats
- `GET /companies` - List all companies
- `POST /companies` - Create new company
- `GET /companies/:id` - Company details
- `PUT /companies/:id` - Update company
- `DELETE /companies/:id` - Deactivate company
- `POST /companies/:id/extend` - Extend subscription
- `GET /users` - List all users
- `GET /analytics` - Platform analytics

### Candidate APIs (`/api/candidate/*`)
- `POST /register` - Candidate registration
- `POST /login` - Candidate login
- `GET /profile` - Get profile
- `PUT /profile` - Update profile
- `GET /jobs` - Browse jobs
- `GET /jobs/:id` - Job details
- `POST /jobs/:id/apply` - Apply for job
- `GET /applications` - My applications
- `GET /interviews` - My interviews
- `GET /assessments` - Pending assessments

## 🚀 Getting Started

### 1. Create Super Admin
```bash
cd server
npm run seed:superadmin
```

**Credentials:**
- Email: `super@sahros.com`
- Password: `superadmin123`

### 2. Access Super Admin Panel
Navigate to `/super-admin` and login with above credentials.

### 3. Create a Company
From Super Admin panel, create a new company with an admin user.

### 4. Company Admin Login
The company admin can login at `/login` with their credentials.

### 5. Candidates
Candidates can register/login at `/portal` to browse jobs and apply.

## 📁 File Structure

```
client/src/app/
├── super-admin/            # Super Admin Panel
│   ├── page.tsx            # Login page
│   └── (panel)/            # Protected pages
│       ├── layout.tsx
│       ├── dashboard/
│       ├── companies/
│       ├── users/
│       ├── analytics/
│       └── settings/
│
├── portal/                 # Candidate Portal
│   ├── page.tsx            # Login/Register
│   └── (panel)/            # Protected pages
│       ├── layout.tsx
│       ├── dashboard/
│       ├── jobs/
│       ├── applications/
│       ├── interviews/
│       └── profile/
│
├── (dashboard)/            # Company Dashboard (ADMIN/HR)
│   ├── layout.tsx
│   ├── dashboard/
│   ├── jobs/
│   ├── candidates/
│   ├── interviews/
│   └── ...
│
└── jobs/view/[id]/         # Public job view
```

## ✅ Implemented Features

- [x] Super Admin login & dashboard
- [x] Company management (CRUD)
- [x] Subscription plans & limits
- [x] User management across platform
- [x] Platform analytics
- [x] Candidate registration & login
- [x] Candidate portal (jobs, applications, interviews)
- [x] Multi-tenant data isolation
- [x] Role-based access control

## 🔜 Future Enhancements

- [ ] Stripe payment integration
- [ ] Email notifications
- [ ] Company billing portal
- [ ] Usage analytics per company
- [ ] White-label options
