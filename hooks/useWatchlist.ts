import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';
import { CampaignKeyword } from './useCampaign';

export interface WatchlistKeyword extends CampaignKeyword {
  campaign_name?: string;
  campaign_id?: string;
}

export interface WatchlistResponse {
  keywords: WatchlistKeyword[];
  total_keywords: number;
  analytics?: {
    keyword_status_breakdown: Record<string, number>;
    analysis_phase_breakdown: Record<string, number>;
    average_metrics: {
      difficulty_score: number;
      search_volume: number;
      cpc: number;
      opportunity_rating: number;
    };
    total_keywords: number;
  };
}

export function useWatchlist(options?: {
  include_analytics?: boolean;
  keyword_limit?: number;
}) {
  const [data, setData] = useState<WatchlistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWatchlist = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiClient.getWatchlist();
      
      if (response.error) {
        setError(response.error);
        return;
      }
      
      if (response.data) {
        // Transform the response to match expected structure
        const transformedData: WatchlistResponse = {
          keywords: response.data.watchlist || [],
          total_keywords: response.data.total || 0,
          analytics: response.data.analytics || null
        };
        setData(transformedData);
      } else {
        setError('Watchlist data not found');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch watchlist');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWatchlist();
  }, []);

  const refetch = async () => {
    await fetchWatchlist();
  };

  const addToWatchlist = async (keywordId: string) => {
    try {
      const response = await apiClient.addToWatchlist(keywordId);
      
      if (response.error) {
        throw new Error(response.error);
      }
      
      // Refetch the watchlist to get updated data
      await refetch();
      
      return response;
    } catch (err) {
      throw err;
    }
  };

  const removeFromWatchlist = async (keywordId: string) => {
    try {
      const response = await apiClient.removeFromWatchlist(keywordId);
      
      if (response.error) {
        throw new Error(response.error);
      }
      
      // Update local state immediately for better UX
      if (data) {
        setData({
          ...data,
          keywords: data.keywords.filter(k => k.id !== keywordId),
          total_keywords: data.total_keywords - 1
        });
      }
      
      return response;
    } catch (err) {
      // If there's an error, refetch to ensure consistency
      await refetch();
      throw err;
    }
  };

  return {
    data,
    keywords: data?.keywords || [],
    analytics: data?.analytics || null,
    totalKeywords: data?.total_keywords || 0,
    loading,
    error,
    refetch,
    addToWatchlist,
    removeFromWatchlist
  };
}