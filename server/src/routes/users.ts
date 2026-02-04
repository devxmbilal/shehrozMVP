import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { body, param, validationResult } from 'express-validator';
import { User } from '../models';
import { authMiddleware, AuthRequest, adminAndAbove, superAdminOnly, hasPermission } from '../middleware/auth';
import { UserRole } from '../models/User';

const router = Router();

router.use(authMiddleware as any);

// Get all users (Super Admin sees all including Admins, Admin sees only users they created)
router.get('/', adminAndAbove as any, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const filter: Record<string, unknown> = {};

        if (req.user?.role === 'SUPER_ADMIN') {
            // Super Admin sees all users
        } else if (req.user?.role === 'ADMIN') {
            // Admin sees only users from their company that they created or HR/CANDIDATE roles
            filter.company = req.user?.company;
            filter.$or = [
                { createdBy: req.user?._id },
                { role: { $in: ['HR', 'CANDIDATE'] } }
            ];
        } else {
            // HR sees only their company users (shouldn't reach here due to adminAndAbove)
            filter.company = req.user?.company;
        }

        const users = await User.find(filter)
            .select('-password')
            .populate('company', 'name')
            .populate('createdBy', 'name')
            .sort({ createdAt: -1 });

        res.json({ users });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// Get single user
router.get('/:id', adminAndAbove as any, param('id').isMongoId(), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const user = await User.findById(req.params.id)
            .select('-password')
            .populate('company', 'name')
            .populate('createdBy', 'name');

        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        // Non-Super Admins can only see users from their company
        if (req.user?.role !== 'SUPER_ADMIN' &&
            user.company._id.toString() !== req.user?.company._id.toString()) {
            res.status(403).json({ error: 'Access denied' });
            return;
        }

        res.json({ user });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});

// Create new user (Admin+ can create users for their company)
router.post(
    '/',
    adminAndAbove as any,
    [
        body('email').isEmail().normalizeEmail(),
        body('password').isLength({ min: 6 }),
        body('name').trim().notEmpty(),
        body('role').isIn(['ADMIN', 'HR', 'CANDIDATE']),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                res.status(400).json({ errors: errors.array() });
                return;
            }

            const { email, password, name, role } = req.body;

            // Check if user exists
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                res.status(400).json({ error: 'Email already registered' });
                return;
            }

            // Admins can only create users with lower permissions
            if (req.user?.role === 'ADMIN' && role === 'ADMIN') {
                res.status(403).json({ error: 'Admins cannot create other Admins' });
                return;
            }

            // Only Super Admin can create SUPER_ADMIN
            if (role === 'SUPER_ADMIN' && req.user?.role !== 'SUPER_ADMIN') {
                res.status(403).json({ error: 'Only Super Admin can create Super Admins' });
                return;
            }

            // Hash password
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);

            // Create user
            const user = new User({
                email,
                password: hashedPassword,
                name,
                role,
                company: req.user?.company,
                createdBy: req.user?._id,
                isActive: true,
            });

            await user.save();

            res.status(201).json({
                user: {
                    id: user._id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                    isActive: user.isActive,
                },
            });
        } catch (error: any) {
            console.error('Create user error details:', error);
            res.status(500).json({ error: error.message || 'Failed to create user' });
        }
    }
);

// Update user role
router.put(
    '/:id/role',
    adminAndAbove as any,
    [
        param('id').isMongoId(),
        body('role').isIn(['ADMIN', 'HR', 'CANDIDATE']),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const user = await User.findById(req.params.id);
            if (!user) {
                res.status(404).json({ error: 'User not found' });
                return;
            }

            // Non-Super Admins can only update users from their company
            if (req.user?.role !== 'SUPER_ADMIN' &&
                user.company.toString() !== req.user?.company._id.toString()) {
                res.status(403).json({ error: 'Access denied' });
                return;
            }

            // Cannot change own role
            if (user._id.toString() === req.user?._id.toString()) {
                res.status(400).json({ error: 'Cannot change your own role' });
                return;
            }

            // Admins cannot promote to Admin
            if (req.user?.role === 'ADMIN' && req.body.role === 'ADMIN') {
                res.status(403).json({ error: 'Admins cannot promote to Admin' });
                return;
            }

            user.role = req.body.role;
            await user.save();

            res.json({ user: { id: user._id, name: user.name, role: user.role } });
        } catch (error) {
            console.error('Update role error:', error);
            res.status(500).json({ error: 'Failed to update role' });
        }
    }
);

