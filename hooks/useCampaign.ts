import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';

export interface Campaign {
  id: string;
  name: string;
  niche: string;
  status: string;
  created_at: string;
  updated_at: string;
  settings: any;
  meta_info: any;
  keyword_count: number;
}

export interface CampaignKeyword {
  id: string;
  keyword: string;
  city: string;
  state: string;  // Full state name (e.g., "Texas")
  stateshort: string;  // State abbreviation (e.g., "TX")
  population?: number;
  search_volume: number;
  cpc: number;
  broad_match: number;
  phrase_match: number;
  in_title: number;
  in_url: number;
  difficulty_score: number;
  opportunity_rating: number;
  keyword_status: string;
  analysis_phase: string;
  watchlist: boolean;
  created_at: string;
  updated_at: string;
  serp_last_updated?: string;
}

export interface CampaignAnalytics {
  keyword_status_breakdown: Record<string, number>;
  analysis_phase_breakdown: Record<string, number>;
  average_metrics: {
    difficulty_score: number;
    search_volume: number;
    cpc: number;
    opportunity_rating: number;
  };
  total_keywords: number;
  top_keywords: Array<{
    id: string;
    keyword: string;
    opportunity_rating: number;
    search_volume: number;
    difficulty_score: number;
  }>;
}

export interface CampaignDetailsResponse {
  campaign: Campaign;
  keywords?: CampaignKeyword[];
  keyword_count?: number;
  total_keywords?: number;
  analytics?: CampaignAnalytics;
}

export function useCampaign(campaignId: string) {
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!campaignId) {
      setLoading(false);
      return;
    }

    const fetchCampaign = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await apiClient.getCampaign(campaignId);
        
        if (response.error) {
          setError(response.error);
          return;
        }
        
        if (response.data?.campaign) {
          setCampaign(response.data.campaign);
        } else {
          setError('Campaign not found');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch campaign');
      } finally {
        setLoading(false);
      }
    };

    fetchCampaign();
  }, [campaignId]);

  const refetch = async () => {
    if (!campaignId) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiClient.getCampaign(campaignId);
      
      if (response.error) {
        setError(response.error);
        return;
      }
      
      if (response.data?.campaign) {
        setCampaign(response.data.campaign);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch campaign');
    } finally {
      setLoading(false);
    }
  };

  return {
    campaign,
    loading,
    error,
    refetch
  };
}

export function useCampaignDetails(campaignId: string, options?: {
  include_keywords?: boolean;
  include_analytics?: boolean;
  keyword_limit?: number;
}) {
  const [data, setData] = useState<CampaignDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!campaignId) {
      setLoading(false);
      return;
    }

    const fetchCampaignDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await apiClient.getCampaignDetails(campaignId, options);
        
        if (response.error) {
          setError(response.error);
          return;
        }
        
        if (response.data) {
          setData(response.data);
        } else {
          setError('Campaign details not found');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch campaign details');
      } finally {
        setLoading(false);
      }
    };

    fetchCampaignDetails();
  }, [campaignId, options?.include_keywords, options?.include_analytics, options?.keyword_limit]);

  const refetch = async () => {
    if (!campaignId) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiClient.getCampaignDetails(campaignId, options);
      
      if (response.error) {
        setError(response.error);
        return;
      }
      
      if (response.data) {
        setData(response.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch campaign details');
    } finally {
      setLoading(false);
    }
  };

  const refreshKeywords = async (retryCount = 0) => {
    if (!campaignId) return;
    
    try {
      // Add cache-busting parameter to force fresh data
      const cacheBustingOptions = {
        ...options,
        _t: Date.now() // Cache-busting timestamp
      };
      const response = await apiClient.getCampaignDetails(campaignId, cacheBustingOptions);
      
      if (response.error) {
        setError(response.error);
        return;
      }
      
      if (response.data && data) {
        // Check if there are keywords still being processed
        const pendingKeywords = response.data.keywords?.filter(
          (keyword: any) => keyword.keyword_status === 'pending'
        ) || [];
        
        // If there are pending keywords and we haven't exceeded retry limit, wait and try again
        if (pendingKeywords.length > 0 && retryCount < 5) {
          // console.log(`Waiting for ${pendingKeywords.length} keywords to complete processing... (attempt ${retryCount + 1}/5)`);
          // Wait 3 seconds and try again with incremented retry count
          setTimeout(() => {
            refreshKeywords(retryCount + 1);
          }, 3000);
          return;
        }
        
        // If we've exceeded retry limit, log a warning but still update the data
        if (pendingKeywords.length > 0 && retryCount >= 5) {
          console.warn(`Some keywords are still pending after 5 retries. Updating table anyway.`);
        }
        
        // Keywords data refreshed successfully
        
        // Update only keywords and analytics without triggering loading state
        setData({
          ...data,
          keywords: response.data.keywords || [],
          analytics: response.data.analytics || null,
          keyword_count: response.data.keyword_count,
          total_keywords: response.data.total_keywords
        });
      }
    } catch (err) {
      console.error('Failed to refresh keywords:', err);
    }
  };

  return {
    data,
    campaign: data?.campaign || null,
    keywords: data?.keywords || [],
    analytics: data?.analytics || null,
    loading,
    error,
    refetch,
    refreshKeywords
  };
}