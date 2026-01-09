import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui';
import { ShieldAlert } from 'lucide-react';

const Unauthorized: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div style={{
            height: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--bg-darker)',
            padding: '2rem',
            textAlign: 'center'
        }}>
            <ShieldAlert size={64} color="var(--danger)" style={{ marginBottom: '2rem' }} />
            <h1 style={{ marginBottom: '1rem' }}>Unauthorized Access</h1>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', marginBottom: '2rem' }}>
                You don't have the required permissions to view this page. If you believe this is an error, please contact your administrator.
            </p>
            <Button onClick={() => navigate('/')}>
                Return to Dashboard
            </Button>
        </div>
    );
};

export default Unauthorized;
