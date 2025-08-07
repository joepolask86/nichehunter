import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';

export interface DashboardMetrics {
  total_campaigns: number;
  total_keywords: number;
  keywords_analyzed: number;
  avg_difficulty_score: number;
  avg_search_volume: number;
  total_monthly_volume: number;
  active_campaigns: number;
  watchlist_keywords: number;
  recent_keywords: number;
  opportunity_distribution: {
    high: number;
    medium: number;
    low: number;
  };
}

export interface RecentCampaign {
  id: string;
  name: string;
  status: 'completed' | 'in-progress' | 'failed' | 'paused' | 'pending';
  keyword_count: number;
  created_at: string;
  updated_at?: string;
}

export interface RecentActivity {
  recent_campaigns: RecentCampaign[];
  recent_keywords: any[];
  activity_summary: {
    campaigns_created: number;
    keywords_added: number;
    keywords_analyzed: number;
  };
}

export interface DashboardData {
  metrics: DashboardMetrics;
  recentActivity?: RecentActivity;
}

export function useDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch metrics first (required)
      const metricsResponse = await apiClient.getDashboardMetrics();

      if (!metricsResponse.success || metricsResponse.error) {
        throw new Error(metricsResponse.error || 'Failed to fetch dashboard metrics');
      }

      // Try to fetch recent activity (optional)
      let recentActivity = undefined;
      try {
        const recentResponse = await apiClient.getRecentActivity();
        if (recentResponse.success && !recentResponse.error) {
          recentActivity = recentResponse.data;
        }
      } catch (recentError) {
        console.warn('Failed to fetch recent activity:', recentError);
        // Continue without recent activity data
      }

      const dashboardData: DashboardData = {
        ...metricsResponse.data,
        recentActivity
      };
      
      setData(dashboardData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  return {
    data,
    loading,
    error,
    refetch: fetchDashboardData
  };
}

// Helper function to format large numbers
export function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

// Helper function to calculate percentage change (placeholder for now)
export function calculatePercentageChange(current: number, previous: number): {
  value: string;
  isPositive: boolean;
} {
  // For now, return mock data since we don't have historical data
  // In the future, this would calculate actual percentage changes
  const mockChanges = {
    campaigns: { value: '+5.2%', isPositive: true },
    keywords: { value: '+12%', isPositive: true },
    difficulty: { value: '-3.7%', isPositive: true }, // Lower difficulty is better
    volume: { value: '+8.4%', isPositive: true }
  };
  
  // Return different mock values based on the current value
  if (current > 200) return mockChanges.campaigns;
  if (current > 10000) return mockChanges.keywords;
  if (current < 50) return mockChanges.difficulty;
  return mockChanges.volume;
}