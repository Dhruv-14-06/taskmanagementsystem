import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Task } from '../types/task';
import { TaskCard } from './TaskCard';

interface SortableTaskProps {
    task: Task;
    onEdit: (task: Task) => void;
    onComplete: (task: Task) => void;
    isReadOnly?: boolean;
}

export const SortableTask: React.FC<SortableTaskProps> = ({ task, onEdit, onComplete, isReadOnly }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: task.id,
        data: { task },
        disabled: isReadOnly
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
            <TaskCard task={task} onEdit={onEdit} onComplete={onComplete} isReadOnly={isReadOnly} />
        </div>
    );
};
