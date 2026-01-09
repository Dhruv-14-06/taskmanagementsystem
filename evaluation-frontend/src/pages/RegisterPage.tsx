import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button, Input } from '../components/ui';
import { UserPlus, Mail, ArrowRight } from 'lucide-react';
import api from '../api/axios';

const RegisterPage: React.FC = () => {
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        role: 'DEVELOPER' as const,
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [isVerificationSent, setIsVerificationSent] = useState(false);
    const [verificationLink, setVerificationLink] = useState<string | null>(null);

    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            const res = await api.post('/accounts/registeration/', formData);
            // Assuming response contains the link in 'absurl' or text. 
            // If backend follows common Django pattern it might be in res.data.absurl
            // Or just logging it for now if structure is unknown, but user asked to show it.
            // I'll try to find a link-like string in the response or specific field.
            const link = res.data?.absurl || res.data?.link || res.data?.url;
            if (link) setVerificationLink(link);

            setIsVerificationSent(true);
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Registration failed. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    if (isVerificationSent) {
        return (
            <AuthLayout>
                <div style={{ textAlign: 'center' }}>
                    <div style={{
                        width: '64px',
                        height: '64px',
                        background: 'var(--primary)',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 1.5rem',
                        boxShadow: '0 0 20px var(--primary)'
                    }}>
                        <Mail size={32} color="white" />
                    </div>
                    <h2 style={{ marginBottom: '1rem' }}>Verify your email</h2>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                        We've sent a verification link to <strong>{formData.email}</strong>.
                        Please check your inbox to complete registration.
                    </p>

                    {verificationLink && (
                        <div className="glass-card" style={{ padding: '1rem', marginBottom: '2rem', wordBreak: 'break-all' }}>
                            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                                Verification Link (Copy this if email fails):
                            </p>
                            <code style={{ display: 'block', padding: '0.5rem', background: 'rgba(0,0,0,0.2)', borderRadius: '0.25rem', fontSize: '0.8rem' }}>
                                {verificationLink}
                            </code>
                        </div>
                    )}

                    <Button
                        className="w-full"
                        style={{ width: '100%' }}
                        onClick={() => navigate('/login')}
                    >
                        Back to Login
                    </Button>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout>
            <form onSubmit={handleSubmit}>
                <Input
                    label="Username"
                    type="text"
                    placeholder="johndoe"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    required
                />
                <Input
                    label="Email Address"
                    type="email"
                    placeholder="name@company.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                />
                <Input
                    label="Password"
                    type="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                />

                <div className="input-group">
                    <label className="input-label">I am a...</label>
                    <select
                        className="input-field"
                        value={formData.role}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                        required
                    >
                        <option value="DEVELOPER">Developer</option>
                        <option value="MANAGER">Manager</option>
                        <option value="AUDITOR">Auditor</option>
                    </select>
                </div>

                {error && <div className="error-message mb-4" style={{ marginBottom: '1rem' }}>{error}</div>}

                <Button
                    type="submit"
                    className="w-full"
                    style={{ width: '100%' }}
                    isLoading={isLoading}
                >
                    <UserPlus size={18} />
                    Create Account
                    <ArrowRight size={18} />
                </Button>
            </form>

            <div className="auth-footer">
                Already have an account?{' '}
                <Link to="/login" className="auth-link">
                    Sign In
                </Link>
            </div>
        </AuthLayout>
    );
};

export default RegisterPage;
