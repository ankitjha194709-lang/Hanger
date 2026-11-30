import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWorkflow } from '../context/WorkflowContext';
import { Trophy, MessageSquare, Kanban, DollarSign, Target, Send, Hash, Users, Network, Crown, Plane, TrendingUp, CheckCircle, XCircle, Clock, Navigation } from 'lucide-react';
import { TicketCard, MonoLabel, SectionTitle } from '../components/hanger/ui';
import { SplitFlap } from '../components/hanger/split-flap';
import { currency } from '../lib/hanger';

const RANK_LABEL = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

export default function TeamHub() {
  const { user } = useAuth();
  const { startWorkflow } = useWorkflow();
  const navigate = useNavigate();
  const [socket, setSocket] = useState(null);
  const [hubState, setHubState] = useState({
    scoreboard: [],
    channels: []
  });
  
  const [tasks, setTasks] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState(null);
  
  const [assignTaskForm, setAssignTaskForm] = useState({ 
    title: '', 
    customer: '',
    phone: '',
    email: '',
    origin: '',
    destination: '',
    itinerary: 'one-way',
    date: '',
    returnDate: '',
    adults: 1,
    children: 0,
    infants: 0,
    flexible: 0,
    priority: 'Medium',
    preferredAirlines: '',
    description: ''
  });
  const [isAssigning, setIsAssigning] = useState(false);

  useEffect(() => {
    // Connect to local Socket.io server
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    fetch('http://localhost:5000/api/teamhub/state')
      .then(res => res.json())
      .then(data => {
        if(data.scoreboard) {
          setHubState(data);
        }
      })
      .catch(console.error);

    fetch('http://localhost:5000/api/tasks')
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.tasks)) {
          setTasks(data.tasks);
        } else if (Array.isArray(data)) {
          setTasks(data); // Fallback just in case
        }
      })
      .catch(console.error);

    // Listen for real-time updates
    newSocket.on('teamhub_update', (newState) => {
      setHubState(newState);
    });
    
    newSocket.on('task_assigned', (task) => {
      setTasks(prev => [task, ...prev]);
    });

    newSocket.on('task_status_changed', (updatedTask) => {
      setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
    });

    return () => newSocket.disconnect();
  }, []);

  const scoreboardSorted = [...hubState.scoreboard];
  if (scoreboardSorted.length > 0 && !scoreboardSorted.find(a => a.id === 'admin')) {
    scoreboardSorted.push({ id: 'admin', agentName: 'Admin', role: 'Admin', revenue: 0, activeLeads: 0, status: 'online' });
  }
  scoreboardSorted.sort((a,b) => b.revenue - a.revenue);
  
  const getStatusIcon = (status) => {
    switch(status) {
      case 'accepted': return <CheckCircle className="text-success" size={16} />;
      case 'rejected': return <XCircle className="text-destructive" size={16} />;
      default: return <Clock className="text-yellow-500" size={16} />;
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-6 flex h-full flex-col overflow-hidden">
      <header className="mb-6 shrink-0">
        <MonoLabel>Performance</MonoLabel>
        <h1 className="mt-1 font-display text-3xl font-semibold uppercase tracking-signage text-foreground">
          Team hub
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Live scoreboard and task assignment tracking.
        </p>
      </header>

      <div className="flex-1 flex gap-6 overflow-x-auto min-h-0 custom-scrollbar">
        
        {/* Left Column: Live Scoreboard */}
        <div className="w-[350px] flex flex-col shrink-0 min-h-0">
          <SectionTitle className="mb-3">Live Standings</SectionTitle>
          <div className="overflow-hidden rounded-lg bg-terminal p-5 text-terminal-foreground shadow-inner flex-1 flex flex-col min-h-0">
            <div className="mb-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-terminal-foreground/70">
                <span className="size-1.5 animate-pulse rounded-full bg-terminal-foreground" />
                Live standings
              </div>
            </div>

            <div className="space-y-2.5 overflow-y-auto terminal-scrollbar pr-2 flex-1">
              {scoreboardSorted.map((a, i) => (
                <div
                  key={a.id}
                  onClick={() => setSelectedAgent(a)}
                  className="flex items-center gap-4 rounded-md border border-terminal-foreground/15 bg-black/30 px-3 py-3 cursor-pointer hover:bg-black/50 transition-colors"
                >
                  <span
                    className={`w-7 shrink-0 font-mono text-lg ${i === 0 ? 'text-terminal-foreground' : 'text-terminal-foreground/50'}`}
                  >
                    {RANK_LABEL[i] || `${i+1}th`}
                  </span>
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    {i === 0 && <Crown className="size-4 text-terminal-foreground" strokeWidth={2} />}
                    <span className="truncate font-mono text-sm tracking-wide text-terminal-foreground">
                      {a.agentName}
                    </span>
                  </div>
                  <div className="shrink-0">
                    <SplitFlap
                      value={`${(a.revenue / 1000).toFixed(1)}K`}
                      size="sm"
                      label={`${a.agentName} revenue ${currency(a.revenue)}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Task Assigned Dashboard */}
        <div className="flex-1 flex flex-col min-h-0 min-w-[600px]">
          <SectionTitle className="mb-3">Tasks Assigned</SectionTitle>
          <TicketCard className="p-0 flex flex-col h-full overflow-hidden">
            <div className="p-4 border-b border-border bg-card flex justify-between items-center shrink-0">
              <MonoLabel>Dispatched Tasks</MonoLabel>
              <span className="flex size-5 items-center justify-center rounded-full bg-muted font-mono text-[10px] text-muted-foreground">
                {tasks.length}
              </span>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
              {tasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground opacity-50">
                  <Plane size={40} className="mb-3" />
                  <p className="text-sm">No tasks assigned yet.</p>
                </div>
              ) : (
                tasks.map(task => {
                  const agent = scoreboardSorted.find(a => a.id === task.agentId);
                  return (
                    <div key={task.id} className="bg-background border border-border rounded-md p-4 shadow-sm flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-foreground">{task.taskDetails?.title || task.notes || 'Task'}</h4>
                          <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                            task.taskDetails?.priority === 'High' ? 'bg-red-500/10 text-red-500' :
                            task.taskDetails?.priority === 'Low' ? 'bg-blue-500/10 text-blue-500' :
                            'bg-yellow-500/10 text-yellow-500'
                          }`}>
                            {task.taskDetails?.priority || 'Medium'}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          <span className="font-medium text-foreground">Customer:</span> {task.customerData} • 
                          <span className="font-medium text-foreground ml-2">Phone:</span> {task.taskDetails?.phone || 'N/A'} • 
                          <span className="font-medium text-foreground ml-2">Email:</span> {task.taskDetails?.email || 'N/A'}
                        </p>
                        <div className="text-xs text-muted-foreground flex flex-wrap gap-4 mb-2">
                          <span><span className="font-medium">Route:</span> {task.taskDetails?.origin || 'ANY'} - {task.taskDetails?.destination || 'ANY'}</span>
                          <span><span className="font-medium">Itinerary:</span> {task.taskDetails?.itinerary}</span>
                          <span><span className="font-medium">Date:</span> {task.taskDetails?.date || 'N/A'} {task.taskDetails?.flexible > 0 && `(±${task.taskDetails.flexible}d)`}</span>
                          <span><span className="font-medium">Pref. Air:</span> {task.taskDetails?.preferredAirlines || 'Any'}</span>
                        </div>
                        <div className="text-xs text-muted-foreground flex flex-wrap gap-4">
                          <span><span className="font-medium">Pax:</span> {task.taskDetails?.adults || 1}A, {task.taskDetails?.children || 0}C, {task.taskDetails?.infants || 0}I</span>
                        </div>
                        {task.taskDetails?.description && (
                          <p className="text-xs text-muted-foreground mt-2 bg-muted p-2 rounded italic">
                            "{task.taskDetails.description}"
                          </p>
                        )}
                      </div>
                      
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <div className="flex items-center gap-1.5 bg-muted px-2.5 py-1 rounded-md text-xs font-semibold">
                          <Users size={14} className="text-muted-foreground" />
                          <span>{agent?.agentName || task.agentId}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mt-1">
                          {getStatusIcon(task.status)}
                          <span className={
                            task.status === 'accepted' ? 'text-success' : 
                            task.status === 'rejected' ? 'text-destructive' : 'text-yellow-500'
                          }>
                            {task.status}
                          </span>
                        </div>
                        <button 
                          onClick={() => {
                            startWorkflow(task, { name: task.customerData, phone: task.taskDetails?.phone || '', email: task.taskDetails?.email || '' });
                            navigate('/fare-search');
                          }}
                          className="mt-2 text-[10px] uppercase font-bold tracking-widest bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 px-3 py-1.5 rounded flex items-center gap-1.5 transition-colors"
                        >
                          <Navigation size={12} />
                          Start Booking Flow
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </TicketCard>
        </div>

      </div>

      {selectedAgent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="w-[500px] rounded-lg border border-border bg-card p-6 shadow-lg max-h-[90vh] overflow-y-auto custom-scrollbar">
            <h2 className="mb-4 text-xl font-semibold text-foreground flex items-center justify-between">
              {selectedAgent.agentName} Stats
              {selectedAgent.role === 'Admin' ? (
                <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded">Admin</span>
              ) : null}
            </h2>
            
            <div className="space-y-4 mb-6">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Revenue</span>
                <span className="font-mono text-foreground">{currency(selectedAgent.revenue)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Sales</span>
                <span className="font-mono text-foreground">{Math.floor(selectedAgent.revenue / 1500)} tickets</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <span className="text-success">Active</span>
              </div>
            </div>

            <div className="border-t border-border pt-4 mt-4">
              <h3 className="text-sm font-semibold mb-3 text-primary">Assign Task (Admin)</h3>
              <div className="grid grid-cols-2 gap-3">
                <input 
                  type="text" 
                  placeholder="Task Title"
                  value={assignTaskForm.title}
                  onChange={e => setAssignTaskForm({...assignTaskForm, title: e.target.value})}
                  className="col-span-2 w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                />
                <input 
                  type="text" 
                  placeholder="Customer Name"
                  value={assignTaskForm.customer}
                  onChange={e => setAssignTaskForm({...assignTaskForm, customer: e.target.value})}
                  className="col-span-2 w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                />
                <input 
                  type="text" 
                  placeholder="Phone No."
                  value={assignTaskForm.phone}
                  onChange={e => setAssignTaskForm({...assignTaskForm, phone: e.target.value})}
                  className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                />
                <input 
                  type="email" 
                  placeholder="Email Address"
                  value={assignTaskForm.email}
                  onChange={e => setAssignTaskForm({...assignTaskForm, email: e.target.value})}
                  className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                />
                
                <div className="col-span-2 grid grid-cols-2 gap-3">
                  <input 
                    type="text" 
                    placeholder="Origin (e.g. SYD)"
                    value={assignTaskForm.origin}
                    onChange={e => setAssignTaskForm({...assignTaskForm, origin: e.target.value.toUpperCase()})}
                    className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50 uppercase"
                    maxLength={3}
                  />
                  <input 
                    type="text" 
                    placeholder="Destination (e.g. DEL)"
                    value={assignTaskForm.destination}
                    onChange={e => setAssignTaskForm({...assignTaskForm, destination: e.target.value.toUpperCase()})}
                    className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50 uppercase"
                    maxLength={3}
                  />
                </div>
                
                <select
                  value={assignTaskForm.itinerary}
                  onChange={e => setAssignTaskForm({...assignTaskForm, itinerary: e.target.value})}
                  className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                >
                  <option value="one-way">One Way</option>
                  <option value="return">Return Journey</option>
                  <option value="multi-city">Multi-City</option>
                </select>

                <select
                  value={assignTaskForm.priority}
                  onChange={e => setAssignTaskForm({...assignTaskForm, priority: e.target.value})}
                  className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                >
                  <option value="Low">Low Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="High">High Priority</option>
                </select>

                {assignTaskForm.itinerary === 'return' ? (
                  <div className="col-span-2 grid grid-cols-2 gap-3">
                    <input 
                      type="date" 
                      value={assignTaskForm.date}
                      onChange={e => setAssignTaskForm({...assignTaskForm, date: e.target.value})}
                      className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                      title="Departure Date"
                    />
                    <input 
                      type="date" 
                      value={assignTaskForm.returnDate}
                      onChange={e => setAssignTaskForm({...assignTaskForm, returnDate: e.target.value})}
                      className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                      title="Return Date"
                    />
                  </div>
                ) : (
                  <input 
                    type="date" 
                    value={assignTaskForm.date}
                    onChange={e => setAssignTaskForm({...assignTaskForm, date: e.target.value})}
                    className="col-span-2 w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                    title="Departure Date"
                  />
                )}
                
                <div className="col-span-2 grid grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] text-muted-foreground block mb-1">Adults</label>
                    <input 
                      type="number" 
                      min="1"
                      value={assignTaskForm.adults}
                      onChange={e => setAssignTaskForm({...assignTaskForm, adults: parseInt(e.target.value) || 0})}
                      className="w-full bg-background border border-border rounded-md px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary/50"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground block mb-1">Children</label>
                    <input 
                      type="number" 
                      min="0"
                      value={assignTaskForm.children}
                      onChange={e => setAssignTaskForm({...assignTaskForm, children: parseInt(e.target.value) || 0})}
                      className="w-full bg-background border border-border rounded-md px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary/50"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground block mb-1">Infants</label>
                    <input 
                      type="number" 
                      min="0"
                      value={assignTaskForm.infants}
                      onChange={e => setAssignTaskForm({...assignTaskForm, infants: parseInt(e.target.value) || 0})}
                      className="w-full bg-background border border-border rounded-md px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary/50"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground block mb-1">Flex (±)</label>
                    <input 
                      type="number" 
                      min="-7"
                      max="7"
                      value={assignTaskForm.flexible}
                      onChange={e => setAssignTaskForm({...assignTaskForm, flexible: parseInt(e.target.value) || 0})}
                      className="w-full bg-background border border-border rounded-md px-3 py-1.5 text-sm text-foreground outline-none focus:border-primary/50"
                    />
                  </div>
                </div>

                <input 
                  type="text" 
                  placeholder="Preferred Airlines (e.g. EK, QR, QF)"
                  value={assignTaskForm.preferredAirlines}
                  onChange={e => setAssignTaskForm({...assignTaskForm, preferredAirlines: e.target.value})}
                  className="col-span-2 w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                />

                <textarea
                  placeholder="Description / Notes"
                  value={assignTaskForm.description}
                  onChange={e => setAssignTaskForm({...assignTaskForm, description: e.target.value})}
                  className="col-span-2 w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50 h-20 resize-none"
                />

                <button
                  disabled={isAssigning || !assignTaskForm.title || !assignTaskForm.customer}
                  className="col-span-2 w-full rounded-md bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2.5 font-semibold text-sm transition-colors disabled:opacity-50 mt-2"
                  onClick={async () => {
                    setIsAssigning(true);
                    try {
                      await fetch('http://localhost:5000/api/tasks/assign', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          agentId: selectedAgent.id,
                          customerData: assignTaskForm.customer,
                          notes: assignTaskForm.title,
                          taskDetails: { ...assignTaskForm }
                        })
                      });
                      setAssignTaskForm({ 
                        title: '', customer: '', phone: '', email: '', origin: '', destination: '',
                        itinerary: 'one-way', date: '', returnDate: '', 
                        adults: 1, children: 0, infants: 0, flexible: 0, priority: 'Medium', preferredAirlines: '', description: '' 
                      });
                      setSelectedAgent(null);
                    } catch (e) {
                      console.error(e);
                    }
                    setIsAssigning(false);
                  }}
                >
                  {isAssigning ? 'Dispatching...' : 'Dispatch Task'}
                </button>
              </div>
            </div>

            <button
              className="mt-4 w-full rounded-md bg-muted px-4 py-2 font-semibold text-foreground hover:bg-muted/80"
              onClick={() => setSelectedAgent(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
