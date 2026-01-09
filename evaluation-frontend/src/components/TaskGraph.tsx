import React, { useMemo } from 'react';
import ReactFlow, {
    Background,
    Controls,
    Handle,
    Position,
    type Node,
    type Edge,
    MarkerType
} from 'reactflow';
import dagre from 'dagre';
import 'reactflow/dist/style.css';
import type { Task } from '../types/task';

const TaskNode = ({ data }: any) => (
    <div className="glass-card p-3 border-2" style={{
        padding: '0.75rem',
        border: '2px solid',
        borderColor: data.status === 'completed' ? 'var(--accent)' : data.status === 'blocked' ? 'var(--danger)' : 'var(--glass-border)',
        minWidth: '150px',
        backgroundColor: 'rgba(30, 41, 59, 0.8)', // Improved visibility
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

const getLayoutedElements = (nodes: Node[], edges: Edge[]) => {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));

    const nodeWidth = 200;
    const nodeHeight = 100;

    dagreGraph.setGraph({ rankdir: 'TB', ranksep: 100, nodesep: 50 });

    nodes.forEach((node) => {
        dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
    });

    edges.forEach((edge) => {
        dagreGraph.setEdge(edge.source, edge.target);
    });

    dagre.layout(dagreGraph);

    const layoutedNodes = nodes.map((node) => {
        const nodeWithPosition = dagreGraph.node(node.id);
        return {
            ...node,
            position: {
                x: nodeWithPosition.x - nodeWidth / 2,
                y: nodeWithPosition.y - nodeHeight / 2,
            },
        };
    });

    return { nodes: layoutedNodes, edges };
};

export const TaskGraph: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
    const { nodes, edges } = useMemo(() => {
        const initialNodes: Node[] = tasks.map((task) => ({
            id: String(task.id),
            type: 'task',
            data: task,
            position: { x: 0, y: 0 }, // Position will be set by dagre
        }));

        const initialEdges: Edge[] = tasks
            .filter((task) => task.parent_task)
            .map((task) => ({
                id: `e-${task.parent_task}-${task.id}`,
                source: String(task.parent_task!),
                target: String(task.id),
                type: 'smoothstep',
                animated: true,
                style: { stroke: '#6366f1', strokeWidth: 2 }, // Using explicit hex for visibility
                markerEnd: {
                    type: MarkerType.ArrowClosed,
                    color: '#6366f1',
                },
            }));

        return getLayoutedElements(initialNodes, initialEdges);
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
