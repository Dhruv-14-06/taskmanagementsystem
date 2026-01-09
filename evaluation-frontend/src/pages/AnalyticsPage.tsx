import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell
} from 'recharts';
import type { AnalyticsResponse } from '../types/task';
import { Target, AlertTriangle, Clock, TrendingUp } from 'lucide-react';
import api from '../api/axios';

const COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981'];

const AnalyticsPage: React.FC = () => {
    const { data: analytics, isLoading } = useQuery({
        queryKey: ['analytics'],
        queryFn: async () => {
            const res = await api.get<AnalyticsResponse>('/tasks/analytics/');
            return res.data;
        },
    });

    if (isLoading) {
        return (
            <DashboardLayout>
                <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
                    <div className="loader" style={{ width: '3rem', height: '3rem' }} />
                </div>
            </DashboardLayout>
        );
    }

    const pieData = [
        { name: 'Pending', value: analytics?.my_tasks.by_status.pending || 0 },
        { name: 'In Progress', value: analytics?.my_tasks.by_status.in_progress || 0 },
        { name: 'Blocked', value: analytics?.my_tasks.by_status.blocked || 0 },
        { name: 'Completed', value: analytics?.my_tasks.by_status.completed || 0 },
    ];

    const barData = Object.entries(analytics?.team_tasks.priority_distribution || {}).map(([key, value]) => ({
        name: key.toUpperCase(),
        count: value
    }));

    return (
        <DashboardLayout>
            <div className="mb-8">
                <h1 className="gradient-text text-3xl mb-2">Analytics</h1>
                <p className="text-slate-400">Team performance and task efficiency metrics</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                <StatCard
                    icon={<TrendingUp color="#6366f1" />}
                    label="Efficiency Score"
                    value={`${analytics?.efficiency_score.toFixed(1)}%`}
                />
                <StatCard
                    icon={<Target color="#10b981" />}
                    label="Total Tasks"
                    value={analytics?.team_tasks.total.toString() || '0'}
                />
                <StatCard
                    icon={<AlertTriangle color="#ef4444" />}
                    label="Overdue Tasks"
                    value={analytics?.my_tasks.overdue_count.toString() || '0'}
                />
                <StatCard
                    icon={<Clock color="#f59e0b" />}
                    label="Avg. Completion"
                    value={analytics?.my_tasks.avg_completion_time || '0h'}
                />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
                <div className="glass-card p-6" style={{ padding: '1.5rem', minHeight: '400px' }}>
                    <h3 className="mb-6">Personal Status Distribution</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={pieData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {pieData.map((_, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                <div className="glass-card p-6" style={{ padding: '1.5rem', minHeight: '400px' }}>
                    <h3 className="mb-6">Team Priority Distribution</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={barData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                            <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} />
                            <Tooltip
                                contentStyle={{ background: '#1e293b', border: '1px solid #334155' }}
                            />
                            <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </DashboardLayout>
    );
};

const StatCard: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({ icon, label, value }) => (
    <div className="glass-card p-4 flex items-center gap-4" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div className="p-3 rounded-xl bg-white/5" style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.05)', borderRadius: '12px' }}>
            {icon}
        </div>
        <div>
            <p className="text-sm text-slate-400">{label}</p>
            <h4 className="text-xl font-bold">{value}</h4>
        </div>
    </div>
);

export default AnalyticsPage;
