# n8n Automation Agents for SAHROS MVP

## Overview
Ye 5 agents SAHROS ko "Truly Automated" bana dein ge. Har agent ka ek specific kaam hai.

---

## **Agent 1: LinkedIn CV Auto-Fetcher** 🔵
**Purpose:** LinkedIn se automatically CVs download karna aur SAHROS mein add karna.

### Kaam:
1. Har 30 minutes mein LinkedIn Jobs API ko poll kare
2. Naye applications detect kare jo specific JD ke liye aaye hain
3. CV download kare (PDF format)
4. SAHROS backend ko POST request bheje: `/api/candidates/upload`
5. Success notification Slack/Email par bheje

### Required Fields:
- LinkedIn OAuth Token (recruiter account)
- Job Post ID (from SAHROS)
- SAHROS API endpoint URL

### Success Metric:
100% automation - No manual CV download needed

---

## **Agent 2: Email CV Scanner & Parser** 📧
**Purpose:** Dedicated email inbox (e.g., hr@company.com) se CVs extract karna.

### Kaam:
1. Gmail/Outlook inbox ko har 15 minutes scan kare
2. Subject mein "Application for [Job Title]" search kare
3. Email attachments (.pdf, .docx) download kare
4. Candidate name aur email extract kare (email body se)
5. SAHROS ko bheje via `/api/candidates/upload`

### Required Fields:
- Email account credentials (OAuth recommended)
- Keyword filters (e.g., "Application", "CV", "Resume")
- SAHROS API key

### Success Metric:
Zero missed applications from email

---

## **Agent 3: High-Score Candidate Alert** 🚨
**Purpose:** Jab koi candidate 80+ score kare, recruiter ko foran alert dena.

### Kaam:
1. SAHROS webhook listen kare: `candidate.applied` event
2. Score check kare: `if (score >= 80)`
3. WhatsApp/Telegram/Email alert bheje recruiter ko:
   - Candidate name
   - Score
   - Top 3 achievements (AI summary)
   - Direct link to candidate profile
4. Mark candidate as "Priority" in SAHROS (optional: auto-tag)

### Required Fields:
- Webhook URL (SAHROS backend automatically calls this)
- Recruiter WhatsApp number / Telegram Chat ID
- Priority threshold (default: 80)

### Success Metric:
Recruiter gets alert within 2 minutes of application

---

## **Agent 4: Auto-Assessment Invitation** 📋
**Purpose:** Screening stage ke candidates ko automatically assessment link bhejna.

### Kaam:
1. Webhook listen kare: `candidate.stage_changed` jab `stage === 'SCREENING'`
2. Email template generate kare with:
   - Personalized greeting
   - Assessment link: `http://localhost:3000/assessment/test?token=<unique>`
   - Deadline (e.g., 48 hours)
3. Email bheje candidate ko
4. Reminder email schedule kare (24 hours baad agar pending ho)

### Required Fields:
- SMTP credentials (for email sending)
- Assessment URL template
- Candidate email aur name

### Success Metric:
50% reduction in manual screening time

---

## **Agent 5: Daily Recruitment Summary** 📊
**Purpose:** Har subah 9 AM par admin ko recruitment dashboard email karna.

### Kaam:
1. Scheduled trigger: Daily at 9:00 AM
2. SAHROS API call kare: `/api/reports/summary`
3. Data ko formatted email mein convert kare:
   - Total applications (last 24h)
   - Average candidate score
   - Pipeline breakdown (Sourcing, Screening, Interview)
   - Top 3 candidates of the day
4. Email bheje admin aur HR manager ko

### Required Fields:
- Admin email addresses
- SAHROS API key
- Email template (HTML)

### Success Metric:
100% daily visibility for leadership

---

## Implementation Priority for MVP:
1. **Agent 3** (High-Score Alert) - Quick win, immediate value
2. **Agent 4** (Assessment Invitation) - Core automation
3. **Agent 2** (Email CV Scanner) - Practical alternative to LinkedIn
4. **Agent 1** (LinkedIn Fetcher) - Full automation (needs OAuth setup)
5. **Agent 5** (Daily Summary) - Reporting enhancement

---

## Webhook Configuration in SAHROS:
1. Go to `server/.env`
2. Add: `N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook/sahros`
3. Restart SAHROS backend
4. Test: Apply via public job link, check n8n logs

---

## Testing Checklist:
- [ ] Agent receives webhook event
- [ ] Data matches expected format
- [ ] Action completes (email sent / data posted)
- [ ] Error handling works (retry logic)
- [ ] Logs are visible in n8n

---

**Notes for n8n Setup:**
- Use "Webhook" node to receive events from SAHROS
- Use "HTTP Request" node to send data back to SAHROS
- Use "Gmail/Outlook" nodes for email automation
- Store credentials in n8n's Credential Manager (secure)
