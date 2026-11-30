import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import {
  Dashboard,
  FareSearch,
  Quotations,
  Bookings,
  Customers,
  CustomerProfile,
  Inbox,
  Invoices,
  Agents,
  Settings,
  TeamHub,
  Analytics,
  Calling,
  SabreTerminal,
  DeskComms,
  Feed
} from './pages';

import { ChatHeadProvider } from './context/ChatHeadContext';
import ChatHeadsContainer from './components/chat-heads/ChatHeadsContainer';
import { VoipProvider } from './context/VoipContext';
import { ThemeProvider } from './context/ThemeContext';
import { CommsProvider } from './context/CommsContext';
import { WorkflowProvider } from './context/WorkflowContext';

// Protected Route Wrapper
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading Hanger...</div>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

export default function App() {
  return (
    <ThemeProvider>
        <AuthProvider>
          <WorkflowProvider>
            <ChatHeadProvider>
              <CommsProvider>
                <VoipProvider>
                  <Router>
                    <ChatHeadsContainer />
                    <Routes>
                      <Route path="/login" element={<Login />} />
                      
                      <Route path="/" element={
                        <ProtectedRoute>
                          <Layout />
                        </ProtectedRoute>
                      }>
                        <Route index element={<Dashboard />} />
                        <Route path="fare-search" element={<FareSearch />} />
                        <Route path="quotations" element={<Quotations />} />
                        <Route path="sabre-terminal" element={<SabreTerminal />} />
                        <Route path="bookings" element={<Bookings />} />
                        <Route path="customers" element={<Customers />} />
                        <Route path="customers/:id" element={<CustomerProfile />} />
                        <Route path="inbox" element={<Inbox />} />
                        <Route path="calling" element={<Calling />} />
                        <Route path="team-hub" element={<TeamHub />} />
                        <Route path="analytics" element={<Analytics />} />
                        <Route path="desk-comms" element={<DeskComms />} />
                        <Route path="invoices" element={<Invoices />} />
                        <Route path="agents" element={<Agents />} />
                        <Route path="feed" element={<Feed />} />
                        <Route path="settings" element={<Settings />} />
                      </Route>
                    </Routes>
                  </Router>
                </VoipProvider>
              </CommsProvider>
            </ChatHeadProvider>
          </WorkflowProvider>
        </AuthProvider>
      </ThemeProvider>
  );
}
