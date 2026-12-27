import type { Metadata } from 'next';
import './globals.css';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { AppProvider } from '@/lib/store';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileDrawer } from '@/components/layout/MobileDrawer';
import { CommandPalette } from '@/components/command/CommandPalette';
import { UpgradeModal } from '@/components/modals/UpgradeModal';
import { InviteModal } from '@/components/modals/InviteModal';
import { TicketModal } from '@/components/modals/TicketModal';
import { BreakGlassModal } from '@/components/modals/BreakGlassModal';
import { Toaster } from 'sonner';

export const metadata: Metadata = {
  title: 'AegisGuard | Code review and merge policies',
  description: 'Find secrets and vulnerabilities in code before it is merged. Scan your own code in the browser.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="clay" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body className="font-sans antialiased bg-background text-foreground selection:bg-primary/25 selection:text-primary">
        <AppProvider>
          <div className="flex min-h-screen bg-background text-foreground">
            {/* Minimalist Linear Sidebar */}
            <Sidebar />

            {/* Main Content Area */}
            <div className="flex flex-1 flex-col min-w-0">
              {/* Vercel-Style Sticky Navbar */}
              <Navbar />

              <p className="border-b border-border/60 bg-muted/40 px-4 sm:px-6 py-2 text-xs text-muted-foreground">
                <strong className="text-foreground">Public demo.</strong> The people, companies, numbers and prices are made up. The scanner on <a href="/reviews" className="underline text-foreground">PR Review</a> is real.
              </p>

              {/* Page Body */}
              <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
                {children}
              </main>
            </div>
          </div>

          {/* Global Modals & Command Palette */}
          <MobileDrawer />
          <CommandPalette />
          <UpgradeModal />
          <InviteModal />
          <TicketModal />
          <BreakGlassModal />

          {/* Toast Notification Container */}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: 'hsl(var(--card-elevated))',
                border: '1px solid hsl(var(--border))',
                color: 'hsl(var(--foreground))',
                borderRadius: 'calc(var(--radius) - 2px)',
                fontSize: '13px',
                boxShadow: 'var(--clay, 0 10px 25px -5px rgba(0, 0, 0, 0.4))',
              },
            }}
          />
        </AppProvider>
      </body>
    </html>
  );
}
