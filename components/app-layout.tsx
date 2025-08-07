"use client"

import { 
  IconBell, 
  IconSettings 
} from "@tabler/icons-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SidebarNav } from "@/components/sidebar-nav"
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ThemeToggle } from "@/components/theme-toggle"
import { NotificationDrawer } from "@/components/notification-drawer"
import { Toaster } from "@/components/ui/sonner"
import { useNotificationStats } from "@/hooks/use-notifications"

import Link from "next/link";

interface AppLayoutProps {
  children: React.ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const { stats: notificationStats } = useNotificationStats();

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "240px",
          "--header-height": "60px",
        } as React.CSSProperties
      }
    >
      <SidebarNav />
      <SidebarInset>
        {/* Main Content with Header */}
        <main className="flex-1 overflow-auto">
          {/* Header */}
          <header className="border-b h-[--header-height] flex items-center py-1 px-6 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <SidebarTrigger className="-ml-1 h-8 w-8" />
            <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Button 
                variant="ghost" 
                size="icon" 
                className="relative"
                onClick={() => setNotificationDrawerOpen(true)}
              >
                <IconBell className="h-5 w-5" />
                {(notificationStats?.unread_notifications || 0) > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {notificationStats?.unread_notifications! > 9 ? '9+' : notificationStats?.unread_notifications}
                  </span>
                )}
                <span className="sr-only">Notifications</span>
              </Button>
              <Button variant="ghost" size="icon">
                <Link href="/settings">
                  <IconSettings className="h-5 w-5" />
                  <span className="sr-only">Settings</span>
                </Link>
              </Button>
              <Avatar className="bg-muted">
                <Link href="/profile">
                  <AvatarImage src="/avatar-default.png" alt="User Avatar" />
                  <AvatarFallback>UN</AvatarFallback>
                </Link>
              </Avatar>
            </div>
          </header>

          {/* Page Content */}
          <div className="flex-1">
            {children}
          </div>
        </main>
      </SidebarInset>

      {/* Notification Drawer */}
      <NotificationDrawer 
        open={notificationDrawerOpen} 
        onOpenChange={setNotificationDrawerOpen} 
      />
      
      {/* Toast Notifications */}
      <Toaster />
    </SidebarProvider>
  )
}