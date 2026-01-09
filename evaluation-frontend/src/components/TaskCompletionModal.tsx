import React, { useState } from 'react';
import { X, CheckCircle } from 'lucide-react';
import { Button, Input } from '../components/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import type { Task } from '../types/task';

interface TaskCompletionModalProps {
    isOpen: boolean;
    onClose: () => void;
    task: Task | null;
}

export const TaskCompletionModal: React.FC<TaskCompletionModalProps> = ({ isOpen, onClose, task }) => {
    const queryClient = useQueryClient();
    const [actualHours, setActualHours] = useState('');
    const [error, setError] = useState('');

    const mutation = useMutation({
        mutationFn: async ({ id, hours }: { id: number; hours: string }) => {
            const res = await api.patch(`/tasks/${id}/`, {
                status: 'completed',
                actual_hours: hours // Send as string or number depending on backend, defined as string in types
            });
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
            onClose();
            setActualHours('');
        },
        onError: (err: any) => {
            setError(err.response?.data?.detail || 'Failed to complete task');
        },
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!actualHours) {
            setError('Please enter actual hours spent.');
            return;
        }
        if (!task) return;

        mutation.mutate({ id: task.id, hours: actualHours });
    };

    if (!isOpen || !task) return null;

    return (
        <div className="modal-overlay">
            <div className="glass-card modal-content" style={{ maxWidth: '400px', width: '100%', padding: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h2 className="gradient-text">Complete Task</h2>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                        <X size={24} />
                    </button>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                    <h4 style={{ marginBottom: '0.5rem' }}>{task.title}</h4>
                    <p style={{ opacity: 0.7, fontSize: '0.875rem' }}>Enter the actual time spent to complete this task.</p>
                </div>

                <form onSubmit={handleSubmit}>
                    <Input
                        label="Actual Hours"
                        type="number"
                        placeholder="e.g. 5.5"
                        value={actualHours}
                        onChange={(e) => setActualHours(e.target.value)}
                        min="0"
                        step="0.1"
                        required
                    />

                    {error && (
                        <div style={{ color: 'var(--danger)', marginTop: '0.5rem', fontSize: '0.875rem' }}>
                            {error}
                        </div>
                    )}

                    <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                        <Button type="button" variant="secondary" onClick={onClose} style={{ flex: 1 }}>
                            Cancel
                        </Button>
                        <Button type="submit" isLoading={mutation.isPending} style={{ flex: 1 }}>
                            <CheckCircle size={18} />
                            Complete
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
};
