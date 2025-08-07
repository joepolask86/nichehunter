"use client"

import { IconBell, IconCheck, IconX, IconExternalLink } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { 
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useNotifications, type Notification } from "@/hooks/use-notifications"
import { useState, useEffect } from "react"
import { Loader2 } from "lucide-react"

interface NotificationDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function NotificationItem({ notification, onMarkAsRead }: { 
  notification: Notification; 
  onMarkAsRead: (id: string) => void; 
}) {
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'success': return 'bg-green-100 text-green-800 border-green-200'
      case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'error': return 'bg-red-100 text-red-800 border-red-200'
      case 'campaign': return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'system': return 'bg-purple-100 text-purple-800 border-purple-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'urgent': return '🔴'
      case 'high': return '🟠'
      case 'normal': return '🟡'
      case 'low': return '🟢'
      default: return '🔵'
    }
  }

  return (
    <div className={`p-4 border-b last:border-b-0 ${!notification.is_read ? 'bg-blue-50/50' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm">{getPriorityIcon(notification.priority)}</span>
            <Badge className={`text-xs ${getTypeColor(notification.type)}`}>
              {notification.type}
            </Badge>
            {!notification.is_read && (
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
            )}
          </div>
          <h4 className="font-medium text-sm text-foreground mb-1 truncate">
            {notification.title}
          </h4>
          <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
            {notification.message}
          </p>
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              {new Date(notification.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </span>
            <div className="flex items-center gap-1">
              {notification.action_url && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-6 px-2"
                  onClick={() => {
                    window.open(notification.action_url, '_blank', 'noopener,noreferrer');
                  }}
                >
                  <IconExternalLink className="w-3 h-3" />
                </Button>
              )}
              {!notification.is_read && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-6 px-2"
                  onClick={() => onMarkAsRead(notification.id)}
                >
                  <IconCheck className="w-3 h-3" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function NotificationDrawer({ open, onOpenChange }: NotificationDrawerProps) {
  const { notifications, stats, loading, markAsRead, markAllAsRead, fetchNotifications } = useNotifications()
  const [showDismissed, setShowDismissed] = useState(false)

  useEffect(() => {
    if (open) {
      fetchNotifications({ unread_only: !showDismissed })
    }
  }, [open, showDismissed, fetchNotifications])
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[600px] sm:max-w-[600px] p-0 [&>button]:text-white [&>button]:hover:text-white [&>button_svg]:w-5 [&>button_svg]:h-5">
        {/* Add required SheetTitle for accessibility */}
        <SheetHeader className="sr-only">
          <SheetTitle>Notifications</SheetTitle>
        </SheetHeader>
        
        {/* Header with tabs */}
        <div className="bg-primary text-primary-foreground p-4">
          <div className="flex items-center gap-6">
            <span onClick={() => setShowDismissed(false)} className="text-white font-medium text-sm">({stats?.unread_notifications || 0}) New Notifications</span>
            <button 
              className={`text-white text-sm ${showDismissed ? 'underline' : 'hover:underline'}`}
              onClick={() => setShowDismissed(true)}
            >
              Dismissed Notifications
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col">
          {loading ? (
            /* Loading state */
            <div className="flex-1 flex flex-col items-center justify-center p-6">
              <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
              <p className="text-sm text-muted-foreground">Loading notifications...</p>
            </div>
          ) : notifications.length === 0 ? (
            /* Empty state */
            <div className="flex-1 flex flex-col items-center justify-center p-6">
              <div className="relative mb-6">
                {/* Background circle */}
                <div className="absolute inset-0 w-20 h-20 bg-muted rounded-full opacity-50"></div>
                {/* Main bell icon */}
                <div className="relative">
                  <IconBell className="w-16 h-16 text-primary" />
                  {/* Sound waves emanating from bell */}
                  <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 flex gap-1">
                    <div className="w-1 h-3 bg-primary/60 rounded-full animate-pulse"></div>
                    <div className="w-1 h-4 bg-primary/60 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                    <div className="w-1 h-2 bg-primary/60 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
                  </div>
                  {/* Notification badge */}
                  <div className="absolute -top-1 -right-1 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                    <span className="text-primary-foreground text-xs font-medium">
                      {stats?.unread_notifications || 0}
                    </span>
                  </div>
                </div>
              </div>
              
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {showDismissed ? 'No dismissed notifications' : "Where'd they all go?"}
              </h3>
              <p className="text-sm text-muted-foreground text-center mb-4">
                {showDismissed 
                  ? 'You have no dismissed notifications.' 
                  : 'You have no new notifications.'
                }
              </p>
              
              {!showDismissed && (
                <button 
                  className="text-primary underline text-sm hover:text-primary/80"
                  onClick={() => setShowDismissed(true)}
                >
                  See Dismissed Notifications
                </button>
              )}
            </div>
          ) : (
            /* Notifications list */
            <ScrollArea className="flex-1">
              <div className="divide-y">
                {notifications.map((notification) => (
                  <NotificationItem 
                    key={notification.id} 
                    notification={notification} 
                    onMarkAsRead={markAsRead}
                  />
                ))}
              </div>
            </ScrollArea>
          )}

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="p-4 border-t">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">
                  {notifications.length} notification{notifications.length !== 1 ? 's' : ''}
                </span>
                {!showDismissed && notifications.some(n => !n.is_read) && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={markAllAsRead}
                    className="text-sm text-muted-foreground hover:text-foreground"
                  >
                    Mark All as Read
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}