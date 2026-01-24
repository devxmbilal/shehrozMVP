# SAHROS - AI-Powered Recruitment Platform

Strategic AI-Human Resource Operations System - A complete recruitment solution.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Gemini API Key

### Setup

1. **Clone and install:**
```bash
cd shehrozMVP

# Install frontend dependencies
cd client
npm install

# Install backend dependencies
cd ../server
npm install
```

2. **Configure environment:**
```bash
# In server folder
cp .env.example .env
# Edit .env with your credentials
```

3. **Run development servers:**
```bash
# Terminal 1 - Backend (port 5000)
cd server
npm run dev

# Terminal 2 - Frontend (port 3000)
cd client
npm run dev
```

4. **Open browser:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000/health

## 📁 Project Structure

```
shehrozMVP/
├── client/                 # Next.js 14 Frontend
│   └── src/
│       ├── app/           # App Router pages
│       ├── components/    # Reusable components
│       ├── context/       # Auth context
│       ├── lib/           # API client
│       └── types/         # TypeScript types
│
└── server/                 # Express Backend
    └── src/
        ├── config/        # Database config
        ├── middleware/    # Auth middleware
        ├── models/        # MongoDB schemas
        ├── routes/        # API routes
        └── services/      # Gemini AI services
```

## 🎯 Features (Phase 1 MVP)

- ✅ User authentication (Register/Login)
- ✅ Role-based access (Admin/Power User/Standard)
- ✅ AI-powered Job Description generation
- ✅ CV upload and parsing (PDF, DOCX, TXT)
- ✅ AI CV analysis with scoring
- ✅ Interview management with scoring
- ✅ Reports and analytics
- ✅ Company branding

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS |
| Backend | Express.js, TypeScript |
| Database | MongoDB + Mongoose |
| AI | Google Gemini API |
| Auth | JWT |

## 📞 API Endpoints

See `server/README.md` for full API documentation.

## 🔐 Environment Variables

```env
MONGODB_URI=mongodb://localhost:27017/sahros
JWT_SECRET=your-secret-key
GEMINI_API_KEY=your-gemini-key
```

## 📄 License

Private - NextHR.ai / Trust-HR
