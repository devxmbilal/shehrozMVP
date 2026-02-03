import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import connectDB from './config/database';

// Load environment variables
dotenv.config();

// Import routes
import authRoutes from './routes/auth';
import jobRoutes from './routes/jobs';
import candidateRoutes from './routes/candidates';
import interviewRoutes from './routes/interviews';
import companyRoutes from './routes/company';
import reportRoutes from './routes/reports';
import aiRoutes from './routes/ai';
import userRoutes from './routes/users';
import activityLogRoutes from './routes/activityLogs';
import emailRoutes from './routes/email';
import publicRoutes from './routes/public';
import assessmentRoutes from './routes/assessments';  // Updated to new 3-round system
import superAdminRoutes from './routes/superAdmin';
import candidatePortalRoutes from './routes/candidate';
import emailAgentRoutes from './routes/emailAgent';

const app: Application = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', message: 'SAHROS API is running' });
});

// Root route
app.get('/', (req: Request, res: Response) => {
    res.status(200).json({ message: 'Welcome to SAHROS API. Use /health for status.' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/candidates', candidateRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/users', userRoutes);
app.use('/api/activity-logs', activityLogRoutes);
app.use('/api/email', emailRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/assessment', assessmentRoutes);
app.use('/api/super-admin', superAdminRoutes);
app.use('/api/candidate', candidatePortalRoutes);
app.use('/api/email-agent', emailAgentRoutes);

// 404 Handler
app.use((req: Request, res: Response) => {
    res.status(404).json({ error: 'Route not found' });
});

// Error Handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    console.error('CRITICAL ERROR:', err);
    console.error('Request URL:', req.url);
    console.error('Request Method:', req.method);
    console.error('Request Headers:', JSON.stringify(req.headers, null, 2));
    console.error('Request Body Snippet:', typeof req.body === 'string' ? req.body.substring(0, 100) : (req.body ? JSON.stringify(req.body).substring(0, 100) : 'No body'));

    res.status(500).json({
        error: 'Internal server error',
        message: err.message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
});

// Start server
const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`🚀 SAHROS API running on http://localhost:${PORT}`);
            console.log(`📚 Environment: ${process.env.NODE_ENV || 'development'}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();

export default app;
