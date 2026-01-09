import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { jwtDecode } from 'jwt-decode';
import type { User, AuthState, LoginResponse } from '../types/auth';
import api from '../api/axios';

interface AuthContextType extends AuthState {
    login: (credentials: any) => Promise<void>;
    logout: () => void;
    updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [state, setState] = useState<AuthState>({
        user: null,
        isAuthenticated: false,
        isLoading: true,
    });

    useEffect(() => {
        // Check for existing session on load
        const storedUser = localStorage.getItem('user');
        const token = localStorage.getItem('access_token');

        if (storedUser && token && storedUser !== 'undefined') {
            try {
                setState({
                    user: JSON.parse(storedUser),
                    isAuthenticated: true,
                    isLoading: false,
                });
            } catch (error) {
                console.error('Failed to parse stored user data:', error);
                // Clear invalid data
                localStorage.removeItem('user');
                localStorage.removeItem('access_token');
                localStorage.removeItem('refresh_token');
                setState((prev) => ({ ...prev, isLoading: false }));
            }
        } else {
            setState((prev) => ({ ...prev, isLoading: false }));
        }
    }, []);

    const login = async (credentials: any) => {
        try {
            const response = await api.post<LoginResponse>('/accounts/login/', credentials);
            const { access, refresh, role } = response.data;

            // Decode token to get user_id
            const decoded: any = jwtDecode(access);
            const userId = decoded.user_id;

            // Backend returns only role, not user object
            // Construct minimal user object from credentials and response
            const user: User = {
                id: userId,
                username: credentials.username,
                role: role
            };

            localStorage.setItem('access_token', access);
            localStorage.setItem('refresh_token', refresh);
            localStorage.setItem('user', JSON.stringify(user));

            setState({
                user,
                isAuthenticated: true,
                isLoading: false,
            });
        } catch (error) {
            console.error('Login failed:', error);
            throw error;
        }
    };

    const logout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        setState({
            user: null,
            isAuthenticated: false,
            isLoading: false,
        });
        window.location.href = '/login';
    };

    const updateUser = (user: User) => {
        localStorage.setItem('user', JSON.stringify(user));
        setState((prev) => ({ ...prev, user }));
    };

    return (
        <AuthContext.Provider value={{ ...state, login, logout, updateUser }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
