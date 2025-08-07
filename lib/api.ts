/**
 * API Client for Niches App
 * Handles HTTP requests to the Flask backend
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  supabase_token?: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
  message?: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  created_at?: string;
  last_sign_in_at?: string;
}



export interface UserPreferences {
  email_notifications: boolean;
  analysis_frequency: 'daily' | 'weekly' | 'monthly';
  theme: 'light' | 'dark' | 'system';
  default_keyword_filter: string;
  auto_refresh: boolean;
  data_retention_period: number;
  notification_email: string;
}

class ApiClient {
  private baseURL: string;

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseURL}${endpoint}`;
    
    // Get Supabase token from localStorage if available, fallback to access_token
    const supabaseToken = typeof window !== 'undefined' ? localStorage.getItem('supabase_token') : null;
    const accessToken = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    const token = supabaseToken || accessToken;
    

    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };
    


    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        // Suppress console errors for 401 Unauthorized responses (login timeouts)
        if (response.status !== 401) {
          console.error(`API request failed [${response.status}]:`, data.error || data.message || 'An error occurred');
        }
        
        return {
          success: false,
          error: data.error || data.message || 'An error occurred',
          data: undefined,
        };
      }

      return {
        success: true,
        data,
        error: undefined,
      };
    } catch (error) {
      // Only log network errors, not auth failures
      console.error('API request failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
        data: undefined,
      };
    }
  }

  // Generic HTTP methods
  async get<T>(endpoint: string, params?: Record<string, any>): Promise<ApiResponse<T>> {
    const url = params ? `${endpoint}?${new URLSearchParams(params).toString()}` : endpoint;
    return this.request<T>(url, { method: 'GET' });
  }

  async post<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  // Authentication endpoints
  async login(credentials: LoginRequest): Promise<ApiResponse<LoginResponse>> {
    return this.request<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  async logout(): Promise<ApiResponse<{ message: string }>> {
    const result = await this.request<{ message: string }>('/api/auth/logout', {
      method: 'POST',
    });
    
    // Clear tokens from localStorage
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('supabase_token');
    }
    
    return result;
  }

  async getCurrentUser(): Promise<ApiResponse<{ user: User }>> {
    return this.request<{ user: User }>('/api/auth/me');
  }

  async refreshToken(): Promise<ApiResponse<{ access_token: string }>> {
    const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('refresh_token') : null;
    
    if (!refreshToken) {
      return {
        success: false,
        error: 'No refresh token available',
        data: undefined,
      };
    }

    return this.request<{ access_token: string }>('/api/auth/refresh', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${refreshToken}`,
      },
    });
  }

  // Dashboard endpoints
  async getDashboardMetrics(): Promise<ApiResponse<any>> {
    return this.request('/api/dashboard/metrics');
  }

  async getRecentActivity(): Promise<ApiResponse<any>> {
    return this.request('/api/dashboard/recent');
  }

  async getGoldenKeywords(limit?: number): Promise<ApiResponse<any>> {
    const params = limit ? { limit: limit.toString() } : {};
    return this.get('/api/dashboard/golden-keywords', params);
  }

  // Campaign endpoints
  async createCampaign(campaignData: {
    name: string;
    niche: string;
    status?: string;
    bulk_keywords?: string;
    process_keywords?: boolean;
  }): Promise<ApiResponse<any>> {
    return this.request('/api/campaigns', {
      method: 'POST',
      body: JSON.stringify(campaignData),
    });
  }

  // Campaign management endpoints
  async getCampaigns(params?: {
    page?: number;
    per_page?: number;
    status?: string;
    search?: string;
    sort_by?: string;
    sort_order?: string;
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }
    const queryString = queryParams.toString();
    return this.request(`/api/campaigns${queryString ? `?${queryString}` : ''}`);
  }

  async getCampaign(campaignId: string): Promise<ApiResponse<any>> {
    return this.request(`/api/campaigns/${campaignId}`);
  }

  async getCampaignDetails(campaignId: string, params?: {
    include_keywords?: boolean;
    include_analytics?: boolean;
    keyword_limit?: number;
    _t?: number; // Cache-busting timestamp
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }
    const queryString = queryParams.toString();
    return this.request(`/api/campaign-details/${campaignId}${queryString ? `?${queryString}` : ''}`);
  }

  async updateCampaign(campaignId: string, data: {
    name?: string;
    niche?: string;
    status?: string;
  }): Promise<ApiResponse<any>> {
    return this.request(`/api/campaigns/${campaignId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCampaign(campaignId: string): Promise<ApiResponse<any>> {
    return this.request(`/api/campaigns/${campaignId}`, {
      method: 'DELETE',
    });
  }

  async getCampaignStats(): Promise<ApiResponse<any>> {
    return this.request('/api/campaigns/stats');
  }

  async getCampaignKeywords(campaignId: string, params?: {
    page?: number;
    per_page?: number;
    status?: string;
    search?: string;
    sort_by?: string;
    sort_order?: string;
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }
    const queryString = queryParams.toString();
    return this.request(`/api/campaigns/${campaignId}/keywords${queryString ? `?${queryString}` : ''}`);
  }

  // User profile endpoints
  async getUserProfile(): Promise<ApiResponse<{ user: User }>> {
    return this.request<{ user: User }>('/api/user/basic-profile');
  }

  async updateUserProfile(profileData: {
    name?: string;
    email?: string;
    password?: string;
  }): Promise<ApiResponse<{ user: User; message: string }>> {
    return this.request<{ user: User; message: string }>('/api/user/basic-profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  // Settings endpoints

  async getUserPreferences(): Promise<ApiResponse<{ preferences: UserPreferences }>> {
    return this.request<{ preferences: UserPreferences }>('/api/settings/preferences');
  }

  async saveUserPreferences(preferences: Partial<UserPreferences>): Promise<ApiResponse<{ preferences: UserPreferences; message: string }>> {
    return this.request<{ preferences: UserPreferences; message: string }>('/api/settings/preferences', {
      method: 'PUT',
      body: JSON.stringify(preferences),
    });
  }

  // Watchlist methods
  async getWatchlist(): Promise<ApiResponse<any>> {
    return this.request('/api/watchlist');
  }

  async addToWatchlist(keywordId: string): Promise<ApiResponse<any>> {
    return this.request('/api/watchlist', {
      method: 'POST',
      body: JSON.stringify({ keyword_id: keywordId }),
    });
  }

  async removeFromWatchlist(keywordId: string): Promise<ApiResponse<any>> {
    return this.request(`/api/watchlist/${keywordId}`, {
      method: 'DELETE',
    });
  }

  async getKeywordDetails(keywordId: string): Promise<ApiResponse<any>> {
    return this.request(`/api/keywords/${keywordId}`);
  }

  async deleteKeyword(keywordId: string): Promise<ApiResponse<any>> {
    return this.delete(`/api/keywords/${keywordId}`);
  }

  async addKeywordsToCampaign(campaignId: string, data: {
    bulk_keywords: string;
    process_keywords: boolean;
  }): Promise<ApiResponse<any>> {
    return this.post(`/api/campaigns/${campaignId}/keywords`, data);
  }

  async refreshKeywordAnalysis(keywordId: string): Promise<ApiResponse<any>> {
    return this.request(`/api/keywords/${keywordId}/refresh`, {
      method: 'POST',
    });
  }

  // Notification endpoints
  async getNotifications(params?: {
    page?: number;
    per_page?: number;
    type?: string;
    unread_only?: boolean;
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }
    const queryString = queryParams.toString();
    return this.request(`/api/notifications${queryString ? `?${queryString}` : ''}`);
  }

  async markNotificationAsRead(notificationId: string): Promise<ApiResponse<any>> {
    return this.request(`/api/notifications/${notificationId}/read`, {
      method: 'PUT',
    });
  }

  async markAllNotificationsAsRead(): Promise<ApiResponse<any>> {
    return this.request('/api/notifications/mark-all-read', {
      method: 'PUT',
    });
  }

  async getNotificationStats(): Promise<ApiResponse<any>> {
    return this.request('/api/notifications/stats');
  }

  // Add more endpoints as needed...
}

// Export singleton instance
export const apiClient = new ApiClient();

// Export the class for testing or custom instances
export { ApiClient };