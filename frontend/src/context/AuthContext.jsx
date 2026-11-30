import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState(null);
  const [supabase, setSupabase] = useState(null);
  const refreshIntervalRef = useRef(null);

  useEffect(() => {
    // Fetch config from backend
    fetch('http://localhost:5000/api/config')
      .then(res => res.json())
      .then(data => {
        setConfig(data);
        if (!data.DEMO_MODE && data.SUPABASE_URL && data.SUPABASE_ANON_KEY) {
            setSupabase(createClient(data.SUPABASE_URL, data.SUPABASE_ANON_KEY));
        }
        
        // Attempt silent refresh on startup to restore session (Layer 1)
        attemptSilentRefresh().finally(() => setLoading(false));
      })
      .catch(err => {
        console.error("Failed to fetch config:", err);
        setLoading(false);
      });

      return () => stopSilentRefresh();
  }, []);

  const startSilentRefresh = () => {
    stopSilentRefresh();
    // Refresh every 25 minutes to stay ahead of the 30-minute expiry
    refreshIntervalRef.current = setInterval(() => {
      attemptSilentRefresh();
    }, 25 * 60 * 1000);
  };

  const stopSilentRefresh = () => {
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
    }
  };

  const attemptSilentRefresh = async () => {
    try {
      // Must include credentials to send the HttpOnly refresh token cookie
      const response = await fetch('http://localhost:5000/api/auth/refresh', {
        method: 'POST',
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setAccessToken(data.accessToken);
        
        // If we don't have the user yet (e.g. on page load), decode it from JWT (mocked decoding for now)
        // In a real app, you'd fetch the /api/users/me profile here
        if (!user) {
          const mockUser = { id: 'm1', name: 'Admin User', email: 'admin@hanger.com', role: 'Admin' };
          setUser(mockUser);
        }
        startSilentRefresh();
        return true;
      } else {
        // Refresh token expired or 8-hour limit reached
        logout();
        return false;
      }
    } catch (error) {
      console.error("Silent refresh failed:", error);
      return false;
    }
  };

  const login = async (email, password) => {
    try {
      // Always use the real backend endpoint for login, even in DEMO_MODE (Layer 1 enforcement)
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: email, password, pcc: 'DEMOPCC' }),
        credentials: 'include' // Important to set the HttpOnly cookie
      });

      if (response.ok) {
        const data = await response.json();
        setAccessToken(data.accessToken);
        
        // Fallback to mock profiles for demo
        const mockAgents = {
          'rahul@demo.com': { id: 'm1', name: 'Rahul Das', role: 'Admin', email: 'rahul@demo.com', status: 'Active', profile_photo: 'https://ui-avatars.com/api/?name=Rahul+Das&background=0D8ABC&color=fff' },
          'hani@demo.com': { id: 'm2', name: 'Hani Das', role: 'Senior Agent', email: 'hani@demo.com', status: 'Active', profile_photo: 'https://ui-avatars.com/api/?name=Hani+Das&background=8B5CF6&color=fff' },
          'bani@demo.com': { id: 'm3', name: 'Bani', role: 'Agent', email: 'bani@demo.com', status: 'Active', profile_photo: 'https://ui-avatars.com/api/?name=Bani&background=F59E0B&color=fff' },
          'ankan@demo.com': { id: 'm4', name: 'Ankan', role: 'Agent', email: 'ankan@demo.com', status: 'Active', profile_photo: 'https://ui-avatars.com/api/?name=Ankan&background=10B981&color=fff' },
          'ankit@demo.com': { id: 'm5', name: 'Ankit Jha', role: 'Admin', email: 'ankit@demo.com', status: 'Active', profile_photo: 'https://ui-avatars.com/api/?name=Ankit+Jha&background=EF4444&color=fff' }
        };
        setUser(mockAgents[email] || { id: 'm99', name: email, email, role: 'Agent' });
        
        startSilentRefresh();
        return { success: true };
      } else {
        const errData = await response.json();
        return { success: false, error: errData.error || 'Login failed' };
      }
    } catch (err) {
      return { success: false, error: 'Network error during login' };
    }
  };

  const logout = async () => {
    setUser(null);
    setAccessToken(null);
    stopSilentRefresh();
    // A real app would also call an /api/auth/logout endpoint to clear the HttpOnly cookie on the server
  };

  return (
    <AuthContext.Provider value={{ user, accessToken, login, logout, loading, config, isDemoMode: config?.DEMO_MODE }}>
      {children}
    </AuthContext.Provider>
  );
};
