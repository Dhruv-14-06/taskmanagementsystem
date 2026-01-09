export type TaskStatus = 'pending' | 'in_progress' | 'blocked' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface TaskTag {
    id: number;
    name: string;
}

export interface Task {
    id: number;
    title: string;
    description?: string;
    status: TaskStatus;
    priority: TaskPriority;
    assigned_to: string; // Username string, not object
    created_by: string; // Username string, not object
    parent_task: number | null;
    estimated_hours: string; // Backend returns as decimal string
    actual_hours: string | null;
    deadline: string | null;
    tags: TaskTag[];
    priority_escalated: boolean; // Changed from is_escalated
    created_at: string;
    updated_at?: string;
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
