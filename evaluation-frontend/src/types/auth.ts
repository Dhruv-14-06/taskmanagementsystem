export type UserRole = 'Manager' | 'Developer' | 'Auditor';

export interface User {
    id: string;
    email: string;
    username: string;
    role: UserRole;
    timezone: string;
    is_verified: boolean;
}

export interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
}

export interface SessionInfo {
    id: string;
    device_name: string;
    ip_address: string;
    last_activity: string;
    is_current: boolean;
}

export interface LoginResponse {
    access: string;
    refresh: string;
    user: User;
}
