import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { TaskBoard } from '../components/TaskBoard';
import type { Task, TaskStatus } from '../types/task';
import { Button } from '../components/ui';
import { Plus, LayoutGrid, GitGraph, Kanban } from 'lucide-react';
import api from '../api/axios';
import { BulkUpdateModal } from '../components/BulkUpdateModal';
import { TaskGraph } from '../components/TaskGraph';
import { hasUpdatePermission } from '../utils/permissions';
import { useAuth } from '../context/AuthContext';

// Mock data for initial development
const MOCK_TASKS: Task[] = [
    {
        id: '1',
        title: 'Implement JWT Refresh Token',
        description: 'Add token rotation logic to the backend auth system.',
        status: 'in_progress',
        priority: 'high',
        assigned_to: { id: 'u1', username: 'dhruv', email: 'dhruv@example.com' },
        created_by: { id: 'u2', username: 'manager1' },
        parent_task: null,
        estimated_hours: 8,
        actual_hours: 2,
        deadline: new Date(Date.now() + 86400000).toISOString(), // 24 hours from now
        tags: [{ id: 't1', name: 'Backend', color: '#6366f1' }],
        is_escalated: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
    },
    {
        id: '2',
        title: 'Design System Documentation',
        description: 'Document the new CSS variable-based design system.',
        status: 'pending',
        priority: 'low',
        assigned_to: { id: 'u1', username: 'dhruv', email: 'dhruv@example.com' },
        created_by: { id: 'u2', username: 'manager1' },
        parent_task: null,
        estimated_hours: 4,
        actual_hours: 0,
        deadline: new Date(Date.now() + 172800000).toISOString(),
        tags: [{ id: 't2', name: 'Design', color: '#ec4899' }],
        is_escalated: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
    }
];

const Dashboard: React.FC = () => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
    const [permissionError, setPermissionError] = useState<string | null>(null);
    const [view, setView] = useState<'board' | 'graph'>('board');

    const { data: tasks = MOCK_TASKS, isLoading } = useQuery({
        queryKey: ['tasks'],
        queryFn: async () => {
            const res = await api.get<Task[]>('/tasks/');
            return res.data;
        },
        initialData: MOCK_TASKS, // Use mock data if API fails or for initial load
    });

    const mutation = useMutation({
        mutationFn: async ({ id, status }: { id: string; status: TaskStatus }) => {
            const res = await api.patch(`/tasks/${id}/`, { status });
            return res.data;
        },
        // Optimistic UI updates
        onMutate: async (variables) => {
            await queryClient.cancelQueries({ queryKey: ['tasks'] });
            const previousTasks = queryClient.getQueryData<Task[]>(['tasks']);

            queryClient.setQueryData<Task[]>(['tasks'], (old) =>
                old?.map(t => t.id === variables.id ? { ...t, status: variables.status } : t)
            );

            return { previousTasks };
        },
        onError: (err, _newTask, context) => {
            queryClient.setQueryData(['tasks'], context?.previousTasks);
            console.error('Update failed:', err);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
        },
    });

    const handleStatusChange = (id: string, status: TaskStatus) => {
        const task = tasks.find(t => t.id === id);
        const permission = hasUpdatePermission(user, task);

        if (!permission.allowed) {
            setPermissionError(permission.reason || 'Permission denied');
            return;
        }

        mutation.mutate({ id, status });
    };

    return (
        <DashboardLayout>
            <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
                <div>
                    <h1 className="gradient-text" style={{ fontSize: '2rem' }}>Board</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>Manage your team's tasks and priorities</p>
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                    <div className="glass" style={{ display: 'flex', padding: '0.25rem', borderRadius: '0.75rem' }}>
                        <button
                            onClick={() => setView('board')}
                            style={{
                                padding: '0.5rem 1rem',
                                borderRadius: '0.5rem',
                                background: view === 'board' ? 'var(--primary)' : 'transparent',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                fontSize: '0.875rem'
                            }}
                        >
                            <Kanban size={16} />
                            Board
                        </button>
                        <button
                            onClick={() => setView('graph')}
                            style={{
                                padding: '0.5rem 1rem',
                                borderRadius: '0.5rem',
                                background: view === 'graph' ? 'var(--primary)' : 'transparent',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                fontSize: '0.875rem'
                            }}
                        >
                            <GitGraph size={16} />
                            Graph
                        </button>
                    </div>

                    <Button variant="secondary" onClick={() => setIsBulkModalOpen(true)}>
                        <LayoutGrid size={18} />
                        Bulk Update
                    </Button>
                    <Button>
                        <Plus size={18} />
                        Create Task
                    </Button>
                </div>
            </div>

            {permissionError && (
                <div className="modal-overlay" style={{ zIndex: 1000 }}>
                    <div className="glass-card p-6" style={{ maxWidth: '400px', textAlign: 'center', padding: '2rem' }}>
                        <h3 style={{ color: 'var(--danger)', marginBottom: '1rem' }}>Access Restricted</h3>
                        <p style={{ marginBottom: '1.5rem', opacity: 0.8 }}>{permissionError}</p>
                        <Button onClick={() => setPermissionError(null)}>Got it</Button>
                    </div>
                </div>
            )}

            {isBulkModalOpen && (
                <BulkUpdateModal
                    tasks={tasks}
                    isOpen={isBulkModalOpen}
                    onClose={() => setIsBulkModalOpen(false)}
                    onSuccess={() => queryClient.invalidateQueries({ queryKey: ['tasks'] })}
                />
            )}

            {isLoading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
                    <div className="loader" style={{ width: '3rem', height: '3rem' }} />
                </div>
            ) : view === 'board' ? (
                <TaskBoard tasks={tasks} onStatusChange={handleStatusChange} />
            ) : (
                <TaskGraph tasks={tasks} />
            )}
        </DashboardLayout>
    );
};

export default Dashboard;
