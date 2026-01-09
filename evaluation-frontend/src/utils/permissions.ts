import type { User } from '../types/auth';
import type { Task } from '../types/task';

export const hasUpdatePermission = (user: User | null, task?: Task): { allowed: boolean; reason?: string } => {
    if (!user) return { allowed: false, reason: 'Not authenticated' };

    // Managers can always update
    if (user.role === 'MANAGER') return { allowed: true };

    // Auditors can never update
    if (user.role === 'AUDITOR') return { allowed: false, reason: 'Auditors have read-only access' };

    // Developers logic
    if (user.role === 'DEVELOPER') {
        // Critical tasks can be updated anytime
        if (task?.priority === 'critical') return { allowed: true };

        const now = new Date();
        // Use user's timezone if possible, but for mock let's use local
        const hours = now.getHours();

        if (hours < 9 || hours >= 18) {
            return {
                allowed: false,
                reason: 'Developers can only update tasks between 9 AM - 6 PM (unless priority is Critical)'
            };
        }
    }

    return { allowed: true };
};
