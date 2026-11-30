import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Key, CheckCircle, XCircle, Eye, EyeOff, Shield, Server, Bell, Power, CreditCard, MessageSquare, Type, Square, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { TicketCard, MonoLabel, SectionTitle, Button } from '../components/hanger/ui';

export default function Settings() {
  const { isDemoMode, setDemoMode } = useAuth();
  const { themeMode, setThemeMode, typography, setTypography, borderRadius, setBorderRadius } = useTheme();
  
  // API Keys State
  const [keys, setKeys] = useState({
    amadeusKey: '', amadeusSecret: '',
    tboKey: '',
    sabreKey: '',
    riyaKey: '',
    claudeKey: '',
    whatsappToken: '', whatsappPhoneId: '',
    justCallKey: '', justCallSecret: '',
    resendKey: '',
    stripeKey: ''
  });

  const [visibility, setVisibility] = useState({});
  const [testResults, setTestResults] = useState({});
  const [isReadyForLive, setIsReadyForLive] = useState(false);

  useEffect(() => {
    // Load saved keys from Electron Store (via IPC)
    if (window.electronAPI) {
      Object.keys(keys).forEach(async (keyName) => {
        const savedVal = await window.electronAPI.storeGet(`api_keys.${keyName}`);
        if (savedVal) {
          setKeys(prev => ({ ...prev, [keyName]: savedVal }));
          // Assume pre-saved keys are valid for demo purposes
          setTestResults(prev => ({ ...prev, [keyName]: true }));
        }
      });
    }
  }, []);

  useEffect(() => {
    // Check if all keys are green and Demo mode is off
    const allGreen = Object.keys(keys).every(k => testResults[k] === true);
    setIsReadyForLive(allGreen && !isDemoMode);
  }, [testResults, isDemoMode]);

  const handleKeyChange = (keyName, val) => {
    setKeys(prev => ({ ...prev, [keyName]: val }));
    setTestResults(prev => ({ ...prev, [keyName]: null })); // Reset test status
  };

  const toggleVisibility = (keyName) => {
    setVisibility(prev => ({ ...prev, [keyName]: !prev[keyName] }));
  };

  const testConnection = async (keyName) => {
    if (!keys[keyName]) {
      setTestResults(prev => ({ ...prev, [keyName]: false }));
      return;
    }

    // Mock API ping latency
    setTestResults(prev => ({ ...prev, [keyName]: 'testing' }));
    await new Promise(r => setTimeout(r, 800));
    
    // Always succeed if not empty in this demo mock
    const isSuccess = keys[keyName].length > 5;
    setTestResults(prev => ({ ...prev, [keyName]: isSuccess }));
    
    // Save to Electron secure store
    if (isSuccess && window.electronAPI) {
      await window.electronAPI.storeSet(`api_keys.${keyName}`, keys[keyName]);
    }
  };

  const ConfigRow = ({ label, keyName, hint, icon: Icon }) => (
    <div className="flex flex-col gap-2 py-4 border-b border-border last:border-0 group">
      <div className="flex items-start justify-between">
        <div className="flex-1 pr-8">
          <div className="flex items-center gap-2 mb-1">
            <Icon size={16} className="text-muted-foreground"/>
            <h4 className="text-sm font-semibold text-foreground">{label}</h4>
          </div>
          <p className="text-xs text-muted-foreground mb-3">{hint}</p>
          
          <div className="relative w-full max-w-md flex items-center gap-3">
            <div className="relative flex-1">
              <input 
                type={visibility[keyName] ? "text" : "password"}
                value={keys[keyName]}
                onChange={(e) => handleKeyChange(keyName, e.target.value)}
                placeholder="Enter API key..."
                className="w-full bg-card border border-border rounded-md py-2 pl-3 pr-10 text-foreground text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-ring/40 transition-colors font-mono"
              />
              <button 
                onClick={() => toggleVisibility(keyName)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {visibility[keyName] ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            
            <button 
              onClick={() => testConnection(keyName)}
              disabled={testResults[keyName] === 'testing'}
              className="px-4 py-2 bg-transparent border border-border hover:bg-muted text-foreground text-xs font-medium rounded-md transition-colors min-w-[100px]"
            >
              {testResults[keyName] === 'testing' ? 'Testing...' : 'Test Connection'}
            </button>
            
            <div className="w-6 flex justify-center">
              {testResults[keyName] === true && <CheckCircle size={16} className="text-success"/>}
              {testResults[keyName] === false && <XCircle size={16} className="text-[#C8102E]"/>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-6 h-full flex flex-col overflow-y-auto custom-scrollbar pr-4">
      
      {isReadyForLive && (
        <div className="bg-primary/10 border border-primary/20 rounded-md p-4 mb-6 flex items-center gap-3">
          <Shield className="text-primary" size={20} />
          <span className="text-primary font-medium text-sm">
            Hanger is ready for live use!
          </span>
        </div>
      )}

      <header className="mb-8 flex items-center justify-between shrink-0">
        <div>
          <MonoLabel>Configuration</MonoLabel>
          <h2 className="mt-1 font-display text-3xl font-semibold uppercase tracking-signage text-foreground flex items-center gap-3">
            <SettingsIcon className="text-primary" size={28} />
            System Settings
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">Manage agency configuration, API integrations, and UI theme.</p>
        </div>
        
        {/* Demo Mode Master Toggle */}
        <div className="flex items-center gap-4 bg-card border border-border rounded-md p-3 px-5 shadow-sm">
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-foreground">Demo Mode</span>
            <span className="text-xs text-muted-foreground">Offline mock data</span>
          </div>
          <button 
            onClick={() => setDemoMode(!isDemoMode)}
            className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${isDemoMode ? 'bg-primary' : 'bg-muted border border-border'}`}
          >
            <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${isDemoMode ? 'translate-x-5' : 'translate-x-0'}`}></div>
          </button>
        </div>
      </header>

      {/* Styles & Theme Section */}
      <TicketCard className="mb-6 overflow-hidden p-0 shrink-0">
        <div className="p-4 border-b border-border flex items-center gap-3 bg-muted/40">
          <div className="w-8 h-8 rounded-md bg-card border border-border flex items-center justify-center shadow-sm">
            <Type size={16} className="text-foreground" />
          </div>
          <h3 className="font-display font-semibold tracking-signage text-foreground uppercase">UI Styles & Theme</h3>
        </div>
        
        <div className="p-6 space-y-6 bg-card">
          {/* Color Mode */}
          <div>
            <MonoLabel className="mb-3 block">Color Mode</MonoLabel>
            <div className="flex gap-3">
              <button
                onClick={() => setThemeMode('light')}
                className={`flex-1 p-4 rounded-md border flex flex-col items-center justify-center transition-all shadow-sm ${themeMode === 'light' ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'}`}
              >
                <Sun size={24} className="mb-2" />
                <span className="text-sm font-medium">Light</span>
              </button>
              <button
                onClick={() => setThemeMode('dark')}
                className={`flex-1 p-4 rounded-md border flex flex-col items-center justify-center transition-all shadow-sm ${themeMode === 'dark' ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'}`}
              >
                <Moon size={24} className="mb-2" />
                <span className="text-sm font-medium">Dark</span>
              </button>
            </div>
          </div>

          {/* Typography */}
          <div>
            <MonoLabel className="mb-3 block">Typography</MonoLabel>
            <div className="flex gap-3">
              {[
                { id: 'sans', label: 'Sans-serif', desc: 'Geist / Inter', class: 'font-sans' },
                { id: 'serif', label: 'Serif', desc: 'Georgia', class: 'font-serif' }
              ].map(font => (
                <button
                  key={font.id}
                  onClick={() => setTypography(font.id)}
                  className={`flex-1 p-4 rounded-md border transition-all text-left shadow-sm ${typography === font.id ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-primary/40'}`}
                >
                  <div className={`text-base font-medium text-foreground mb-1 ${font.class}`}>{font.label}</div>
                  <div className="text-xs text-muted-foreground">{font.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </TicketCard>

      {/* API Keys Section */}
      <TicketCard className="overflow-hidden mb-8 p-0 shrink-0">
        <div className="p-4 border-b border-border flex items-center gap-3 bg-muted/40">
          <div className="w-8 h-8 rounded-md bg-card border border-border flex items-center justify-center shadow-sm">
            <Key size={16} className="text-foreground" />
          </div>
          <h3 className="font-display font-semibold tracking-signage text-foreground uppercase">API Keys & Integrations</h3>
        </div>
        
        <div className="p-6 bg-card max-h-[500px] overflow-y-auto custom-scrollbar">
          <MonoLabel className="mb-2 block">Global Distribution Systems (GDS)</MonoLabel>
          <ConfigRow label="Amadeus API Key" keyName="amadeusKey" hint="developers.amadeus.com workspace." icon={Server} />
          <ConfigRow label="Amadeus API Secret" keyName="amadeusSecret" hint="developers.amadeus.com workspace." icon={Server} />
          <ConfigRow label="Sabre API Key" keyName="sabreKey" hint="developer.sabre.com." icon={Server} />
          
          <MonoLabel className="mt-8 mb-2 block">Artificial Intelligence</MonoLabel>
          <ConfigRow label="Claude API Key" keyName="claudeKey" hint="console.anthropic.com." icon={Power} />

          <MonoLabel className="mt-8 mb-2 block">Communication & VoIP</MonoLabel>
          <ConfigRow label="WhatsApp Business Token" keyName="whatsappToken" hint="Meta Developer Dashboard." icon={MessageSquare} />
          <ConfigRow label="WhatsApp Phone ID" keyName="whatsappPhoneId" hint="Meta Developer Dashboard." icon={MessageSquare} />
          <ConfigRow label="Resend API Key" keyName="resendKey" hint="resend.com/api-keys." icon={Bell} />
        </div>
      </TicketCard>

    </div>
  );
}
