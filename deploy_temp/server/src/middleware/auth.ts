import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User, IUser, Company } from '../models';
import { UserRole } from '../models/User';

export interface AuthRequest extends Request {
    user?: IUser;
}

// Role hierarchy (higher index = more permissions)
// CANDIDATE is separate track, not in main hierarchy
const ROLE_HIERARCHY: UserRole[] = ['CANDIDATE', 'HR', 'ADMIN', 'SUPER_ADMIN'];

export const getRoleLevel = (role: UserRole): number => {
    return ROLE_HIERARCHY.indexOf(role);
};

export const hasPermission = (userRole: UserRole, requiredRole: UserRole): boolean => {
    return getRoleLevel(userRole) >= getRoleLevel(requiredRole);
};

export const authMiddleware = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({ error: 'Access denied. No token provided.' });
            return;
        }

        const token = authHeader.split(' ')[1];
        const jwtSecret = process.env.JWT_SECRET;

        if (!jwtSecret) {
            res.status(500).json({ error: 'JWT secret not configured' });
            return;
        }

        const decoded = jwt.verify(token, jwtSecret) as { userId: string };

        const user = await User.findById(decoded.userId).populate('company');

        if (!user) {
            res.status(401).json({ error: 'User not found' });
            return;
        }

        if (user.isActive === false) {
            res.status(401).json({ error: 'Account is deactivated' });
            return;
        }

        // Check if company subscription is valid (for non-SUPER_ADMIN and non-CANDIDATE)
        if (user.role !== 'SUPER_ADMIN' && user.role !== 'CANDIDATE' && user.company) {
            const company = await Company.findById(user.company);
            if (company && !company.isActive) {
                res.status(403).json({ error: 'Company subscription is inactive. Please contact support.' });
                return;
            }
            if (company && new Date() > company.subscriptionEndDate) {
                res.status(403).json({ error: 'Company subscription has expired. Please renew your plan.' });
                return;
            }
        }

        // Update last login
        user.lastLoginAt = new Date();
        await user.save();

        req.user = user;
        next();
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            res.status(401).json({ error: 'Token expired' });
            return;
        }
        res.status(401).json({ error: 'Invalid token' });
    }
};

// Role-based access control middleware (exact role match)
export const requireRole = (...roles: UserRole[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction): void => {
        if (!req.user) {
            res.status(401).json({ error: 'Authentication required' });
            return;
        }

        if (!roles.includes(req.user.role as UserRole)) {
            res.status(403).json({ error: 'Insufficient permissions' });
            return;
        }

        next();
    };
};

// Minimum role level middleware (hierarchical)
export const requireMinRole = (minRole: UserRole) => {
    return (req: AuthRequest, res: Response, next: NextFunction): void => {
        if (!req.user) {
            res.status(401).json({ error: 'Authentication required' });
            return;
        }

        if (!hasPermission(req.user.role as UserRole, minRole)) {
            res.status(403).json({ error: 'Insufficient permissions' });
            return;
        }

        next();
    };
};

// Convenience middlewares
export const superAdminOnly = requireRole('SUPER_ADMIN');
export const adminAndAbove = requireMinRole('ADMIN');
export const hrAndAbove = requireMinRole('HR');
export const candidateOnly = requireRole('CANDIDATE');

// Company scope middleware - ensures user can only access their company's data
export const companyScope = (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
    }

    // SUPER_ADMIN can access all
    if (req.user.role === 'SUPER_ADMIN') {
        next();
        return;
    }

    // For others, add company filter to query
    if (!req.user.company) {
        res.status(403).json({ error: 'No company associated with this account' });
        return;
    }

    // Attach company ID for use in route handlers
    (req as any).companyId = req.user.company;
    next();
};
