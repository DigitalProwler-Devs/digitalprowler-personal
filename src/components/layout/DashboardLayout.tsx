import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/components/auth/AuthProvider';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from './AppSidebar';
import { Breadcrumbs } from './Breadcrumbs';
import { CommandPalette } from './CommandPalette';
import { Search } from 'lucide-react';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { user, loading } = useAuth();
  const [commandOpen, setCommandOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <SidebarProvider>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:bg-primary focus:text-primary-foreground focus:px-4 focus:py-2 focus:rounded-md">
        Skip to main content
      </a>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <main className="flex-1 flex flex-col">
          <header className="h-14 border-b border-border flex items-center gap-3 px-3 sm:px-4 bg-card">
            <SidebarTrigger className="shrink-0" />
            <h1 className="text-sm sm:text-xl font-semibold text-foreground truncate">
              <span className="sm:hidden">DP Finance</span>
              <span className="hidden sm:inline">Digital Prowler Personal Finance</span>
            </h1>
            <button
              onClick={() => setCommandOpen(true)}
              className="ml-auto shrink-0 flex items-center gap-2 rounded-md border border-border bg-background px-2 sm:px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Search...</span>
              <kbd className="hidden sm:inline-flex pointer-events-none h-5 select-none items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                <span className="text-xs">&#8984;</span>K
              </kbd>
            </button>
          </header>
          <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
          <div id="main-content" className="flex-1 p-3 sm:p-6">
            <Breadcrumbs />
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};
