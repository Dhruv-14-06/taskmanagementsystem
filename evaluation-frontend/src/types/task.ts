export type TaskStatus = 'pending' | 'in_progress' | 'blocked' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface TaskTag {
    id: string;
    name: string;
    color: string;
}

export interface Task {
    id: string;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    assigned_to: {
        id: string;
        username: string;
        email: string;
    };
    created_by: {
        id: string;
        username: string;
    };
    parent_task: string | null;
    estimated_hours: number;
    actual_hours: number;
    deadline: string;
    tags: TaskTag[];
    is_escalated: boolean; // Flag for auto-escalation
    created_at: string;
    updated_at: string;
}

export interface TaskHistory {
    id: string;
    task: string;
    user: string;
    action: string;
    old_status: TaskStatus;
    new_status: TaskStatus;
    timestamp: string;
}

export interface AnalyticsResponse {
    my_tasks: {
        total: number;
        by_status: Record<TaskStatus, number>;
        overdue_count: number;
        avg_completion_time: string;
    };
    team_tasks: {
        total: number;
        blocked_tasks_needing_attention: Task[];
        priority_distribution: Record<TaskPriority, number>;
    };
    efficiency_score: number;
}
