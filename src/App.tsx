import { useCallback, useRef } from 'react'
import {
  ReactFlowProvider,
  ReactFlow,
  Background,
  BackgroundVariant,
  MiniMap,
  Controls,
  addEdge,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  useReactFlow,
  type Node,
  type Edge,
  type Connection,
  type NodeTypes,
} from '@xyflow/react'

type AgentNodeData = { label: string; subtitle?: string }

type DragPayload = {
  type:
    | 'dataDiscovery'
    | 'discovery'
    | 'planner'
    | 'mapping'
    | 'validation'
    | 'execution'
    | 'orchestrator'
  label: string
}

const PALETTE: DragPayload[] = [
  { type: 'dataDiscovery', label: 'Data Discovery Agent' },
  { type: 'discovery',     label: 'Discovery Agent' },
  { type: 'planner',       label: 'Planner Agent' },
  { type: 'mapping',       label: 'Mapping Agent' },
  { type: 'validation',    label: 'Validation Agent' },
  { type: 'execution',     label: 'Execution Agent' },
  { type: 'orchestrator',  label: 'Execution Orchestrator' },
]

const DND_MIME = 'application/xyflow-node'

function AgentNode({ data }: { data: AgentNodeData }) {
  return (
    <div style={{
      background: '#fff',
      border: '1px solid #e5e7eb',
      borderRadius: 12,
      padding: '10px 12px',
      minWidth: 200,
      boxShadow: '0 1px 2px rgba(0,0,0,0.06)'
    }}>
      <div style={{ fontSize: 10, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>
        Agent
      </div>
      <div style={{ fontWeight: 600, color: '#111827' }}>{data.label}</div>
      {data.subtitle && (
        <div style={{ fontSize: 11, color: '#6b7280', marginTop: 4 }}>{data.subtitle}</div>
      )}
    </div>
  )
}

function NodeWithHandles(props: { data: AgentNodeData }) {
  return (
    <div style={{ position: 'relative' }}>
      <Handle type="target" position={Position.Left} />
      <AgentNode {...props} />
      <Handle type="source" position={Position.Right} />
    </div>
  )
}

const nodeTypes: NodeTypes = { agent: NodeWithHandles }

function Sidebar() {
  const onDragStart = (e: React.DragEvent<HTMLDivElement>, payload: DragPayload) => {
    e.dataTransfer.setData(DND_MIME, JSON.stringify(payload))
    e.dataTransfer.effectAllowed = 'move'
  }

  return (
    <aside style={{ width: 240, padding: 16, borderRight: '1px solid #e5e7eb', background: '#fafafa' }}>
      <h3 style={{ margin: '0 0 12px 0' }}>Agents</h3>
      <div style={{ display: 'grid', gap: 8 }}>
        {PALETTE.map((n) => (
          <div
            key={n.type}
            draggable
            onDragStart={(e) => onDragStart(e, n)}
            style={{
              padding: '8px 10px',
              background: '#111827',
              color: '#fff',
              borderRadius: 10,
              cursor: 'grab',
              userSelect: 'none'
            }}
          >
            {n.label}
          </div>
        ))}
      </div>
      <p style={{ fontSize: 12, color: '#6b7280', marginTop: 12 }}>
        Drag an agent onto the canvas. Connect nodes by dragging between the circular handles.
      </p>
    </aside>
  )
}

function Canvas() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<AgentNodeData>>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const { screenToFlowPosition, fitView } = useReactFlow<Node<AgentNodeData>, Edge>()
  const wrapperRef = useRef<HTMLDivElement | null>(null)

  const onConnect = useCallback(
    (params: Edge | Connection) =>
      setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
    [setEdges]
  )

  const onDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {

    console.log('drop!', event.dataTransfer.types)
    event.preventDefault()
    const wrapper = wrapperRef.current
    if (!wrapper) return

    const bounds = wrapper.getBoundingClientRect()
    const raw = event.dataTransfer.getData(DND_MIME)
    if (!raw) return

    let meta: DragPayload
    try {
      meta = JSON.parse(raw) as DragPayload
    } catch {
      return
    }

    const position = screenToFlowPosition({
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
    })

    const id = `${meta.type}-${Date.now()}-${Math.round(Math.random() * 1000)}`
    const subtitleMap: Record<DragPayload['type'], string> = {
      dataDiscovery: 'Autonomous profiling & insights',
      discovery: 'Connect to sources & profile',
      planner: 'Create migration plans',
      mapping: 'Define transforms & mappings',
      validation: 'Validate data quality',
      execution: 'Run ETL / Jobs (Databricks)',
      orchestrator: 'Enterprise orchestration',
    }

    const newNode: Node<AgentNodeData> = {
      id,
      type: 'agent',
      position,
      data: { label: meta.label, subtitle: subtitleMap[meta.type] },
    }

    console.log('Adding new node:', newNode)
    setNodes((nds) => {
      const updated = nds.concat(newNode)
      console.log('Updated nodes:', updated)
      return updated
    })
    // keep new nodes in view
    setTimeout(() => fitView({ padding: 0.2, duration: 200 }), 0)
  }, [screenToFlowPosition, setNodes, fitView])

  const onDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()               // REQUIRED so dropping is allowed
    event.dataTransfer.dropEffect = 'move'
  }, [])

  // Save workflow to backend API
  const handleSaveWorkflow = async () => {
    const workflow = {
      nodes,
      edges,
      timestamp: new Date().toISOString(),
    };
    try {
      const res = await fetch('http://localhost:3008/api/workflows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workflow),
      });
      if (res.ok) {
        alert('Workflow saved to server!');
      } else {
        alert('Failed to save workflow.');
      }
    } catch (err) {
      alert('Error saving workflow: ' + err);
    }
  }

  return (
    <div style={{ display: 'flex', height: '100%', width: '100%' }}>
      <Sidebar />
      <div
        style={{ width: '80vw', height: '100vh', position: 'relative' }}
        ref={wrapperRef}
      >
        <button
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            zIndex: 10,
            padding: '8px 16px',
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            cursor: 'pointer',
            fontWeight: 600,
            boxShadow: '0 1px 2px rgba(0,0,0,0.08)'
          }}
          onClick={handleSaveWorkflow}
        >
          Save Workflow
        </button>
        <ReactFlow<Node<AgentNodeData>, Edge>
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
          onDrop={onDrop}
          onDragOver={onDragOver}
          proOptions={{ hideAttribution: true }}
        >
          <MiniMap zoomable pannable />
          <Controls />
          <Background variant={BackgroundVariant.Dots} gap={18} size={1} />
        </ReactFlow>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <div style={{ height: '100vh' }}>
      <ReactFlowProvider>
        <Canvas />
      </ReactFlowProvider>
    </div>
  )
}
