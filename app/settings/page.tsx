"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import { withAuth } from "@/contexts/auth-context";
import { useState, useEffect } from "react";
import { apiClient, UserPreferences } from "@/lib/api";

function Settings() {
  const [preferences, setPreferences] = useState<UserPreferences>({
    email_notifications: true,
    analysis_frequency: 'weekly',
    theme: 'system',
    default_keyword_filter: '',
    auto_refresh: true,
    data_retention_period: 90,
    notification_email: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Auto-dismiss alerts after 5 seconds
  useEffect(() => {
    if (alert) {
      const timer = setTimeout(() => {
        setAlert(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [alert]);

  // Load initial data
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const preferencesResponse = await apiClient.getUserPreferences();

      if (preferencesResponse.data) {
        setPreferences(preferencesResponse.data.preferences);
      }
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to load settings' });
    } finally {
      setLoading(false);
    }
  };



  const handleSavePreferences = async () => {
    try {
      setSaving(true);
      const response = await apiClient.saveUserPreferences(preferences);

      if (response.error) {
        setAlert({ type: 'error', message: response.error });
      } else {
        setAlert({ type: 'success', message: 'Preferences saved successfully' });
      }
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to save preferences' });
    } finally {
      setSaving(false);
    }
  };



  if (loading) {
    return (
      <main className="flex flex-col p-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading settings...</span>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-col p-6">
    
      {/* Page Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Settings</h1>
      </div>

      {/* Alert */}
      {alert && (
        <Alert className={`mb-4 ${alert.type === 'error' ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'}`}>
          {alert.type === 'error' ? <XCircle className="h-4 w-4 stroke-red-600" /> : <CheckCircle className="h-4 w-4 stroke-green-600" />}
          <AlertDescription className={`${alert.type === 'error' ? 'text-red-800' : 'text-green-800'}`}>{alert.message}</AlertDescription>
        </Alert>
      )}

      <div className="max-w-2xl">
        {/* Preferences Section */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Preferences</h2>
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-6">
                {/* Default Keyword Filter */}
                <div className="grid gap-4">
                  <Label htmlFor="default-filter">Default Keyword Filter</Label>
                  <Input
                    id="default-filter"
                    placeholder="e.g., min volume: 1000"
                    value={preferences.default_keyword_filter}
                    onChange={(e) => setPreferences(prev => ({ ...prev, default_keyword_filter: e.target.value }))}
                  />
                  <p className="text-sm text-muted-foreground">
                    Enter custom filter criteria for keyword analysis.
                  </p>
                </div>

                {/* Enable Auto-Refresh */}
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="auto-refresh">Enable Auto-Refresh</Label>
                    <p className="text-sm text-muted-foreground">
                      Automatically refresh data in reports every 5 minutes.
                    </p>
                  </div>
                  <Switch 
                    id="auto-refresh" 
                    checked={preferences.auto_refresh}
                    onCheckedChange={(checked) => setPreferences(prev => ({ ...prev, auto_refresh: checked }))}
                  />
                </div>

                {/* Data Retention Period */}
                <div className="grid gap-4">
                  <Label htmlFor="retention-period">Data Retention Period</Label>
                  <Select 
                    value={preferences.data_retention_period?.toString() || '90'}
                    onValueChange={(value) => setPreferences(prev => ({ ...prev, data_retention_period: parseInt(value) }))}
                  >
                    <SelectTrigger id="retention-period">
                      <SelectValue placeholder="Select retention period" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7">7 Days</SelectItem>
                      <SelectItem value="30">30 Days</SelectItem>
                      <SelectItem value="90">90 Days</SelectItem>
                      <SelectItem value="365">1 Year</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground">
                    Define how long your analysis data is stored before archival.
                  </p>
                </div>

                {/* Notification Email */}
                <div className="grid gap-4">
                  <Label htmlFor="notification-email">Notification Email</Label>
                  <Input
                    id="notification-email"
                    type="email"
                    placeholder="user@example.com"
                    value={preferences.notification_email}
                    onChange={(e) => setPreferences(prev => ({ ...prev, notification_email: e.target.value }))}
                  />
                  <p className="text-sm text-muted-foreground">
                    Email address for system notifications and alerts.
                  </p>
                </div>

                {/* Email Notifications */}
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Email Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive email notifications for important updates.
                    </p>
                  </div>
                  <Switch 
                    checked={preferences.email_notifications}
                    onCheckedChange={(checked) => setPreferences(prev => ({ ...prev, email_notifications: checked }))}
                  />
                </div>

                {/* Analysis Frequency */}
                <div className="grid gap-4">
                  <Label htmlFor="analysis-frequency">Analysis Frequency</Label>
                  <Select 
                    value={preferences.analysis_frequency}
                    onValueChange={(value: 'daily' | 'weekly' | 'monthly') => setPreferences(prev => ({ ...prev, analysis_frequency: value }))}
                  >
                    <SelectTrigger id="analysis-frequency">
                      <SelectValue placeholder="Select frequency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground">
                    How often to run automated keyword analysis.
                  </p>
                </div>

                {/* Save Changes */}  
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => loadSettings()}>Cancel</Button>
                    <Button 
                      className="text-white" 
                      onClick={handleSavePreferences}
                      disabled={saving}
                    >
                      {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Save Changes
                    </Button>
                  </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}

export default withAuth(Settings);