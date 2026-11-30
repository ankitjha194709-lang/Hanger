import React, { createContext, useContext, useState, useEffect } from 'react';

const WorkflowContext = createContext(null);

export function WorkflowProvider({ children }) {
  const [activeTask, setActiveTask] = useState(null);
  const [activeCustomer, setActiveCustomer] = useState(null);
  const [stagedFare, setStagedFare] = useState(null);
  const [stagedSearchResults, setStagedSearchResults] = useState(null);

  // Load from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('hanger_workflow');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setActiveTask(parsed.activeTask || null);
        setActiveCustomer(parsed.activeCustomer || null);
        setStagedFare(parsed.stagedFare || null);
        setStagedSearchResults(parsed.stagedSearchResults || null);
      } catch (e) {
        console.error('Failed to parse workflow state', e);
      }
    }
  }, []);

  // Save to local storage on change
  useEffect(() => {
    localStorage.setItem('hanger_workflow', JSON.stringify({
      activeTask,
      activeCustomer,
      stagedFare,
      stagedSearchResults
    }));
  }, [activeTask, activeCustomer, stagedFare, stagedSearchResults]);

  const startWorkflow = (task, customer) => {
    setActiveTask(task);
    setActiveCustomer(customer);
    setStagedFare(null); // Clear previous fare
    setStagedSearchResults(null);
  };

  const clearWorkflow = () => {
    setActiveTask(null);
    setActiveCustomer(null);
    setStagedFare(null);
    setStagedSearchResults(null);
  };

  return (
    <WorkflowContext.Provider value={{
      activeTask,
      activeCustomer,
      stagedFare,
      setStagedFare,
      stagedSearchResults,
      setStagedSearchResults,
      startWorkflow,
      clearWorkflow
    }}>
      {children}
    </WorkflowContext.Provider>
  );
}

export const useWorkflow = () => useContext(WorkflowContext);
