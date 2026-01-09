import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button } from '../components/ui';
import { CheckCircle, XCircle, Loader } from 'lucide-react';
import api from '../api/axios';

const VerifyEmailPage: React.FC = () => {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');
    const navigate = useNavigate();

    const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
    const [message, setMessage] = useState('Verifying your email...');

    useEffect(() => {
        const verifyEmail = async () => {
            if (!token) {
                setStatus('error');
                setMessage('Invalid verification link. Missing token.');
                return;
            }

            try {
                // Backend endpoint guess: /accounts/email-verify/ with token query param
                await api.get(`/accounts/email-verify/?token=${token}`);
                setStatus('success');
                setMessage('Email verified successfully! You can now login.');
            } catch (err: any) {
                setStatus('error');
                setMessage(err.response?.data?.error || 'Verification failed. Link may be expired or invalid.');
            }
        };

        verifyEmail();
    }, [token]);

    return (
        <AuthLayout>
            <div style={{ textAlign: 'center' }}>
                <div style={{
                    width: '64px',
                    height: '64px',
                    background: status === 'success' ? 'var(--success)' : status === 'error' ? 'var(--danger)' : 'var(--primary)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 1.5rem',
                    boxShadow: `0 0 20px ${status === 'success' ? 'var(--success)' : status === 'error' ? 'var(--danger)' : 'var(--primary)'}`
                }}>
                    {status === 'verifying' && <Loader size={32} color="white" className="animate-spin" />}
                    {status === 'success' && <CheckCircle size={32} color="white" />}
                    {status === 'error' && <XCircle size={32} color="white" />}
                </div>

                <h2 style={{ marginBottom: '1rem' }}>
                    {status === 'verifying' ? 'Verifying...' : status === 'success' ? 'Email Verified' : 'Verification Failed'}
                </h2>

                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                    {message}
                </p>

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
};

export default VerifyEmailPage;
