# SAHROS Backend

AI-powered recruitment platform backend built with Node.js, Express, and MongoDB.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Copy environment file:
```bash
cp .env.example .env
```

3. Configure your `.env` file with:
- MongoDB connection string
- JWT secret
- Gemini API key

4. Start development server:
```bash
npm run dev
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Register company + admin
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Jobs
- `GET /api/jobs` - List jobs
- `POST /api/jobs` - Create job
- `POST /api/jobs/generate-jd` - AI generate job description
- `GET /api/jobs/:id` - Get job
- `PUT /api/jobs/:id` - Update job
- `DELETE /api/jobs/:id` - Delete job

### Candidates
- `GET /api/candidates` - List candidates
- `POST /api/candidates/upload` - Upload CV
- `GET /api/candidates/:id` - Get candidate
- `POST /api/candidates/:id/analyze` - AI analyze CV
- `PUT /api/candidates/:id/stage` - Update stage

### Interviews
- `GET /api/interviews` - List interviews
- `POST /api/interviews` - Create interview
- `GET /api/interviews/:id` - Get interview
- `POST /api/interviews/:id/generate-questions` - AI generate questions
- `PUT /api/interviews/:id/scores` - Update scores
- `POST /api/interviews/:id/complete` - Complete interview

### Reports
- `GET /api/reports/summary` - Summary report
- `GET /api/reports/detailed/:jobId` - Detailed job report

### AI
- `POST /api/ai/chat` - Chat with AI agent
