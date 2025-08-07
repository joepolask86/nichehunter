"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { 
  IconLayoutDashboard, 
  IconFolder, 
  IconStar, 
  IconHeart,
  IconSettings,
  IconLogout
} from "@tabler/icons-react"

import { cn } from "@/lib/utils"
import { APP_CONFIG } from "@/lib/config"
import { 
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton
} from "@/components/ui/sidebar"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { useAuth } from "@/contexts/auth-context"

interface SidebarNavProps extends React.HTMLAttributes<HTMLDivElement> {}

export function SidebarNav({ className, ...props }: SidebarNavProps) {
  const pathname = usePathname()
  const { user, logout } = useAuth()
  
  const navItems = [
    {
      title: "Dashboard",
      href: "/",
      icon: IconLayoutDashboard,
    },
    {
      title: "My Campaigns",
      href: "/campaigns",
      icon: IconFolder,
    },
    {
      title: "Watchlist",
      href: "/watchlist",
      icon: IconStar,
    },
    {
      title: "Settings",
      href: "/settings",
      icon: IconSettings,
    },
  ]

  return (
    <Sidebar collapsible="icon" className={cn("border-r", className)} {...props}>
      <SidebarHeader className="py-3">
        <div className="flex items-center px-2 py-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-2">
        <Link href="/" className="flex items-center gap-2 group-data-[collapsible=icon]:gap-0">
                <div className="flex aspect-square size-8 p-0.5 items-center justify-center rounded-lg text-primary-foreground shrink-0" style={{
                    background: `linear-gradient(to bottom right, var(--primary), var(--chart-2))`
                  }}>
                  <Image 
                    src="/logo-icon.svg" 
                    alt="RRA Logo" 
                    width={24} 
                    height={24}
                    className="brightness-0 invert"
                    style={{ width: "auto", height: "auto" }}
                  />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="truncate font-semibold">
                    {APP_CONFIG.name}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">{APP_CONFIG.version}</span>
                </div>
              </Link>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-1 py-2">
        <SidebarMenu className="group-data-[collapsible=icon]:pl-1">
          {navItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton 
                asChild
                // isActive={pathname === item.href}
                tooltip={item.title}
                className={cn(
                  "w-full justify-start",
                  pathname === item.href && "bg-primary text-white hover:bg-primary/90 hover:text-white"
                )}
              >
                <Link href={item.href}>
                  <item.icon className="h-4 w-4" />
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
        
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          {user && (
            <>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Profile" className="group-data-[collapsible=icon]:justify-center py-3">
                  <Link href="/profile" className="flex items-center gap-2 group-data-[collapsible=icon]:gap-0">
                    <Avatar className="h-6 w-6 bg-muted shrink-0">
                      <AvatarImage src="/avatar-default.png" alt="User Avatar" />
                      <AvatarFallback>{user.name?.charAt(0) || user.email.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col text-sm group-data-[collapsible=icon]:hidden">
                      <span className="font-medium">{user.name || 'User'}</span>
                      <span className="text-muted-foreground text-xs">{user.email}</span>
                    </div>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  onClick={logout}
                  tooltip="Logout" 
                  className="group-data-[collapsible=icon]:justify-center py-2 my-2 hover:bg-red-600 active:bg-red-700 hover:text-white"
                >
                  <IconLogout className="h-4 w-4" />
                  <span className="group-data-[collapsible=icon]:hidden">Logout</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </>
          )}
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}