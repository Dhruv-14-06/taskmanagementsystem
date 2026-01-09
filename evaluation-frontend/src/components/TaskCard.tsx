import React from 'react';
import type { Task } from '../types/task';
import {
    Clock,
    MessageSquare,
    Paperclip,
    TrendingUp,
    CheckCircle
} from 'lucide-react';
import { formatDistanceToNow, isPast, differenceInHours } from 'date-fns';

interface TaskCardProps {
    task: Task;
    onEdit: (task: Task) => void;
    onComplete: (task: Task) => void;
    isReadOnly?: boolean;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, onEdit, onComplete, isReadOnly }) => {
    const isOverdue = task.deadline ? isPast(new Date(task.deadline)) && task.status !== 'completed' : false;
    const hoursRemaining = task.deadline ? differenceInHours(new Date(task.deadline), new Date()) : 999;
    const isUrgent = hoursRemaining <= 24 && hoursRemaining > 0;

    const getPriorityColor = () => {
        if (isOverdue) return 'priority-critical';
        if (isUrgent) return 'priority-high';

        switch (task.priority) {
            case 'critical': return 'priority-critical';
            case 'high': return 'priority-high';
            case 'medium': return 'priority-medium';
            case 'low': return 'priority-low';
            default: return 'priority-low';
        }
    };

    return (
        <div
            className="task-card glass-card"
            onClick={() => !isReadOnly && onEdit(task)}
            style={{ cursor: isReadOnly ? 'default' : 'pointer' }}
        >
            <div className="task-card-header">
                <span className={`priority-badge ${getPriorityColor()}`}>
                    {task.priority_escalated && <TrendingUp size={12} style={{ marginRight: '0.25rem' }} />}
                    {task.priority.toUpperCase()}
                </span>
                <div className="task-assigned">
                    <div className="mini-avatar" title={task.assigned_to}>
                        {task.assigned_to.charAt(0).toUpperCase()}
                    </div>
                    {!isReadOnly && task.status !== 'completed' && (
                        <button
                            className="complete-btn"
                            onClick={(e) => { e.stopPropagation(); onComplete(task); }}
                            title="Complete Task"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent)', marginLeft: '0.5rem', padding: 0 }}
                        >
                            <CheckCircle size={14} />
                        </button>
                    )}
                </div>
            </div>

            <h3 className="task-title">{task.title}</h3>
            <p className="task-desc">{task.description}</p>

            <div className="task-tags">
                {task.tags.map(tag => (
                    <span key={tag.id} className="tag">
                        {tag.name}
                    </span>
                ))}
            </div>

            <div className="task-card-footer">
                <div className={`task-deadline ${isOverdue ? 'overdue' : isUrgent ? 'urgent' : ''}`}>
                    <Clock size={14} />
                    <span>
                        {task.deadline
                            ? (isOverdue ? 'Overdue' : formatDistanceToNow(new Date(task.deadline), { addSuffix: true }))
                            : 'No deadline'}
                    </span>
                </div>

                <div className="task-stats">
                    <span className="stat"><Paperclip size={14} /> 2</span>
                    <span className="stat"><MessageSquare size={14} /> 5</span>
                </div>
            </div>
        </div >
    );
};
