import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { TaskBoard } from '../components/TaskBoard';
import type { Task, TaskStatus } from '../types/task';
import { Button } from '../components/ui';
import { Plus, LayoutGrid, GitGraph, Kanban } from 'lucide-react';
import api from '../api/axios';
import { BulkUpdateModal } from '../components/BulkUpdateModal';
import { CreateTaskModal } from '../components/CreateTaskModal';
import { TaskCompletionModal } from '../components/TaskCompletionModal';
import { TaskGraph } from '../components/TaskGraph';
import { hasUpdatePermission } from '../utils/permissions';
import { useAuth } from '../context/AuthContext';


const Dashboard: React.FC = () => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [completingTask, setCompletingTask] = useState<Task | null>(null);
    const [permissionError, setPermissionError] = useState<string | null>(null);
    const [view, setView] = useState<'board' | 'graph'>('board');

    const { data: tasks = [], isLoading, error } = useQuery({
        queryKey: ['tasks'],
        queryFn: async () => {
            const res = await api.get<Task[]>('/tasks/');
            return res.data;
        },
    });

    const mutation = useMutation({
        mutationFn: async ({ id, status }: { id: number; status: TaskStatus }) => {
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
        onError: (err: any, variables, context) => {
            queryClient.setQueryData(['tasks'], context?.previousTasks);

            // If backend error says actual hours are required to complete
            const errorMsg = err.response?.data?.detail || '';
            if (variables.status === 'completed' && (errorMsg.includes('actual_hours') || errorMsg.includes('hours'))) {
                const task = tasks.find(t => t.id === variables.id);
                if (task) setCompletingTask(task);
            } else {
                console.error('Update failed:', err);
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
        },
    });

    const handleStatusChange = (id: number, status: TaskStatus) => {
        const task = tasks.find(t => t.id === id);
        if (!task) return;

        const permission = hasUpdatePermission(user, task);
        if (!permission.allowed) {
            setPermissionError(permission.reason || 'Permission denied');
            return;
        }

        // If status is changed to completed, open completion modal to enter hours
        if (status === 'completed' && task.status !== 'completed') {
            handleCompleteTask(task);
            return;
        }

        mutation.mutate({ id, status });
    };

    const handleEditTask = (task: Task) => {
        setEditingTask(task);
        setIsCreateModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsCreateModalOpen(false);
        setEditingTask(null);
    };

    const handleCompleteTask = (task: Task) => {
        setCompletingTask(task);
    };

    const handleCloseCompletionModal = () => {
        setCompletingTask(null);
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

                    {user?.role !== 'AUDITOR' && (
                        <>
                            <Button variant="secondary" onClick={() => setIsBulkModalOpen(true)}>
                                <LayoutGrid size={18} />
                                Bulk Update
                            </Button>
                            <Button onClick={() => setIsCreateModalOpen(true)}>
                                <Plus size={18} />
                                Create Task
                            </Button>
                        </>
                    )}
                </div>
            </div>

            {
                permissionError && (
                    <div className="modal-overlay" style={{ zIndex: 1000 }}>
                        <div className="glass-card p-6" style={{ maxWidth: '400px', textAlign: 'center', padding: '2rem' }}>
                            <h3 style={{ color: 'var(--danger)', marginBottom: '1rem' }}>Access Restricted</h3>
                            <p style={{ marginBottom: '1.5rem', opacity: 0.8 }}>{permissionError}</p>
                            <Button onClick={() => setPermissionError(null)}>Got it</Button>
                        </div>
                    </div>
                )
            }

            <CreateTaskModal
                isOpen={isCreateModalOpen}
                onClose={handleCloseModal}
                task={editingTask}
            />

            <TaskCompletionModal
                isOpen={!!completingTask}
                onClose={handleCloseCompletionModal}
                task={completingTask}
            />

            {
                isBulkModalOpen && (
                    <BulkUpdateModal
                        tasks={tasks}
                        isOpen={isBulkModalOpen}
                        onClose={() => setIsBulkModalOpen(false)}
                        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['tasks'] })}
                    />
                )
            }


            {
                isLoading ? (
                    <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
                        <div className="loader" style={{ width: '3rem', height: '3rem' }} />
                    </div>
                ) : error ? (
                    <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
                        <h3 style={{ color: 'var(--danger)', marginBottom: '1rem' }}>
                            {(error as any).response?.status === 429 ? 'Rate Limit Exceeded' : 'Failed to load tasks'}
                        </h3>
                        <p style={{ opacity: 0.8, marginBottom: '1.5rem' }}>
                            {(error as any).response?.status === 429
                                ? 'You have too many requests, try again after 1 hour'
                                : (error instanceof Error ? error.message : 'An error occurred')}
                        </p>
                        {(error as any).response?.status !== 429 && (
                            <Button onClick={() => queryClient.invalidateQueries({ queryKey: ['tasks'] })}>
                                Retry
                            </Button>
                        )}
                    </div>
                ) : tasks.length === 0 ? (
                    <div className="glass-card" style={{ padding: '3rem', textAlign: 'center' }}>
                        <h3 style={{ marginBottom: '1rem', opacity: 0.6 }}>No tasks yet</h3>
                        <p style={{ opacity: 0.5, marginBottom: '1.5rem' }}>
                            Create your first task to get started
                        </p>
                        <Button onClick={() => setIsCreateModalOpen(true)}>
                            <Plus size={18} />
                            Create Task
                        </Button>
                    </div>
                ) : view === 'board' ? (
                    <TaskBoard
                        tasks={tasks}
                        onStatusChange={handleStatusChange}
                        onEdit={handleEditTask}
                        onComplete={handleCompleteTask}
                        isReadOnly={user?.role === 'AUDITOR'}
                    />
                ) : (
                    <TaskGraph tasks={tasks} />
                )
            }
        </DashboardLayout >
    );
};

export default Dashboard;
