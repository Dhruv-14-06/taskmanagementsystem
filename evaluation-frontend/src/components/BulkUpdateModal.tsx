import React, { useState } from 'react';
import type { Task, TaskStatus } from '../types/task';
import { Button } from './ui';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import api from '../api/axios';

interface BulkUpdateModalProps {
    tasks: Task[];
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export const BulkUpdateModal: React.FC<BulkUpdateModalProps> = ({
    tasks,
    isOpen,
    onClose,
    onSuccess
}) => {
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [newStatus, setNewStatus] = useState<TaskStatus>('completed');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    if (!isOpen) return null;

    const toggleTask = (id: number) => {
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const validateUpdate = () => {
        if (newStatus === 'completed') {
            const selectedTasks = tasks.filter(t => selectedIds.includes(t.id));

            for (const task of selectedTasks) {
                // If updating a parent to completed
                const children = tasks.filter(t => t.parent_task === task.id);
                const activeChildren = children.filter(c => c.status === 'in_progress' || c.status === 'blocked');

                if (activeChildren.length > 0) {
                    return `Cannot complete "${task.title}" because it has active subtasks (${activeChildren.length}).`;
                }
            }
        }
        return null;
    };

    const handleBulkUpdate = async () => {
        const validationError = validateUpdate();
        if (validationError) {
            setError(validationError);
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            await api.post('/tasks/bulk-update/', {
                task_ids: selectedIds,
                status: newStatus
            });
            onSuccess();
            onClose();
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Bulk update failed.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content glass-card p-8 w-full max-w-2xl" style={{ padding: '2rem', maxWidth: '600px', width: '100%' }}>
                <div className="flex justify-between items-center mb-6" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h2>Bulk Status Update</h2>
                    <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full">
                        <X size={24} />
                    </button>
                </div>

                <div className="mb-6">
                    <label className="input-label">Select New Status</label>
                    <select
                        className="input-field"
                        value={newStatus}
                        onChange={(e) => setNewStatus(e.target.value as TaskStatus)}
                    >
                        <option value="pending">Pending</option>
                        <option value="in_progress">In Progress</option>
                        <option value="blocked">Blocked</option>
                        <option value="completed">Completed</option>
                    </select>
                </div>

                <div className="task-selector mb-6" style={{ maxHeight: '300px', overflowY: 'auto', background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '0.75rem', marginBottom: '1.5rem' }}>
                    {tasks.map(task => (
                        <div
                            key={task.id}
                            className={`select-item p-3 mb-2 rounded-lg cursor-pointer flex items-center gap-3 ${selectedIds.includes(task.id) ? 'selected' : ''}`}
                            style={{
                                padding: '0.75rem',
                                marginBottom: '0.5rem',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.75rem',
                                background: selectedIds.includes(task.id) ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                                border: selectedIds.includes(task.id) ? '1px solid var(--primary)' : '1px solid transparent'
                            }}
                            onClick={() => toggleTask(task.id)}
                        >
                            {selectedIds.includes(task.id) ? <CheckCircle2 size={18} color="var(--primary)" /> : <div style={{ width: 18, height: 18, border: '2px solid var(--glass-border)', borderRadius: '4px' }} />}
                            <span style={{ fontSize: '0.875rem' }}>{task.title}</span>
                        </div>
                    ))}
                </div>

                {error && (
                    <div className="error-box p-4 rounded-lg flex gap-3 mb-6" style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger)', color: 'var(--danger)', display: 'flex', gap: '0.75rem', marginBottom: '1.5rem' }}>
                        <AlertCircle size={20} />
                        <p style={{ fontSize: '0.875rem' }}>{error}</p>
                    </div>
                )}

                <div className="flex gap-4 justify-end" style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                    <Button variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button
                        disabled={selectedIds.length === 0}
                        isLoading={isLoading}
                        onClick={handleBulkUpdate}
                    >
                        Update {selectedIds.length} Tasks
                    </Button>
                </div>
            </div>
        </div>
    );
};