// Update user details (name, email)
router.put(
    '/:id',
    adminAndAbove as any,
    [
        param('id').isMongoId(),
        body('email').isEmail().normalizeEmail(),
        body('name').trim().notEmpty(),
    ],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const user = await User.findById(req.params.id);
            if (!user) {
                res.status(404).json({ error: 'User not found' });
                return;
            }

            // Non-Super Admins can only update users from their company
            if (req.user?.role !== 'SUPER_ADMIN' &&
                user.company.toString() !== req.user?.company._id.toString()) {
                res.status(403).json({ error: 'Access denied' });
                return;
            }

            const { name, email, password, role } = req.body;

            // Check if email is already taken by another user
            const existingUser = await User.findOne({ email, _id: { $ne: user._id } });
            if (existingUser) {
                res.status(400).json({ error: 'Email already in use' });
                return;
            }

            user.name = name;
            user.email = email;

            // Update password if provided
            if (password) {
                const salt = await bcrypt.genSalt(10);
                user.password = await bcrypt.hash(password, salt);
            }

            // Update role if provided and permitted
            if (role && role !== user.role) {
                // Cannot change own role via this route either
                if (user._id.toString() === req.user?._id.toString()) {
                    res.status(400).json({ error: 'Cannot change your own role' });
                    return;
                }

                // Admins cannot promote to Admin
                if (req.user?.role === 'ADMIN' && role === 'ADMIN') {
                    res.status(403).json({ error: 'Admins cannot promote to Admin' });
                    return;
                }

                user.role = role;
            }

            await user.save();

            res.json({ user: { id: user._id, name: user.name, email: user.email, role: user.role } });
        } catch (error) {
            console.error('Update user error:', error);
            res.status(500).json({ error: 'Failed to update user' });
        }
    }
);

// Toggle user active status
router.put(
    '/:id/status',
    adminAndAbove as any,
    [param('id').isMongoId()],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const user = await User.findById(req.params.id);
            if (!user) {
                res.status(404).json({ error: 'User not found' });
                return;
            }

            // Non-Super Admins can only update users from their company
            if (req.user?.role !== 'SUPER_ADMIN' &&
                user.company.toString() !== req.user?.company._id.toString()) {
                res.status(403).json({ error: 'Access denied' });
                return;
            }

            // Cannot deactivate yourself
            if (user._id.toString() === req.user?._id.toString()) {
                res.status(400).json({ error: 'Cannot deactivate yourself' });
                return;
            }

            user.isActive = !user.isActive;
            await user.save();

            res.json({ user: { id: user._id, name: user.name, isActive: user.isActive } });
        } catch (error) {
            console.error('Toggle status error:', error);
            res.status(500).json({ error: 'Failed to update status' });
        }
    }
);

// Delete user
router.delete(
    '/:id',
    adminAndAbove as any,
    [param('id').isMongoId()],
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const user = await User.findById(req.params.id);
            if (!user) {
                res.status(404).json({ error: 'User not found' });
                return;
            }

            // Non-Super Admins can only delete users from their company
            if (req.user?.role !== 'SUPER_ADMIN' &&
                user.company.toString() !== req.user?.company._id.toString()) {
                res.status(403).json({ error: 'Access denied' });
                return;
            }

            // Cannot delete yourself
            if (user._id.toString() === req.user?._id.toString()) {
                res.status(400).json({ error: 'Cannot delete yourself' });
                return;
            }

            // Admins cannot delete other Admins
            if (req.user?.role === 'ADMIN' && user.role === 'ADMIN') {
                res.status(403).json({ error: 'Admins cannot delete other Admins' });
                return;
            }

            // Admins cannot delete Super Admins
            if (req.user?.role === 'ADMIN' && user.role === 'SUPER_ADMIN') {
                res.status(403).json({ error: 'Access denied' });
                return;
            }

            await User.findByIdAndDelete(req.params.id);

            res.json({ message: 'User deleted successfully' });
        } catch (error) {
            console.error('Delete user error:', error);
            res.status(500).json({ error: 'Failed to delete user' });
        }
    }
);

export default router;
