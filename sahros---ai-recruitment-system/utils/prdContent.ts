// /utils/prdContent.ts

export const prdMarkdownContent = `
# Product Requirements Document: SAHROS
### Strategic AI-Human Resource Operations System

**Version:** 1.0  
**Date:** ${new Date().toLocaleDateString()}  
**Status:** In Development  
**Author:** AI Assistant  

---

## 1. Overview

SAHROS (Strategic AI-Human Resource Operations System) is a web-based, AI-powered recruitment partner designed to augment and accelerate the hiring process for HR professionals, recruiters, and hiring managers. By leveraging the power of Google's Gemini API, SAHROS automates and enhances key stages of recruitment, from job description creation to candidate evaluation and interview preparation. The system aims to reduce manual effort, minimize bias, and provide data-driven insights to help organizations find the best talent more efficiently.

## 2. Goals and Objectives

### Business Goals
- **Reduce Time-to-Hire:** Significantly decrease the time it takes to move a candidate from initial application to the final interview stage.
- **Improve Quality of Hire:** Provide powerful, objective evaluation tools to help recruiters identify the best-fit candidates.
- **Increase Recruiter Efficiency:** Automate repetitive tasks (CV screening, question generation) to free up recruiters for more strategic work.

### Success Metrics
- **Time Reduction:** Target a 40% reduction in time spent on candidate screening.
- **User Adoption:** Achieve a high rate of daily active use among the target HR team.
- **Feedback Score:** Maintain a positive user feedback score on the quality and relevance of AI-generated insights.

## 3. User Personas

- **Helen - HR Manager:** Helen oversees the entire recruitment process for her company. She needs a high-level overview of all active jobs, candidate pipelines, and key metrics. She is responsible for reporting on recruitment effectiveness to leadership.
- **Tom - Technical Recruiter:** Tom is on the front lines, managing multiple technical roles. He needs to quickly screen dozens of CVs, identify top talent, and prepare for interviews. He values tools that save him time and provide deep technical insights into candidates' skills.

## 4. Core Features

### F1.0: Dashboard & Analytics
The central hub for users to get a snapshot of all recruitment activities.
- **F1.1: At-a-Glance Stats:** Displays key metrics: total active/historic jobs, total candidates, and the number of candidates in AI and Manual interview stages.
- **F1.2: Candidate Pipeline Visualization:** A horizontal bar chart showing the distribution of all candidates across the main pipeline stages (Screening, AI Interview, Manual Interview).
- **F1.3: Active & Historical Job Views:** Shows the current active job session and a list of all past jobs, allowing users to track progress and review historical data.

### F2.0: Job Description (JD) Management
Tools for creating and managing the foundational document for any recruitment cycle.
- **F2.1: AI-Powered JD Generation:** Users can input key parameters (Role, Industry, Seniority, Org Structure, etc.) to generate a professional, tailored job description. The AI can format it for external job ads or internal usage.
- **F2.2: JD Upload & Parsing:** Users can upload existing JDs in various formats (.txt, .md, .pdf, .docx). The system parses the file and loads it as the active job description.

### F3.0: Candidate Screening & Evaluation
The core feature for processing and analyzing candidate applications.
- **F3.1: Multi-Format CV Upload:** Recruiters can bulk-upload candidate CVs in .txt, .md, .pdf, and .docx formats.
- **F3.2: AI-Powered CV Analysis:** The system uses the Gemini API to perform a deep semantic analysis of each CV against the active job description. The AI generates:
    - A holistic compatibility score (0-100).
    - A concise executive summary.
    - A structured analysis of experience, technical skills (rated by proficiency), achievements, soft skills, and potential red flags.
    - A set of tailored interview questions (Technical, Functional, Behavioural, Leadership).
- **F3.3: Detailed Candidate Profile View:** An expandable view for each candidate showing the full AI analysis.
- **F3.4: Comparative Candidate Ranking:** A bar chart visually compares the scores of all evaluated candidates, allowing for quick identification of top performers.

### F4.0: Automated Psychometric Interview Module
A second layer of screening to assess cognitive and problem-solving skills.
- **F4.1: Contextual Interview Generation:** For shortlisted candidates, the AI generates a tailored psychometric assessment based on the JD and the candidate's CV. The assessment includes:
    - **Visual Scenarios:** Text-based descriptions of charts or complex situations requiring interpretation.
    - **Multiple-Choice Questions (MCQs):** Realistic, role-specific problems.
    - **Short-Answer Questions:** Probing problem-solving abilities based on the candidate's specific experience.
- **F4.2: Answer Input Interface:** A user-friendly interface for the recruiter to input the candidate's answers to the assessment.
- **F4.3: AI-Powered Evaluation & Reporting:** The AI evaluates the candidate's answers and generates a psychometric report, including:
    - An overall score.
    - A radar chart visualizing scores for Problem Solving, Critical Thinking, Creativity, and Communication.
    - A summary from an "AI Psychologist" and detailed feedback for each question.

### F5.0: Manual Interview Co-Pilot
A workspace to assist interviewers during live manual interviews.
- **F5.1: Structured Interview Workspace:** Provides a dedicated panel for each candidate, listing the AI-generated questions from the initial screening.
- **F5.2: AI-Generated Answer Pointers:** For any question, the interviewer can request AI-generated bullet points on what an ideal answer should contain.
- **F5.3: Scoring & Note-Taking:** Interviewers can score each answer on a 1-5 scale and take detailed notes within the interface.
- **F5.4: Hiring Status Management:** Interviewers can assign a final status to each candidate (Selected, Shortlisted, Not Selected).

### F6.0: Reporting & Data Export
Features for summarizing and sharing recruitment data.
- **F6.1: Report Generation:** Users can generate two types of reports:
    - **Summary Report:** An overview of all jobs, candidate totals, and pipeline health.
    - **Detailed Report:** A deep-dive into a specific job, listing all its candidates and their scores across different stages.
- **F6.2: Printable Report View:** Reports are displayed in a clean, print-friendly format.

### F7.0: System & Usability
Underlying features that improve the user experience.
- **F7.1: Session Persistence:** The application state (active job, candidates, history) is automatically saved to the browser's local storage, preventing data loss on refresh.
- **F7.2: Downloadable JD:** Generated job descriptions can be downloaded as '.doc' files.

## 5. Technical Requirements

- **Frontend:** React, TypeScript, Tailwind CSS
- **AI Engine:** Google Gemini API (Model: \`gemini-2.5-flash\`)
- **Client-side Libraries:** Chart.js, pdf.js, mammoth.js
- **State Management:** React Hooks (useState, useMemo, useEffect) with persistence to localStorage.
- **Deployment:** Static web application, served via any standard web server.

## 6. Future Considerations (V2.0)

- **Direct Candidate Interaction:** Allow candidates to take the automated psychometric interview directly through a secure link.
- **ATS Integration:** Integrate with popular Applicant Tracking Systems (e.g., Greenhouse, Lever) to pull candidate data automatically.
- **Team Collaboration:** Allow multiple recruiters to work on the same job, share notes, and view each other's evaluations.
- **Advanced Analytics:** Introduce more advanced dashboards tracking metrics like time-in-stage, interviewer scoring consistency, and source effectiveness.
- **Voice/Video Analysis:** (Live API) Implement a feature where SAHROS can listen to a live or recorded interview to provide real-time feedback or a post-interview transcript and analysis.
`;