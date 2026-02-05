import nodemailer from 'nodemailer';

// Create reusable transporter
const createTransporter = () => {
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: false,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });
};

interface AssessmentInviteData {
    candidateName: string;
    candidateEmail: string;
    jobTitle: string;
    companyName: string;
    assessmentLink: string;
    expiresIn: string; // e.g., "3 days"
    questionCount: number;
    timeLimit: string; // e.g., "15 minutes"
}

export async function sendAssessmentInvitation(data: AssessmentInviteData): Promise<boolean> {
    // Check if SMTP is configured
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.warn('⚠️ SMTP not configured. Skipping email send.');
        return false;
    }

    const transporter = createTransporter();

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Assessment Invitation</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0f172a; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #0f172a; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border-radius: 16px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);">
                    
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%); padding: 40px 40px 30px;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 800; letter-spacing: -0.5px;">
                                🎉 You've Been Shortlisted!
                            </h1>
                            <p style="margin: 10px 0 0; color: rgba(255,255,255,0.9); font-size: 16px;">
                                ${data.companyName} has invited you to complete an AI Assessment
                            </p>
                        </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                        <td style="padding: 40px;">
                            <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px; line-height: 1.6;">
                                Dear <strong style="color: #60a5fa;">${data.candidateName}</strong>,
                            </p>
                            
                            <p style="margin: 0 0 30px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
                                Congratulations! Based on your CV evaluation, you have been shortlisted for the position of 
                                <strong style="color: #f1f5f9;">${data.jobTitle}</strong> at <strong style="color: #f1f5f9;">${data.companyName}</strong>.
                            </p>
                            
                            <!-- Assessment Details Box -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background: rgba(59, 130, 246, 0.1); border: 1px solid rgba(59, 130, 246, 0.2); border-radius: 12px; margin-bottom: 30px;">
                                <tr>
                                    <td style="padding: 25px;">
                                        <h3 style="margin: 0 0 15px; color: #60a5fa; font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;">
                                            📋 Assessment Details
                                        </h3>
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                                            <tr>
                                                <td style="padding: 8px 0; color: #94a3b8; font-size: 14px;">⏱️ Duration:</td>
                                                <td style="padding: 8px 0; color: #f1f5f9; font-size: 14px; font-weight: 600; text-align: right;">${data.timeLimit}</td>
                                            </tr>
                                            <tr>
                                                <td style="padding: 8px 0; color: #94a3b8; font-size: 14px;">📝 Questions:</td>
                                                <td style="padding: 8px 0; color: #f1f5f9; font-size: 14px; font-weight: 600; text-align: right;">${data.questionCount} MCQs</td>
                                            </tr>
                                            <tr>
                                                <td style="padding: 8px 0; color: #94a3b8; font-size: 14px;">📅 Valid For:</td>
                                                <td style="padding: 8px 0; color: #f1f5f9; font-size: 14px; font-weight: 600; text-align: right;">${data.expiresIn}</td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                            
                            <!-- CTA Button -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td align="center" style="padding: 10px 0 30px;">
                                        <a href="${data.assessmentLink}" 
                                           style="display: inline-block; background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%); color: #ffffff; text-decoration: none; padding: 18px 50px; border-radius: 12px; font-size: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; box-shadow: 0 10px 30px -5px rgba(59, 130, 246, 0.4);">
                                            🚀 Start Assessment
                                        </a>
                                    </td>
                                </tr>
                            </table>
                            
                            <!-- Instructions -->
                            <div style="background: rgba(251, 191, 36, 0.1); border: 1px solid rgba(251, 191, 36, 0.2); border-radius: 8px; padding: 15px; margin-bottom: 25px;">
                                <p style="margin: 0; color: #fbbf24; font-size: 13px; font-weight: 600;">
                                    ⚠️ Important Instructions:
                                </p>
                                <ul style="margin: 10px 0 0; padding-left: 20px; color: #94a3b8; font-size: 13px; line-height: 1.6;">
                                    <li>Ensure you have a stable internet connection</li>
                                    <li>The timer starts once you begin the assessment</li>
                                    <li>You cannot pause or restart once started</li>
                                    <li>This link is unique to you and expires in ${data.expiresIn}</li>
                                </ul>
                            </div>
                            
                            <p style="margin: 0; color: #64748b; font-size: 14px; line-height: 1.6;">
                                Best of luck! 🍀<br>
                                <strong style="color: #94a3b8;">${data.companyName} HR Team</strong>
                            </p>
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="background: rgba(0,0,0,0.2); padding: 25px 40px; text-align: center; border-top: 1px solid rgba(255,255,255,0.05);">
                            <p style="margin: 0; color: #475569; font-size: 12px;">
                                Powered by <strong style="color: #60a5fa;">SAHROS</strong> - Smart AI HR Operating System
                            </p>
                            <p style="margin: 8px 0 0; color: #334155; font-size: 11px;">
                                This is an automated email. Please do not reply.
                            </p>
                        </td>
                    </tr>
                    
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `;

    try {
        await transporter.sendMail({
            from: process.env.SMTP_FROM || `SAHROS <${process.env.SMTP_USER}>`,
            to: data.candidateEmail,
            subject: `🎯 Assessment Invitation - ${data.jobTitle} at ${data.companyName}`,
            html: htmlContent,
        });

        console.log(`✅ Assessment invitation sent to: ${data.candidateEmail}`);
        return true;
    } catch (error) {
        console.error('❌ Failed to send assessment invitation:', error);
        return false;
    }
}

// Generate unique token for assessment access
export function generateAssessmentToken(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let token = '';
    for (let i = 0; i < 32; i++) {
        token += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return token;
}

interface InterviewInviteData {
    candidateName: string;
    candidateEmail: string;
    jobTitle: string;
    companyName: string;
    location?: string;
    recruiterName?: string;
}

export async function sendManualInterviewInvitation(data: InterviewInviteData): Promise<boolean> {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.warn('⚠️ SMTP not configured. Skipping email send.');
        return false;
    }

    const transporter = createTransporter();

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Interview Invitation</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0f172a; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #0f172a; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border-radius: 20px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5); border: 1px solid rgba(255,255,255,0.05);">
                    
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%); padding: 50px 40px;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: 900; letter-spacing: -1px; text-transform: uppercase;">
                                Next Step! 🚀
                            </h1>
                            <p style="margin: 15px 0 0; color: rgba(255,255,255,0.9); font-size: 18px; font-weight: 500;">
                                Interview Invitation for ${data.jobTitle}
                            </p>
                        </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                        <td style="padding: 50px 40px;">
                            <p style="margin: 0 0 25px; color: #f1f5f9; font-size: 18px; line-height: 1.6;">
                                Hi <strong style="color: #d946ef;">${data.candidateName}</strong>,
                            </p>
                            
                            <p style="margin: 0 0 30px; color: #94a3b8; font-size: 16px; line-height: 1.8;">
                                We are impressed with your performance in the AI assessment! Our team at <strong style="color: #f1f5f9;">${data.companyName}</strong> 
                                would like to invite you for a 1-on-1 interview for the <strong style="color: #f1f5f9;">${data.jobTitle}</strong> position.
                            </p>
                            
                            <!-- Box -->
                            <div style="background: rgba(139, 92, 246, 0.05); border: 1px solid rgba(139, 92, 246, 0.2); border-radius: 16px; padding: 30px; margin-bottom: 35px;">
                                <h3 style="margin: 0 0 20px; color: #d946ef; font-size: 14px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px;">
                                    📍 Interview Details
                                </h3>
                                <p style="margin: 0 0 10px; color: #e2e8f0; font-size: 15px;">
                                    <span style="color: #64748b;">Company:</span> ${data.companyName}
                                </p>
                                <p style="margin: 0 0 10px; color: #e2e8f0; font-size: 15px;">
                                    <span style="color: #64748b;">Position:</span> ${data.jobTitle}
                                </p>
                                <p style="margin: 0; color: #e2e8f0; font-size: 15px;">
                                    <span style="color: #64748b;">Method:</span> Manual HR Interview
                                </p>
                            </div>
                            
                            <p style="margin: 0 0 35px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
                                Our HR team will reach out to you shortly at <span style="color: #f1f5f9; font-weight: 600;">${data.candidateEmail}</span> to schedule a convenient time for the discussion.
                            </p>
                            
                            <hr style="border: 0; border-top: 1px solid rgba(255,255,255,0.05); margin-bottom: 35px;">
                            
                            <p style="margin: 0; color: #64748b; font-size: 15px; font-weight: 500;">
                                Best Regards,<br>
                                <strong style="color: #94a3b8;">${data.recruiterName || data.companyName + ' Talent Acquisition'}</strong>
                            </p>
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="background: rgba(0,0,0,0.2); padding: 30px 40px; text-align: center; border-top: 1px solid rgba(255,255,255,0.05);">
                            <p style="margin: 0; color: #475569; font-size: 12px; font-weight: 600; letter-spacing: 0.5px;">
                                POWERED BY <span style="color: #d946ef;">SAHROS</span> AI
                            </p>
                        </td>
                    </tr>
                    
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `;

    try {
        await transporter.sendMail({
            from: process.env.SMTP_FROM || `SAHROS <${process.env.SMTP_USER}>`,
            to: data.candidateEmail,
            subject: `🚀 Interview Invitation: ${data.jobTitle} at ${data.companyName}`,
            html: htmlContent,
        });

        console.log(`✅ Manual interview invitation sent to: ${data.candidateEmail}`);
        return true;
    } catch (error) {
        console.error('❌ Failed to send manual interview invitation:', error);
        return false;
    }
}

