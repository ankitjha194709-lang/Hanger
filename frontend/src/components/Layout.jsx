import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './hanger/sidebar';
import { Topbar } from './hanger/topbar';
import DirectMessaging from './DirectMessaging';

export default function Layout() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="paper-grain custom-scrollbar flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
      <DirectMessaging currentUser="Admin" />
    </div>
  );
}
