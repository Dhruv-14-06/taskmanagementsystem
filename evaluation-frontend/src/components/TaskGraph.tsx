import React, { useMemo } from 'react';
import ReactFlow, {
    Background,
    Controls,
    Handle,
    Position,
    type Node,
    type Edge
} from 'reactflow';
import 'reactflow/dist/style.css';
import type { Task } from '../types/task';

const TaskNode = ({ data }: any) => (
    <div className="glass-card p-3 border-2" style={{
        padding: '0.75rem',
        border: '2px solid',
        borderColor: data.status === 'completed' ? 'var(--accent)' : data.status === 'blocked' ? 'var(--danger)' : 'var(--glass-border)',
        minWidth: '150px'
    }}>
        <Handle type="target" position={Position.Top} />
        <div style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.6, marginBottom: '0.25rem' }}>
            {data.priority.toUpperCase()}
        </div>
        <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{data.title}</div>
        <Handle type="source" position={Position.Bottom} />
    </div>
);

const nodeTypes = {
    task: TaskNode,
};

export const TaskGraph: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
    const { nodes, edges } = useMemo(() => {
        const nodes: Node[] = tasks.map((task, index) => ({
            id: task.id,
            type: 'task',
            data: task,
            position: { x: (index % 4) * 250, y: Math.floor(index / 4) * 150 },
        }));

        const edges: Edge[] = tasks
            .filter((task) => task.parent_task)
            .map((task) => ({
                id: `e-${task.parent_task}-${task.id}`,
                source: task.parent_task!,
                target: task.id,
                animated: true,
                style: { stroke: 'var(--primary)' },
            }));

        return { nodes, edges };
    }, [tasks]);

    return (
        <div style={{ width: '100%', height: '500px', background: 'rgba(0,0,0,0.2)', borderRadius: '1.5rem', overflow: 'hidden' }}>
            <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                fitView
            >
                <Background color="#ffffff" style={{ opacity: 0.05 }} />
                <Controls />
            </ReactFlow>
        </div>
    );
};
