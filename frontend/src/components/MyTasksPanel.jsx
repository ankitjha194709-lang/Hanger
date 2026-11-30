import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { useWorkflow } from '../context/WorkflowContext';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, XCircle, Navigation, Clock, User, Plane, X } from 'lucide-react';

export default function MyTasksPanel({ onClose }) {
  const [tasks, setTasks] = useState([]);
  const [socket, setSocket] = useState(null);
  const { startWorkflow } = useWorkflow();
  const navigate = useNavigate();

  useEffect(() => {
    // Fetch initial tasks
    const fetchTasks = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/tasks');
        const data = await res.json();
        // Filter tasks assigned to 'admin'
        const myTasks = data.tasks.filter(t => t.agentId === 'admin').sort((a,b) => new Date(b.assignedAt) - new Date(a.assignedAt));
        setTasks(myTasks);
      } catch (err) {
        console.error('Failed to fetch tasks', err);
      }
    };
    fetchTasks();

    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    newSocket.on('task_assigned', (task) => {
      if (task.agentId === 'admin') {
        setTasks(prev => [task, ...prev]);
      }
    });

    newSocket.on('task_status_changed', (updatedTask) => {
      if (updatedTask.agentId === 'admin') {
        setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
      }
    });

    return () => newSocket.disconnect();
  }, []);

  const handleStatusUpdate = (taskId, status) => {
    if (socket) {
      socket.emit('task_response', { taskId, status });
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'accepted': return <span className="flex items-center gap-1 text-[10px] font-bold text-success"><CheckCircle2 size={12}/> ACCEPTED</span>;
      case 'rejected': return <span className="flex items-center gap-1 text-[10px] font-bold text-destructive"><XCircle size={12}/> REJECTED</span>;
      case 'completed': return <span className="flex items-center gap-1 text-[10px] font-bold text-primary"><CheckCircle2 size={12}/> COMPLETED</span>;
      default: return <span className="flex items-center gap-1 text-[10px] font-bold text-yellow-500"><Clock size={12}/> PENDING</span>;
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 w-[300px] bg-card border-l border-border shadow-2xl z-[100] flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-border bg-muted/50">
        <h2 className="font-semibold text-foreground flex items-center gap-2">
          <User size={18} className="text-primary" /> My Tasks
        </h2>
        <button onClick={onClose} className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground">
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-4">
        {tasks.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground mt-10">No tasks assigned.</p>
        ) : (
          tasks.map(task => (
            <div key={task.id} className="bg-background border border-border rounded-md p-4 shadow-sm flex flex-col">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-semibold text-foreground text-sm flex items-center gap-1.5">
                  <Plane size={14} className="text-primary" /> {task.notes}
                </h3>
                {getStatusBadge(task.status)}
              </div>
              
              <div className="text-xs text-muted-foreground space-y-1 mb-3">
                <p><strong className="text-foreground">Customer:</strong> {task.customerData}</p>
                <p><strong className="text-foreground">Route:</strong> {task.taskDetails?.origin || 'ANY'} - {task.taskDetails?.destination || 'ANY'}</p>
                <p><strong className="text-foreground">Date:</strong> {task.taskDetails?.date || 'ANY'}</p>
                <p><strong className="text-foreground">Pax:</strong> {task.taskDetails?.adults || 1}A, {task.taskDetails?.children || 0}C, {task.taskDetails?.infants || 0}I</p>
                {task.taskDetails?.description && (
                  <p className="italic bg-muted p-1.5 rounded mt-1">"{task.taskDetails.description}"</p>
                )}
              </div>

              <div className="flex flex-wrap gap-2 mt-auto pt-2 border-t border-border">
                {task.status === 'pending' && (
                  <>
                    <button onClick={() => handleStatusUpdate(task.id, 'accepted')} className="flex-1 bg-success/10 hover:bg-success/20 text-success border border-success/20 px-2 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1">
                      <CheckCircle2 size={12}/> Accept
                    </button>
                    <button onClick={() => handleStatusUpdate(task.id, 'rejected')} className="flex-1 bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/20 px-2 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1">
                      <XCircle size={12}/> Reject
                    </button>
                  </>
                )}
                {task.status === 'accepted' && (
                  <>
                    <button 
                      onClick={() => {
                        startWorkflow(task, { name: task.customerData, phone: task.taskDetails?.phone || '', email: task.taskDetails?.email || '' });
                        navigate('/fare-search');
                        onClose();
                      }}
                      className="w-full bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 px-2 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1"
                    >
                      <Navigation size={12}/> Start Booking Flow
                    </button>
                    <button onClick={() => handleStatusUpdate(task.id, 'completed')} className="w-full mt-1 bg-success/10 hover:bg-success/20 text-success border border-success/20 px-2 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1">
                      <CheckCircle2 size={12}/> Mark Complete
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
