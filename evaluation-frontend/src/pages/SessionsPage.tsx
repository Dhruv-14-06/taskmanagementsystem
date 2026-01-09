import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Laptop, Smartphone, Monitor, X, Shield } from 'lucide-react';
import type { SessionInfo } from '../types/auth';
import api from '../api/axios';

const SessionsPage: React.FC = () => {
    const queryClient = useQueryClient();

    const { data: sessions = [], isLoading } = useQuery({
        queryKey: ['sessions'],
        queryFn: async () => {
            const res = await api.get<SessionInfo[]>('/auth/sessions/');
            return res.data;
        },
    });

    const revokeMutation = useMutation({
        mutationFn: async (sessionId: string) => {
            await api.delete(`/auth/sessions/${sessionId}/`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['sessions'] });
        },
    });

    const getDeviceIcon = (deviceName: string) => {
        const name = deviceName.toLowerCase();
        if (name.includes('phone') || name.includes('mobile')) return <Smartphone size={24} />;
        if (name.includes('mac') || name.includes('windows')) return <Laptop size={24} />;
        return <Monitor size={24} />;
    };

    return (
        <DashboardLayout>
            <div className="mb-8">
                <h1 className="gradient-text text-3xl mb-2">Security & Sessions</h1>
                <p className="text-slate-400">Manage your active devices (Max 3 allowed)</p>
            </div>

            <div className="glass-card overflow-hidden">
                <div className="p-6 border-b border-white/5 bg-white/5 flex items-center gap-3" style={{ padding: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.02)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Shield size={20} className="text-indigo-400" />
                    <h3 className="font-semibold">Active Sessions ({sessions.length}/3)</h3>
                </div>

                <div className="divide-y divide-white/5" style={{ display: 'flex', flexDirection: 'column' }}>
                    {isLoading ? (
                        <div className="p-12 flex justify-center" style={{ padding: '3rem', display: 'flex', justifyContent: 'center' }}>
                            <div className="loader" />
                        </div>
                    ) : sessions.length === 0 ? (
                        <div className="p-12 text-center text-slate-500" style={{ padding: '3rem', textAlign: 'center' }}>
                            No active sessions found.
                        </div>
                    ) : (
                        sessions.map((session) => (
                            <div
                                key={session.id}
                                className="p-6 flex items-center justify-between hover:bg-white/2"
                                style={{
                                    padding: '1.5rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    borderBottom: '1px solid rgba(255,255,255,0.05)'
                                }}
                            >
                                <div className="flex items-center gap-4" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <div className="p-3 rounded-xl bg-white/5 text-slate-400" style={{ padding: '0.75rem', borderRadius: '12px', background: 'rgba(255,255,255,0.05)' }}>
                                        {getDeviceIcon(session.device_name)}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <span className="font-medium">{session.device_name}</span>
                                            {session.is_current && (
                                                <span className="text-[10px] font-bold bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded" style={{ fontSize: '10px', background: 'rgba(34,197,94,0.2)', color: '#4ade80', padding: '0.125rem 0.375rem', borderRadius: '4px' }}>
                                                    THIS DEVICE
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-500" style={{ fontSize: '0.75rem' }}>
                                            {session.ip_address} • Last active {new Date(session.last_activity).toLocaleString()}
                                        </p>
                                    </div>
                                </div>

                                {!session.is_current && (
                                    <button
                                        onClick={() => revokeMutation.mutate(session.id)}
                                        className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-400/10 rounded-lg transition-colors"
                                    >
                                        <X size={20} />
                                    </button>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
};

export default SessionsPage;
