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
    defaultDropAnimationSideEffects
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
    onStatusChange: (taskId: string, newStatus: TaskStatus) => void;
}

const COLUMNS: { id: TaskStatus; label: string }[] = [
    { id: 'pending', label: 'Pending' },
    { id: 'in_progress', label: 'In Progress' },
    { id: 'blocked', label: 'Blocked' },
    { id: 'completed', label: 'Completed' },
];

export const TaskBoard: React.FC<TaskBoardProps> = ({ tasks, onStatusChange }) => {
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

        const activeId = active.id as string;
        const overId = over.id as string;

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
                {COLUMNS.map((column) => {
                    const columnTasks = tasks.filter((t) => t.status === column.id);

                    return (
                        <div key={column.id} className="task-column" id={column.id}>
                            <div className="column-header">
                                <h3>{column.label}</h3>
                                <span className="task-count">{columnTasks.length}</span>
                            </div>

                            <SortableContext
                                id={column.id}
                                items={columnTasks.map((t) => t.id)}
                                strategy={verticalListSortingStrategy}
                            >
                                {columnTasks.map((task) => (
                                    <SortableTask key={task.id} task={task} />
                                ))}
                            </SortableContext>
                        </div>
                    );
                })}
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
                {activeTask ? <TaskCard task={activeTask} /> : null}
            </DragOverlay>
        </DndContext>
    );
};
