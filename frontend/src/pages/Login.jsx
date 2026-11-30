import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, AlertCircle, ArrowRight, PlaneTakeoff } from 'lucide-react';
import { Button, TicketCard, MonoLabel } from '../components/hanger/ui';

export default function Login() {
  const { login, isDemoMode } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const result = await login(email, password);
    if (result.success) {
      navigate('/');
    } else {
      setError(result.error || 'Failed to login');
    }
    setIsLoading(false);
  };

  const handleDemoLogin = async () => {
    setError('');
    setIsLoading(true);
    // Automatically log in as Ankit Jha (Admin)
    const result = await login('ankit@demo.com', 'hanger123');
    if (result.success) {
      navigate('/');
    } else {
      setError('Demo login failed');
    }
    setIsLoading(false);
  };

  return (
    <div className="h-screen overflow-y-auto custom-scrollbar bg-background flex flex-col items-center justify-center p-4 relative font-sans">
      
      {/* Decorative Background Elements */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none opacity-20">
        <div className="absolute top-[20%] left-[10%] w-[40rem] h-[40rem] bg-primary/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-[20%] right-[10%] w-[30rem] h-[30rem] bg-blue-500/10 rounded-full blur-[80px]" />
        
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />
      </div>

      <div className="w-full max-w-md z-10 animate-fade-in-up">
        {isDemoMode && (
          <div className="mb-6 p-4 rounded-md bg-yellow-500/10 border border-yellow-500/20 flex items-start gap-3 backdrop-blur-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-yellow-500" strokeWidth={2}/>
            <div>
              <p className="font-mono text-[10px] font-bold text-yellow-500 uppercase tracking-wider">Demo mode active</p>
              <p className="text-xs mt-1 text-yellow-500/70 leading-relaxed font-medium">Use the one-click login below or any mock agent email with password 'hanger123'.</p>
            </div>
          </div>
        )}

        <TicketCard className="p-8 shadow-2xl backdrop-blur-md bg-card/95">
          <div className="flex flex-col items-center mb-8 text-center">
            <div className="w-14 h-14 rounded-xl bg-primary flex items-center justify-center mb-5 shadow-[0_0_20px_rgba(209,21,48,0.4)]">
              <PlaneTakeoff className="size-7 text-primary-foreground" strokeWidth={1.5} />
            </div>
            <h1 className="text-3xl font-display font-bold tracking-signage uppercase text-foreground">
              Hanger
            </h1>
            <MonoLabel className="mt-2 text-primary">Ops Control Center</MonoLabel>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block font-mono text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Email address</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors"/>
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-border rounded-md bg-background/50 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm font-medium"
                  placeholder="agent@hanger.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Password</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors"/>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-border rounded-md bg-background/50 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm font-medium"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="text-destructive text-xs font-semibold bg-destructive/10 p-3 rounded-md border border-destructive/20 flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0" />
                {error}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              disabled={isLoading}
              className="w-full py-5 text-sm uppercase tracking-wider mt-4"
            >
              {isLoading ? 'Authorizing...' : 'Initialize Terminal'}
            </Button>
          </form>

          {isDemoMode && (
            <div className="mt-8 pt-6 border-t border-border">
              <button
                onClick={handleDemoLogin}
                disabled={isLoading}
                className="w-full flex items-center justify-between py-3.5 px-4 border border-border rounded-md text-sm font-medium text-foreground bg-background hover:bg-muted transition-all group shadow-sm hover:shadow-md"
              >
                <div className="flex items-center gap-3">
                  <img src="https://ui-avatars.com/api/?name=Ankit+Jha&background=1c1b1a&color=d11530" alt="Ankit Jha" className="w-7 h-7 rounded-full border border-border shadow-sm"/>
                  <span>Sign in as <span className="font-semibold">Admin (Demo)</span></span>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all"/>
              </button>
            </div>
          )}
        </TicketCard>
        
        <div className="mt-8 text-center">
           <MonoLabel className="opacity-50">Skydesk Terminal v2.0.4</MonoLabel>
        </div>
      </div>
    </div>
  );
}
