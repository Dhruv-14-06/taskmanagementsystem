import React from 'react';
import type { Task } from '../types/task';
import {
    Clock,
    MessageSquare,
    Paperclip,
    TrendingUp
} from 'lucide-react';
import { formatDistanceToNow, isPast, differenceInHours } from 'date-fns';

interface TaskCardProps {
    task: Task;
    onClick?: () => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, onClick }) => {
    const isOverdue = isPast(new Date(task.deadline)) && task.status !== 'completed';
    const hoursRemaining = differenceInHours(new Date(task.deadline), new Date());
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
        <div className="task-card glass-card" onClick={onClick}>
            <div className="task-card-header">
                <span className={`priority-badge ${getPriorityColor()}`}>
                    {task.is_escalated && <TrendingUp size={12} style={{ marginRight: '0.25rem' }} />}
                    {task.priority.toUpperCase()}
                </span>
                <div className="task-assigned">
                    <div className="mini-avatar" title={task.assigned_to.username}>
                        {task.assigned_to.username.charAt(0).toUpperCase()}
                    </div>
                </div>
            </div>

            <h3 className="task-title">{task.title}</h3>
            <p className="task-desc">{task.description}</p>

            <div className="task-tags">
                {task.tags.map(tag => (
                    <span key={tag.id} className="tag" style={{ borderLeftColor: tag.color }}>
                        {tag.name}
                    </span>
                ))}
            </div>

            <div className="task-card-footer">
                <div className={`task-deadline ${isOverdue ? 'overdue' : isUrgent ? 'urgent' : ''}`}>
                    <Clock size={14} />
                    <span>
                        {isOverdue ? 'Overdue' : formatDistanceToNow(new Date(task.deadline), { addSuffix: true })}
                    </span>
                </div>

                <div className="task-stats">
                    <span className="stat"><Paperclip size={14} /> 2</span>
                    <span className="stat"><MessageSquare size={14} /> 5</span>
                </div>
            </div>
        </div>
    );
};
