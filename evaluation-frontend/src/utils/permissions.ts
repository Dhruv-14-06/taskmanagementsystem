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
        // Explicitly check for IST (India Standard Time) to handle server/UTC differences
        const timeString = now.toLocaleTimeString('en-US', {
            hour: '2-digit',
            hour12: false,
            timeZone: 'Asia/Kolkata'
        });
        const hours = parseInt(timeString, 10);

        if (hours < 9 || hours >= 18) {
            return {
                allowed: false,
                reason: `Developers can only update tasks between 9 AM - 6 PM IST. Current IST time is ${hours}:00.`
            };
        }
    }

    return { allowed: true };
};

export const hasCreatePermission = (user: User | null): { allowed: boolean; reason?: string } => {
    if (!user) return { allowed: false, reason: 'Not authenticated' };

    // Managers can always create
    if (user.role === 'MANAGER') return { allowed: true };

    // Auditors can never create
    if (user.role === 'AUDITOR') return { allowed: false, reason: 'Auditors have read-only access' };

    // Developers logic
    if (user.role === 'DEVELOPER') {
        return { allowed: true };
    }

    return { allowed: true };
};