interface ScheduledInterviewData {
    candidateName: string;
    candidateEmail: string;
    jobTitle: string;
    companyName: string;
    interviewDate: string;
    interviewTime: string;
    interviewerName?: string;
    meetingLink?: string;
}

export async function sendScheduledInterviewInvitation(data: ScheduledInterviewData): Promise<boolean> {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.warn('⚠️ SMTP not configured. Skipping email send.');
        return false;
    }

    const transporter = createTransporter();

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Interview Scheduled</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0f172a; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #0f172a; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border-radius: 24px; overflow: hidden; box-shadow: 0 30px 60px -15px rgba(0, 0, 0, 0.6); border: 1px solid rgba(255,255,255,0.08);">
                    <tr>
                        <td style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 60px 40px;">
                            <div style="text-align: center;">
                                <div style="font-size: 64px; margin-bottom: 15px;">📅</div>
                                <h1 style="margin: 0; color: #ffffff; font-size: 36px; font-weight: 900; letter-spacing: -1.5px; text-transform: uppercase;">
                                    Interview Scheduled!
                                </h1>
                                <p style="margin: 15px 0 0; color: rgba(255,255,255,0.95); font-size: 18px; font-weight: 500;">
                                    ${data.jobTitle} • ${data.companyName}
                                </p>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 50px 40px;">
                            <p style="margin: 0 0 30px; color: #f1f5f9; font-size: 18px; line-height: 1.7;">
                                Dear <strong style="color: #10b981;">${data.candidateName}</strong>,
                            </p>
                            <p style="margin: 0 0 35px; color: #94a3b8; font-size: 16px; line-height: 1.8;">
                                Great news! Your interview has been scheduled for the <strong style="color: #f1f5f9;">${data.jobTitle}</strong> position at <strong style="color: #f1f5f9;">${data.companyName}</strong>.
                            </p>
                            <div style="background: linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.05) 100%); border: 2px solid rgba(16, 185, 129, 0.3); border-radius: 20px; padding: 35px; margin-bottom: 35px;">
                                <h3 style="margin: 0 0 25px; color: #10b981; font-size: 16px; font-weight: 800; text-transform: uppercase; text-align: center;">
                                    🎯 Interview Details
                                </h3>
                                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                                    <tr>
                                        <td style="padding: 12px 0; color: #64748b; font-size: 15px; font-weight: 600;">📅 Date:</td>
                                        <td style="padding: 12px 0; color: #f1f5f9; font-size: 16px; font-weight: 700; text-align: right;">${data.interviewDate}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 12px 0; color: #64748b; font-size: 15px; font-weight: 600;">⏰ Time:</td>
                                        <td style="padding: 12px 0; color: #f1f5f9; font-size: 16px; font-weight: 700; text-align: right;">${data.interviewTime}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 12px 0; color: #64748b; font-size: 15px; font-weight: 600;">👤 Interviewer:</td>
                                        <td style="padding: 12px 0; color: #f1f5f9; font-size: 16px; font-weight: 700; text-align: right;">${data.interviewerName || 'HR Team'}</td>
                                    </tr>
                                </table>
                            </div>
                            <div style="background: rgba(59, 130, 246, 0.05); border: 1px solid rgba(59, 130, 246, 0.2); border-radius: 16px; padding: 25px; margin-bottom: 35px;">
                                <p style="margin: 0 0 15px; color: #60a5fa; font-size: 14px; font-weight: 700;">
                                    💡 Preparation Tips:
                                </p>
                                <ul style="margin: 0; padding-left: 20px; color: #94a3b8; font-size: 14px; line-height: 1.8;">
                                    <li>Review the job description and your application</li>
                                    <li>Prepare examples of your past work achievements</li>
                                    <li>Test your internet and camera beforehand</li>
                                    <li>Join 5 minutes early</li>
                                </ul>
                            </div>
                            <hr style="border: 0; border-top: 1px solid rgba(255,255,255,0.05); margin: 35px 0;">
                            <p style="margin: 0; color: #64748b; font-size: 15px;">
                                Looking forward to meeting you! 🚀<br>
                                <strong style="color: #94a3b8;">${data.companyName} Talent Team</strong>
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="background: rgba(0,0,0,0.3); padding: 30px 40px; text-align: center; border-top: 1px solid rgba(255,255,255,0.05);">
                            <p style="margin: 0; color: #475569; font-size: 12px; font-weight: 700;">
                                POWERED BY <span style="color: #10b981;">SAHROS</span> AI
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `;

    try {
        await transporter.sendMail({
            from: process.env.SMTP_FROM || `SAHROS <${process.env.SMTP_USER}>`,
            to: data.candidateEmail,
            subject: `📅 Interview Scheduled: ${data.jobTitle} at ${data.companyName}`,
            html: htmlContent,
        });

        console.log(`✅ Scheduled interview invitation sent to: ${data.candidateEmail}`);
        return true;
    } catch (error) {
        console.error('❌ Failed to send scheduled interview invitation:', error);
        return false;
    }
}
