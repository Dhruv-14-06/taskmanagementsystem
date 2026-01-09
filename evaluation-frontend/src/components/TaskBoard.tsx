import React, { useState } from 'react';
import {
    DndContext,
    DragOverlay,
    closestCorners,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type DragStartEvent,
    type DragOverEvent,
    type DragEndEvent,
    defaultDropAnimationSideEffects,
    useDroppable
} from '@dnd-kit/core';
import {
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy
} from '@dnd-kit/sortable';
import type { Task, TaskStatus } from '../types/task';
import { TaskCard } from './TaskCard';
import { SortableTask } from './SortableTask';

interface TaskBoardProps {
    tasks: Task[];
    onStatusChange: (taskId: number, newStatus: TaskStatus) => void;
    onEdit: (task: Task) => void;
    onComplete: (task: Task) => void;
    isReadOnly?: boolean;
}

const COLUMNS: { id: TaskStatus; label: string }[] = [
    { id: 'pending', label: 'Pending' },
    { id: 'in_progress', label: 'In Progress' },
    { id: 'blocked', label: 'Blocked' },
    { id: 'completed', label: 'Completed' },
];

interface TaskColumnProps {
    column: { id: TaskStatus; label: string };
    tasks: Task[];
    onEdit: (task: Task) => void;
    onComplete: (task: Task) => void;
    isReadOnly?: boolean;
}

const TaskColumn: React.FC<TaskColumnProps> = ({ column, tasks, onEdit, onComplete, isReadOnly }) => {
    const { setNodeRef } = useDroppable({
        id: column.id,
        disabled: isReadOnly,
    });

    return (
        <div ref={setNodeRef} className="task-column" id={column.id}>
            <div className="column-header">
                <h3>{column.label}</h3>
                <span className="task-count">{tasks.length}</span>
            </div>

            <SortableContext
                id={column.id}
                items={tasks.map((t) => t.id)}
                strategy={verticalListSortingStrategy}
            >
                {tasks.map((task) => (
                    <SortableTask key={task.id} task={task} onEdit={onEdit} onComplete={onComplete} isReadOnly={isReadOnly} />
                ))}
            </SortableContext>
        </div>
    );
};

export const TaskBoard: React.FC<TaskBoardProps> = ({ tasks, onStatusChange, onEdit, onComplete, isReadOnly }) => {
    const [activeTask, setActiveTask] = useState<Task | null>(null);

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    // If ReadOnly, use empty sensors or just don't pass them? 
    // DndContext doesn't support disabled prop directly, but passing empty sensors array effectively disables it.
    // However, keeping sensors but conditionally handling drag start might be better, or just rely on items being disabled.
    // Actually, disabled items in SortableContext are enough. But let's be safe.

    const handleDragStart = (event: DragStartEvent) => {
        const { active } = event;
        const task = tasks.find((t) => t.id === active.id);
        if (task) setActiveTask(task);
    };

    const handleDragOver = (_event: DragOverEvent) => {
        // We can implement logic for moving items between columns here if needed
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        setActiveTask(null);

        if (!over) return;

        const activeId = active.id as number;
        const overId = over.id;

        // Check if we dropped over a column
        const column = COLUMNS.find(col => col.id === overId);
        if (column) {
            onStatusChange(activeId, column.id);
            return;
        }

        // Check if we dropped over another task
        const overTask = tasks.find(t => t.id === overId);
        if (overTask && overTask.status !== tasks.find(t => t.id === activeId)?.status) {
            onStatusChange(activeId, overTask.status);
        }
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
        >
            <div className="task-board">
                {COLUMNS.map((column) => (
                    <TaskColumn
                        key={column.id}
                        column={column}
                        tasks={tasks.filter((t) => t.status === column.id)}
                        onEdit={onEdit}
                        onComplete={onComplete}
                        isReadOnly={isReadOnly}
                    />
                ))}
            </div>

            <DragOverlay dropAnimation={{
                sideEffects: defaultDropAnimationSideEffects({
                    styles: {
                        active: {
                            opacity: '0.5',
                        },
                    },
                }),
            }}>
                {activeTask ? <TaskCard task={activeTask} onEdit={onEdit} onComplete={onComplete} isReadOnly={isReadOnly} /> : null}
            </DragOverlay>
        </DndContext>
    );
};
