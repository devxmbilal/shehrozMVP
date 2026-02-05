import axios, { AxiosError, InternalAxiosRequestConfig, AxiosResponse } from 'axios';

const getBaseUrl = () => {
    if (typeof window !== 'undefined') {
        const host = window.location.hostname;
        // If we're not on localhost, use the current host with port 5005
        if (host && host !== 'localhost' && host !== '127.0.0.1') {
            const url = `http://${host}:5005/api`;
            console.log('Using dynamic API URL:', url);
            return url;
        }
    }

    // Fallback to env var or localhost
    const fallback = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    if (typeof window !== 'undefined') console.log('Using fallback API URL:', fallback);
    return fallback;
};

export const API_URL = getBaseUrl();

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add auth token to requests
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    if (typeof window !== 'undefined') {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    }
    return config;
});

// Handle auth errors
api.interceptors.response.use(
    (response: AxiosResponse) => response,
    (error: AxiosError) => {
        if (error.response?.status === 401) {
            if (typeof window !== 'undefined') {
                localStorage.removeItem('token');
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export default api;

// Auth API
export const authApi = {
    register: (data: { email: string; password: string; name: string; companyName: string }) =>
        api.post('/auth/register', data),
    login: (data: { email: string; password: string }) =>
        api.post('/auth/login', data),
    me: () => api.get('/auth/me'),
};

// Jobs API
export const jobsApi = {
    list: (params?: { status?: string; search?: string }) =>
        api.get('/jobs', { params }),
    get: (id: string) => api.get(`/jobs/${id}`),
    create: (data: any) => api.post('/jobs', data),
    generateJD: (data: {
        role: string;
        industry: string;
        seniority: string;
        orgType?: string;
        orgStructure?: string;
        orgSize?: string;
        employmentType?: string;
        usageType?: string;
        location?: string;
    }) =>
        api.post('/jobs/generate-jd', data),
    update: (id: string, data: any) => api.put(`/jobs/${id}`, data),
    delete: (id: string) => api.delete(`/jobs/${id}`),
    download: (id: string) => api.get(`/jobs/${id}/download`, { responseType: 'arraybuffer' }),
    uploadJD: (formData: FormData) =>
        api.post('/jobs/upload-jd', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        }),
};

// Candidates API
export const candidatesApi = {
    list: (params?: { jobId?: string; stage?: string; minScore?: number }) =>
        api.get('/candidates', { params }),
    get: (id: string) => api.get(`/candidates/${id}`),
    delete: (id: string) => api.delete(`/candidates/${id}`),
    upload: (formData: FormData) =>
        api.post('/candidates/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        }),
    analyze: (id: string) => api.post(`/candidates/${id}/analyze`),
    // Analyze CV directly with job description (no saved job required)
    analyzeWithDescription: (formData: FormData) =>
        api.post('/candidates/analyze-direct', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        }),
    updateStage: (id: string, stage: string) =>
        api.put(`/candidates/${id}/stage`, { stage }),
    compare: (jobId: string) => api.get(`/candidates/compare/${jobId}`),
    getSuggestedQuestions: (id: string) => api.get(`/candidates/${id}/suggested-questions`),


    // Talent Pool
    getTalentPool: (params?: { search?: string; tags?: string; skills?: string }) =>
        api.get('/candidates/talent-pool/all', { params }),
    addToTalentPool: (id: string) => api.post(`/candidates/${id}/talent-pool`),
    removeFromTalentPool: (id: string) => api.delete(`/candidates/${id}/talent-pool`),

    // Tags
    updateTags: (id: string, tags: string[]) => api.put(`/candidates/${id}/tags`, { tags }),
    addTag: (id: string, tag: string) => api.post(`/candidates/${id}/tags`, { tag }),
    getAllTags: () => api.get('/candidates/meta/tags'),

    // Notes
    addNote: (id: string, content: string) => api.post(`/candidates/${id}/notes`, { content }),
    getNotes: (id: string) => api.get(`/candidates/${id}/notes`),

    // Application History
    getHistory: (id: string) => api.get(`/candidates/${id}/history`),

    // Outreach
    logOutreach: (id: string, note?: string) => api.post(`/candidates/${id}/outreach`, { note }),

    // Profile
    updateProfile: (id: string, data: { skills?: string[]; currentTitle?: string; location?: string; linkedinUrl?: string; experienceYears?: number }) =>
        api.put(`/candidates/${id}/profile`, data),
};

// Interviews API
export const interviewsApi = {
    list: (params?: { status?: string; candidateId?: string }) =>
        api.get('/interviews', { params }),
    get: (id: string) => api.get(`/interviews/${id}`),
    create: (data: { candidateId: string; scheduledAt?: string; interviewDate?: string; interviewTime?: string }) =>
        api.post('/interviews', data),
    generateQuestions: (id: string) => api.post(`/interviews/${id}/generate-questions`),
    updateScores: (id: string, data: { questions: any[]; notes?: string; overallScore?: number }) =>
        api.put(`/interviews/${id}/scores`, data),
    complete: (id: string, candidateStatus?: string) =>
        api.post(`/interviews/${id}/complete`, { status: candidateStatus }),
};

// Reports API
export const reportsApi = {
    summary: () => api.get('/reports/summary'),
    detailed: (jobId: string) => api.get(`/reports/detailed/${jobId}`),
};

// AI API
export const aiApi = {
    chat: (message: string, context?: string) =>
        api.post('/ai/chat', { message, context }),
};

// Company API
export const companyApi = {
    get: () => api.get('/company'),
    updateBranding: (data: { name?: string; logo?: string; primaryColor?: string; secondaryColor?: string }) =>
        api.put('/company/branding', data),
    updateLogo: (formData: FormData) =>
        api.post('/company/logo', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        }),
    usage: () => api.get('/company/usage'),
};

// Users API
export const usersApi = {
    list: () => api.get('/users'),
    get: (id: string) => api.get(`/users/${id}`),
    create: (data: { email: string; password: string; name: string; role: string }) =>
        api.post('/users', data),
    update: (id: string, data: { email?: string; password?: string; name?: string; role?: string }) =>
        api.put(`/users/${id}`, data),
    updateRole: (id: string, role: string) => api.put(`/users/${id}/role`, { role }),
    toggleStatus: (id: string) => api.put(`/users/${id}/status`),
    delete: (id: string) => api.delete(`/users/${id}`),
};

// Activity Logs API
export const activityLogsApi = {
    list: (params?: { page?: number; limit?: number; action?: string; userId?: string }) =>
        api.get('/activity-logs', { params }),
    stats: () => api.get('/activity-logs/stats'),
};

// Email API
export const emailApi = {
    sendJD: (data: { jobId: string; recipients: string[]; message?: string }) =>
        api.post('/email/send-jd', data),
};

// Public API (no auth required)
export const publicApi = {
    getJob: (id: string) => api.get(`/public/jobs/${id}`),
    apply: (id: string, data: FormData) => api.post(`/public/jobs/${id}/apply`, data),
    getAssessment: () => api.get('/public/assessment/questions'),
    submitAssessment: (candidateId: string, data: any) =>
        api.post(`/public/assessment/${candidateId}/submit`, data),
};

export const assessmentApi = {
    // Generic questions (for vetting page)
    getQuestions: () => api.get('/assessment/questions'),
    submit: (answers: Record<string, number>) => api.post('/assessment/submit', { answers }),

    // Config
    getConfig: (jobId: string) => api.get(`/assessment/config/${jobId}`),
    updateConfig: (jobId: string, data: any) => api.put(`/assessment/config/${jobId}`, data),

    // Assessment management
    start: (candidateId: string) => api.post(`/assessment/start/${candidateId}`),
    get: (id: string) => api.get(`/assessment/${id}`),
    getByCandidate: (candidateId: string) => api.get(`/assessment/candidate/${candidateId}`),
    getAll: () => api.get('/assessment/all'),
    getJobResults: (jobId: string) => api.get(`/assessment/job/${jobId}/results`),


    // Round 1
    submitRound1: (id: string, answers: Record<string, number>) =>
        api.post(`/assessment/${id}/round1/submit`, { answers }),

    // Round 2
    startRound2: (id: string) => api.post(`/assessment/${id}/round2/start`),
    submitRound2: (id: string, answers: Record<string, number>) =>
        api.post(`/assessment/${id}/round2/submit`, { answers }),

    // Round 3
    updateRound3: (id: string, data: any) => api.put(`/assessment/${id}/round3`, data),

    // Admin actions
    override: (id: string, round: 'round1' | 'round2') =>
        api.put(`/assessment/${id}/override`, { round }),
    finalDecision: (id: string, decision: 'HIRED' | 'REJECTED') =>
        api.put(`/assessment/${id}/decision`, { decision }),
};

