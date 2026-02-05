# 🎯 Manual Interview Feature - Testing Guide

## ✅ Feature Summary

Admin AI Assessment page se **message icon** par click kare to:
1. **Date/Time Modal** khulega
2. Admin date aur time enter karega
3. Email automatically candidate ko jayegi schedule ke details ke saath
4. Interview **Manual Interview** page par show hoga

---

## 🧪 Testing Steps

### **Step 1: CV Upload (Already Done)**
Arslan Ejaz ki CV already uploaded hai AI Assessment page par.

### **Step 2: Schedule Interview from AI Assessment Page**

1. **Navigate**: http://localhost:3000/assessments
2. **Find Candidate**: "Arslan Ejaz" wali row dekho (90% score wali ya koi bhi)
3. **Click Purple Message Icon** (Actions column mein)
4. **Modal Opens**: "📅 Schedule Interview" modal aayega
5. **Enter Date**: Tomorrow ka date select karo
6. **Enter Time**: Koi bhi time (e.g., 14:30)
7. **Click**: "✉️ Schedule & Send Email"

**Expected Result:**
- ✅ Success toast: "Interview scheduled! Email sent to Arslan Ejaz"
- ✅ Modal close hoga
- ✅ Button green mail icon mein badal jayega

---

### **Step 3: Check Email (Candidate Side)**

1. **Check**: Arslan Ejaz ki email (`arslanejaz@gmail.com` ya jo bhi CV mein hai)
2. **Subject**: "📅 Interview Scheduled: Software Developer at [Company]"
3. **Content Check**:
   - ✅ Date dikha raha hai (e.g., "Wednesday, February 10, 2026")
   - ✅ Time dikha raha hai (e.g., "14:30")
   - ✅ Company name
   - ✅ Interviewer name
   - ✅ Preparation tips section

**Email Template Features:**
- Green gradient header
- 📅 Calendar emoji
- Professional formatting
- Preparation tips
- SAHROS branding

---

### **Step 4: Check Manual Interview Page**

1. **Navigate**: http://localhost:3000/interviews
2. **Check Tabs**:
   - "ALL SESSIONS" - should show the scheduled interview
   - "SCHEDULED" - should show the same interview

**Expected Card Display:**
```
┌────────────────────────────────────┐
│ 👤 Arslan Ejaz                     │
│ 📧 arslanejaz@gmail.com            │
│ 💼 Software Developer              │
│ 📅 Wednesday, Feb 10, 2026         │
│ ⏰ 14:30                            │
│ ────────────────────────────────── │
│ Status: SCHEDULED                  │
└────────────────────────────────────┘
```

---

## 🔧 Quick Local Testing Commands

```bash
# Terminal 1 - Server
cd server
npm run dev

# Terminal 2 - Client
cd client  
npm run dev
```

**Test URL**: http://localhost:3000/assessments

---

## 🐛 Troubleshooting

### Email Not Sending?
1. Check server logs: `Email sent to: arslanejaz@gmail.com`
2. Verify SMTP config in server `.env`:
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-app-password
   ```

### Modal Not Opening?
1. Check browser console for errors
2. Verify button click handler is firing

### Interview Not Showing on Manual Interview Page?
1. Refresh the page
2. Check "ALL SESSIONS" tab
3. Check network tab for `/api/interviews` API call

---

## 📝 Sample Data

**Existing Candidate**: Arslan Ejaz (90% AI score)
**Email**: arslanejaz@gmail.com (from CV)
**Job**: Software Developer

---

## 🎨 UI/UX Checklist

- [ ] Purple message icon clickable
- [ ] Modal appears with blur backdrop
- [ ] Date picker shows only future dates
- [ ] Time picker works smoothly  
- [ ] Loading spinner appears during submission
- [ ] Success toast appears after scheduling
- [ ] Button changes to green mail icon after success
- [ ] Email received with correct details
- [ ] Manual Interview page shows the interview

---

## 🚀 Done!

Agar sab kuch theek chal gaya to **feature ready** hai! 🎉

**Next**: Server par push karke live test karna.
