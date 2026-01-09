import React, { useState, useEffect } from 'react';
import { X, Calendar, AlertCircle, User as UserIcon, GitMerge } from 'lucide-react';
import { Button, Input } from '../components/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import type { TaskPriority, Task } from '../types/task';
import type { User } from '../types/auth';

interface CreateTaskModalProps {
    isOpen: boolean;
    onClose: () => void;
    task?: Task | null; // Added task prop
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({ isOpen, onClose, task }) => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [error, setError] = useState('');

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        priority: 'medium' as TaskPriority,
        estimated_hours: '',
        deadline: '',
        tags: [] as number[], // Array of tag IDs
        assigned_to: '' as string | number, // Changed to allow selection
        parent_task: '' as string | number, // New field
    });

    // Fetch Developers
    const { data: users = [] } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await api.get<User[]>('/accounts/users/');
            return res.data;
        },
        enabled: isOpen,
    });

    // Populate form data when task prop changes
    useEffect(() => {
        if (task && isOpen) {
            // Find user ID from username
            const assignedUser = users.find(u => u.username === task.assigned_to);

            setFormData({
                title: task.title,
                description: task.description || '',
                priority: task.priority,
                estimated_hours: task.estimated_hours,
                deadline: task.deadline ? task.deadline.slice(0, 16) : '', // Format for datetime-local
                tags: task.tags.map(t => t.id),
                assigned_to: assignedUser ? assignedUser.id! : '',
                parent_task: task.parent_task || '',
            });
        } else if (!task && isOpen) {
            // Reset form for create mode
            setFormData({
                title: '',
                description: '',
                priority: 'medium',
                estimated_hours: '',
                deadline: '',
                tags: [],
                assigned_to: '',
                parent_task: '',
            });
        }
    }, [task, isOpen, users]); // Depend on users to map assigned_to correctly

    // Fetch Tasks for Parent selection
    const { data: existingTasks = [] } = useQuery({
        queryKey: ['tasks'],
        queryFn: async () => {
            const res = await api.get<Task[]>('/tasks/');
            return res.data;
        },
        enabled: isOpen,
    });

    // Fetch Profile to better handle default assignment (Only for Create Mode)
    useEffect(() => {
        const fetchProfile = async () => {
            if (isOpen && !task && !formData.assigned_to) { // Only fetch if NOT editing
                try {
                    // Start: Developer Auto-assign Logic
                    if (user?.role === 'DEVELOPER') {
                        setFormData(prev => ({ ...prev, assigned_to: user.id! }));
                        return;
                    }
                    // End: Developer Auto-assign Logic

                    const res = await api.get<User>('/accounts/me/');
                    if (res.data?.id) {
                        setFormData(prev => ({ ...prev, assigned_to: res.data.id! }));
                    } else if (user?.id) {
                        setFormData(prev => ({ ...prev, assigned_to: user.id! }));
                    }
                } catch (e) {
                    console.error("Failed to fetch profile", e);
                    if (user?.id) setFormData(prev => ({ ...prev, assigned_to: user.id! }));
                }
            }
        };
        fetchProfile();
    }, [isOpen, user, task, formData.assigned_to]); // Added task to dependency

    const developers = users.filter(u => u.role === 'DEVELOPER' || u.role === 'MANAGER');

    const mutation = useMutation({
        mutationFn: async (taskData: any) => {
            const payload = {
                ...taskData,
                parent_task: taskData.parent_task ? Number(taskData.parent_task) : null,
                assigned_to: Number(taskData.assigned_to),
            };

            if (task?.id) {
                // Edit Mode
                const res = await api.put(`/tasks/${task.id}/`, payload);
                return res.data;
            } else {
                // Create Mode
                const res = await api.post('/tasks/', payload);
                return res.data;
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
            onClose();
        },
        onError: (err: any) => {
            setError(err.response?.data?.detail || 'Failed to save task');
        },
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!formData.assigned_to) {
            setError('Please assign the task to a user.');
            return;
        }

        mutation.mutate({
            ...formData,
            status: task?.status || 'pending', // Preserve status on edit
        });
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay">
            <div className="glass-card modal-content" style={{ maxWidth: '600px', width: '100%', padding: '2rem', maxHeight: '90vh', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h2 className="gradient-text">{task ? 'Edit Task' : 'Create New Task'}</h2>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <Input
                        label="Task Title"
                        placeholder="e.g. Implement Login Page"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        required
                    />

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="input-group">
                            <label className="input-label">Priority</label>
                            <select
                                className="input-field"
                                value={formData.priority}
                                onChange={(e) => setFormData({ ...formData, priority: e.target.value as TaskPriority })}
                            >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                                <option value="critical">Critical</option>
                            </select>
                        </div>

                        <Input
                            label="Estimated Hours"
                            type="number"
                            placeholder="e.g. 4.5"
                            value={formData.estimated_hours}
                            onChange={(e) => setFormData({ ...formData, estimated_hours: e.target.value })}
                            min="0"
                            step="0.1"
                        />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="input-group">
                            <label className="input-label">Assigned To</label>
                            <div className="input-wrapper">
                                <UserIcon size={18} className="input-icon" />
                                {user?.role === 'DEVELOPER' ? (
                                    <div className="input-field with-icon" style={{ display: 'flex', alignItems: 'center', opacity: 0.7 }}>
                                        {user.username} (You)
                                    </div>
                                ) : (
                                    <select
                                        className="input-field with-icon"
                                        value={formData.assigned_to}
                                        onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value })}
                                        required
                                    >
                                        <option value="">Select User</option>
                                        {developers.map(dev => (
                                            <option key={dev.id} value={dev.id}>
                                                {dev.username} ({dev.role})
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </div>
                        </div>

                        <div className="input-group">
                            <label className="input-label">Parent Task (Optional)</label>
                            <div className="input-wrapper">
                                <GitMerge size={18} className="input-icon" />
                                <select
                                    className="input-field with-icon"
                                    value={formData.parent_task}
                                    onChange={(e) => setFormData({ ...formData, parent_task: e.target.value })}
                                >
                                    <option value="">None</option>
                                    {existingTasks.map(t => (
                                        <option key={t.id} value={t.id}>
                                            #{t.id} {t.title.substring(0, 30)}{t.title.length > 30 ? '...' : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="input-group">
                        <label className="input-label">Deadline</label>
                        <div className="input-wrapper">
                            <Calendar size={18} className="input-icon" />
                            <input
                                type="datetime-local"
                                className="input-field with-icon"
                                value={formData.deadline}
                                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="input-group">
                        <label className="input-label">Description</label>
                        <textarea
                            className="input-field"
                            rows={4}
                            placeholder="Describe the task details..."
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            style={{ resize: 'vertical', minHeight: '100px' }}
                        />
                    </div>

                    {error && (
                        <div className="error-message mb-4" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                            <AlertCircle size={16} />
                            {error}
                        </div>
                    )}

                    <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                        <Button type="button" variant="secondary" onClick={onClose} style={{ flex: 1 }}>
                            Cancel
                        </Button>
                        <Button type="submit" isLoading={mutation.isPending} style={{ flex: 1 }}>
                            {task ? 'Edit Task' : 'Create Task'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
};
