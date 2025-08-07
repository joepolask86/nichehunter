import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/lib/api';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'campaign' | 'system';
  is_read: boolean;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  action_url?: string;
  expires_at?: string;
  created_at: string;
  updated_at: string;
  read_at?: string;
  meta_data: Record<string, any>;
}

export interface NotificationStats {
  total_notifications: number;
  unread_notifications: number;
  read_notifications: number;
  type_breakdown: Record<string, number>;
  priority_breakdown: Record<string, number>;
}

export interface NotificationsResponse {
  notifications: Notification[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
    pages: number;
  };
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [stats, setStats] = useState<NotificationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNotifications = useCallback(async (params?: {
    page?: number;
    per_page?: number;
    type?: string;
    unread_only?: boolean;
  }) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiClient.getNotifications(params);
      
      if (!response.success || response.error) {
        throw new Error(response.error || 'Failed to fetch notifications');
      }
      
      setNotifications(response.data?.notifications || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const response = await apiClient.getNotificationStats();
      
      if (response.success && response.data?.stats) {
        setStats(response.data.stats);
      }
    } catch (err) {
      console.warn('Failed to fetch notification stats:', err);
    }
  }, []);

  const markAsRead = async (notificationId: string) => {
    try {
      const response = await apiClient.markNotificationAsRead(notificationId);
      
      if (response.success) {
        // Update local state
        setNotifications(prev => 
          prev.map(notification => 
            notification.id === notificationId 
              ? { ...notification, is_read: true, read_at: new Date().toISOString() }
              : notification
          )
        );
        
        // Update stats
        if (stats) {
          setStats(prev => prev ? {
            ...prev,
            unread_notifications: Math.max(0, prev.unread_notifications - 1),
            read_notifications: prev.read_notifications + 1
          } : null);
        }
      }
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      const response = await apiClient.markAllNotificationsAsRead();
      
      if (response.success) {
        // Update local state
        setNotifications(prev => 
          prev.map(notification => ({
            ...notification,
            is_read: true,
            read_at: new Date().toISOString()
          }))
        );
        
        // Update stats
        if (stats) {
          setStats(prev => prev ? {
            ...prev,
            unread_notifications: 0,
            read_notifications: prev.total_notifications
          } : null);
        }
      }
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    fetchStats();
  }, []);

  return {
    notifications,
    stats,
    loading,
    error,
    fetchNotifications,
    fetchStats,
    markAsRead,
    markAllAsRead,
    refetch: useCallback(() => {
      fetchNotifications();
      fetchStats();
    }, [fetchNotifications, fetchStats])
  };
}

export function useNotificationStats() {
  const [stats, setStats] = useState<NotificationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiClient.getNotificationStats();
      
      if (!response.success || response.error) {
        throw new Error(response.error || 'Failed to fetch notification stats');
      }
      
      setStats(response.data?.stats || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return {
    stats,
    loading,
    error,
    refetch: fetchStats
  };
}