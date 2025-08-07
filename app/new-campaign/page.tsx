"use client"

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle, XCircle, TrendingUp, Target, BarChart3, Activity, HelpCircle } from "lucide-react";
import { withAuth } from "@/contexts/auth-context";
import { useAuth } from "@/contexts/auth-context";
import { apiClient } from "@/lib/api";

function NewCampaign() {
  const router = useRouter();
  const { user } = useAuth();
  
  const [campaignName, setCampaignName] = useState("");
  const [selectedNiche, setSelectedNiche] = useState("");
  const [singleKeyword, setSingleKeyword] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [bulkKeywords, setBulkKeywords] = useState("");
  const [enableSuggestions, setEnableSuggestions] = useState(false);
  const [inputMethod, setInputMethod] = useState("manual");
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [dashboardMetrics, setDashboardMetrics] = useState({
    activeCampaigns: 0,
    totalKeywords: 0,
    avgSearchVolume: 0,
    avgDifficulty: 0,
    totalVolume: 0
  });
  const [metricsLoading, setMetricsLoading] = useState(true);

  // Fetch dashboard metrics on component mount
  useEffect(() => {
    const fetchDashboardMetrics = async () => {
      try {
        setMetricsLoading(true);
        const response = await apiClient.getDashboardMetrics();
        if (response.data && !response.error) {
          const metrics = response.data.metrics;
          setDashboardMetrics({
            activeCampaigns: metrics.active_campaigns || 0,
            totalKeywords: metrics.total_keywords || 0,
            avgSearchVolume: Math.round(metrics.avg_search_volume || 0),
            avgDifficulty: Math.round(metrics.avg_difficulty_score || 0),
            totalVolume: metrics.total_monthly_volume || 0
          });
        }
      } catch (error) {
        console.error('Failed to fetch dashboard metrics:', error);
      } finally {
        setMetricsLoading(false);
      }
    };

    fetchDashboardMetrics();
  }, []);

  // Helper function to format large numbers
  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  // Parse bulk keywords for preview
  const keywordList = bulkKeywords
    .split('\n')
    .map(k => k.trim())
    .filter(k => k.length > 0);

  const handleCsvUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'text/csv') {
      setCsvFile(file);
      setError("");
    } else {
      setError("Please select a valid CSV file");
    }
  };

  const processCsvFile = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const text = e.target?.result as string;
          if (!text) {
            reject(new Error('Failed to read file content'));
            return;
          }
          const lines = text.split('\n');
          // Skip header row and extract two columns: keyword, city
          const keywordEntries = lines
            .slice(1)
            .map((line: string) => {
              const columns = line.split(',').map(col => col.trim());
              const keyword = columns[0];
              const city = columns[1];
              
              // Validate that both columns have values
              if (keyword && city) {
                return `${keyword}, ${city}`;
              }
              return null;
            })
            .filter((entry: string | null) => entry !== null);
          
          resolve(keywordEntries.join('\n'));
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  };

  const handleAddCampaign = async () => {
    setError("");
    setSuccess("");
    
    // Validation
    if (!campaignName.trim()) {
      setError("Campaign name is required");
      setTimeout(() => {
        setError("");
      }, 5000);
      return;
    }
    
    if (!selectedNiche) {
      setError("Please select a niche");
      setTimeout(() => {
        setError("");
      }, 5000);
      return;
    }

    let keywordsToProcess = "";
    
    try {
      setIsLoading(true);
      
      // Get keywords based on input method
      if (inputMethod === "manual") {
        keywordsToProcess = bulkKeywords.trim();
      } else if (inputMethod === "csv" && csvFile) {
        keywordsToProcess = await processCsvFile(csvFile);
      }
      
      if (!keywordsToProcess) {
        setError("Please provide keywords for the campaign");
        setTimeout(() => {
          setError("");
        }, 5000);
        setIsLoading(false);
        return;
      }

      // Prepare campaign data
      const campaignData = {
        name: campaignName.trim(),
        niche: selectedNiche,
        status: "pending",
        bulk_keywords: keywordsToProcess,
        process_keywords: true // Enable keyword data enrichment
      };

      // Make API call to create campaign using the API client
      const response = await apiClient.createCampaign(campaignData);

      if (response.data && !response.error) {
        const processedCount = response.data.keyword_processing?.processed_count || 0;
        const failedKeywords = response.data.keyword_processing?.failed_keywords || [];
        
        // Check for failed keywords due to city validation
        if (failedKeywords.length > 0) {
          const cityErrors = failedKeywords.filter((failed: any) => 
            failed.error && failed.error.includes('not found in our database')
          );
          
          if (cityErrors.length > 0) {
            const errorDetails = cityErrors.map((failed: any) => 
              `"${failed.keyword}" (${failed.city}, ${failed.state}): City not found`
            ).join('; ');
            
            if (processedCount === 0) {
              setError(`Campaign creation failed: All ${cityErrors.length} keyword(s) were rejected due to invalid cities: ${errorDetails}. Please use valid US city names.`);
            } else {
              setError(`Campaign created but ${cityErrors.length} keyword(s) were rejected due to invalid cities: ${errorDetails}. Please use valid US city names.`);
            }
          } else {
            if (processedCount === 0) {
              setError(`Campaign creation failed: All ${failedKeywords.length} keyword(s) failed processing. Please check your keyword format.`);
            } else {
              setError(`Campaign created but ${failedKeywords.length} keyword(s) failed processing. Please check your keyword format.`);
            }
          }
        } else if (processedCount === 0) {
          setError(`Campaign creation failed: No keywords were processed. Please check your input format and ensure cities are valid US cities.`);
        } else {
          setSuccess(`Campaign "${campaignName}" created successfully! ${processedCount} keywords processed.`);
        }
        
        // Reset form
        setCampaignName("");
        setSelectedNiche("");
        setBulkKeywords("");
        setCsvFile(null);
        
        // Clear messages after 8 seconds for longer error messages
        setTimeout(() => {
          setSuccess("");
          setError("");
        }, 8000);
      } else {
        const errorMsg = response.error || 'Failed to create campaign';
        setError(errorMsg);
        // Clear error message after 5 seconds
        setTimeout(() => {
          setError("");
        }, 5000);
      }
    } catch (error) {
      console.error('Campaign creation error:', error);
      const errorMsg = 'An error occurred while creating the campaign. Please try again.';
      setError(errorMsg);
      // Clear error message after 5 seconds
      setTimeout(() => {
        setError("");
      }, 5000);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex-1 p-6">
      {/* Page Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">New Campaign</h1>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Column - Form Section (60%) */}
        <div className="lg:col-span-3 pr-10">
          <div className="space-y-6">
          <CardHeader className="p-0">
              <CardTitle className="text-xl font-bold">Start New Keyword Campaign</CardTitle>
              <CardDescription>
                Enter campaign details and your target keywords for analysis.
              </CardDescription>
            </CardHeader>
            {/* Error/Success Messages */}
            {error && (
              <Alert className="mb-6 border-red-200 bg-red-50">
                <XCircle className="h-4 w-4 stroke-red-600" />
                <AlertDescription className="text-red-800">{error}</AlertDescription>
              </Alert>
            )}
            
            {success && (
              <Alert className="mb-6 border-green-200 bg-green-50">
                <CheckCircle className="h-4 w-4 stroke-green-600" />
                <AlertDescription className="text-green-800">{success}</AlertDescription>
              </Alert>
            )}

            {/* Campaign Name */}
            <div className="space-y-2">
              <Label htmlFor="campaign-name">Campaign Name <span className="text-red-500">*</span></Label>
              <Input
                id="campaign-name"
                placeholder="e.g., Plumber 101"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)} 
                className="w-1/2"
                disabled={isLoading}
              />
            </div>

            {/* Niche Selection */}
            <div className="space-y-2">
              <Label htmlFor="niche-select">Niche <span className="text-red-500">*</span></Label>
              <Select value={selectedNiche} onValueChange={setSelectedNiche} disabled={isLoading}>
                <SelectTrigger className="w-3xs">
                  <SelectValue placeholder="Select a Niche" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pest Control">Pest Control</SelectItem>
                  <SelectItem value="Plumbing">Plumbing</SelectItem>
                  <SelectItem value="Roofing">Roofing</SelectItem>
                  <SelectItem value="Electricians">Electricians</SelectItem>
                  <SelectItem value="Locksmith">Locksmith</SelectItem>
                  <SelectItem value="HVAC">HVAC</SelectItem>
                  <SelectItem value="Dentists">Dentists</SelectItem>
                  <SelectItem value="Tree Service">Tree Service</SelectItem>
                  <SelectItem value="Carpet Cleaning">Carpet Cleaning</SelectItem>
                  <SelectItem value="Landscaping">Landscaping</SelectItem>
                  <SelectItem value="Painting">Painting</SelectItem>
                  <SelectItem value="Appliance Repair">Appliance Repair</SelectItem>
                  <SelectItem value="Bathroom Remodeling">Bathroom Remodeling</SelectItem>
                  <SelectItem value="Gutters">Gutters</SelectItem>
                  <SelectItem value="Lawn Care">Lawn Care</SelectItem>
                  <SelectItem value="Mold Remediation">Mold Remediation</SelectItem>
                  <SelectItem value="Movers">Movers</SelectItem>
                  <SelectItem value="Solar Installation">Solar Installation</SelectItem>
                  <SelectItem value="Water Damage Restoration">Water Damage Restoration</SelectItem>
                  <SelectItem value="Wildlife Control">Wildlife Control</SelectItem>
                  <SelectItem value="House Cleaning">House Cleaning</SelectItem>
                  <SelectItem value="Concrete Contractors">Concrete Contractors</SelectItem>
                  <SelectItem value="Waterproofers">Waterproofers</SelectItem>
                  <SelectItem value="Heating Contractors">Heating Contractors</SelectItem>
                  <SelectItem value="Pool Services">Pool Services</SelectItem>
                  <SelectItem value="Fencing Contractors">Fencing Contractors</SelectItem>
                  <SelectItem value="Junk Removal & Cleanout">Junk Removal & Cleanout</SelectItem>
                  <SelectItem value="Garage Doors">Garage Doors</SelectItem>
                  <SelectItem value="Air Duct Cleaning">Air Duct Cleaning</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Keyword Input Method */}
            <div className="space-y-2">
              <Label>Keyword Input Method <span className="text-red-500">*</span></Label>
              <Tabs value={inputMethod} onValueChange={setInputMethod} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="manual" disabled={isLoading}>Manual Input</TabsTrigger>
                  <TabsTrigger value="csv" disabled={isLoading}>CSV Upload</TabsTrigger>
                </TabsList>
                
                <TabsContent value="manual" className="space-y-4 mt-4">
                  {/* Bulk Keywords */}
                  <div className="space-y-2">
                    <Label className="mb-4" htmlFor="bulk-keywords">Bulk Keywords (one per line)</Label>
                    <Textarea
                      id="bulk-keywords"
                      placeholder="Enter keywords with location, e.g.: plumber dallas tx, Dallas, TX"
                      onChange={(e) => setBulkKeywords(e.target.value)}
                      className="h-48"
                      disabled={isLoading}
                    />
                    <p className="text-sm text-muted-foreground">
                      Enter keywords with location information. Format: "keyword, city, state"
                    </p>
                  </div>

                  {/* Keywords Preview */}
                  {keywordList.length > 0 && (
                    <div className="space-y-2">
                      <Label className="mb-4">Keywords Preview ({keywordList.length} keywords)</Label>
                      <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                        {keywordList.slice(0, 20).map((keyword, index) => (
                          <Badge key={index} variant="secondary">
                            {keyword}
                          </Badge>
                        ))}
                        {keywordList.length > 20 && (
                          <Badge variant="outline">+{keywordList.length - 20} more</Badge>
                        )}
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="csv" className="space-y-4">
                  <div className="space-y-4">
                    <div className="grid w-full max-w-sm items-center gap-3">
                      <Label className="mt-4" htmlFor="csv-upload">Upload CSV File</Label>
                      <Input
                        id="csv-upload"
                        type="file"
                        accept=".csv"
                        className="cursor-pointer"
                        onChange={handleCsvUpload}
                        disabled={isLoading}
                      />
                    </div>
                    {csvFile && (
                      <div className="text-sm text-green-600">
                        ✓ File selected: {csvFile.name}
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground">
                      Upload a CSV file with three columns: <strong>keyword, city, state</strong>. 
                      The file must have a header row with these exact column names. 
                      Example: "plumber, Dallas, TX"
                    </p>
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            {/* City Validation Warning */}
            <Alert className="border-amber-200 bg-amber-50 text-amber-800">
              <HelpCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>City Validation:</strong> Only valid US cities are accepted. Keywords with invalid cities will be rejected and detailed feedback will be provided.
              </AlertDescription>
            </Alert>

            {/* Add Campaign Button */}
            <div className="flex justify-left">
              <Button 
                onClick={handleAddCampaign}
                size="lg"
                className="text-white"
                disabled={isLoading || !campaignName.trim() || !selectedNiche}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Campaign...
                  </>
                ) : (
                  "Add Campaign"
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Right Column - Overview Section (40%) */}
        <div className="lg:col-span-2 space-y-2">
          {/* Campaign Overview */}
          <CardTitle className="text-xl font-bold">Campaign Overview</CardTitle>
          <CardDescription className="mb-4">Snapshot of your active keyword campaigns.</CardDescription>

          {/* Key Metrics */}
              {metricsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  <span className="ml-2 text-sm text-muted-foreground">Loading metrics...</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Active Campaigns */}
                  <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 rounded-lg border">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-blue-500 rounded-lg">
                        <Activity className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-blue-900 dark:text-blue-100">Active Campaigns</p>
                        <p className="text-xs text-blue-700 dark:text-blue-300">Currently running</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">{dashboardMetrics.activeCampaigns}</p>
                    </div>
                  </div>

                  {/* Total Keywords */}
                  <div className="flex items-center justify-between p-4 bg-gradient-to-r from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 rounded-lg border">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-green-500 rounded-lg">
                        <Target className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-green-900 dark:text-green-100">Keywords Analyzed</p>
                        <p className="text-xs text-green-700 dark:text-green-300">Total processed</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-green-900 dark:text-green-100">{formatNumber(dashboardMetrics.totalKeywords)}</p>
                    </div>
                  </div>

                  {/* Average Search Volume */}
                  <div className="flex items-center justify-between p-4 bg-gradient-to-r from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900 rounded-lg border">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-purple-500 rounded-lg">
                        <TrendingUp className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-purple-900 dark:text-purple-100">Avg. Search Vol.</p>
                        <p className="text-xs text-purple-700 dark:text-purple-300">Monthly searches</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">{formatNumber(dashboardMetrics.avgSearchVolume)}</p>
                      <p className="text-xs text-purple-700 dark:text-purple-300">/month</p>
                    </div>
                  </div>

                  {/* Average Difficulty */}
                  <div className="flex items-center justify-between p-4 bg-gradient-to-r from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900 rounded-lg border">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-orange-500 rounded-lg">
                        <BarChart3 className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-orange-900 dark:text-orange-100">Avg. Difficulty</p>
                        <p className="text-xs text-orange-700 dark:text-orange-300">Competition level</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-orange-900 dark:text-orange-100">{dashboardMetrics.avgDifficulty}</p>
                      <p className="text-xs text-orange-700 dark:text-orange-300">/100</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Total Monthly Volume Summary */}
              {!metricsLoading && dashboardMetrics.totalVolume > 0 && (
                <div className="mt-6 p-4 bg-gradient-to-r from-indigo-50 to-indigo-100 dark:from-indigo-950 dark:to-indigo-900 rounded-lg border">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-indigo-900 dark:text-indigo-100">Total Monthly Search Volume</p>
                      <p className="text-xs text-indigo-700 dark:text-indigo-300">Combined potential reach across all keywords</p>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-bold text-indigo-900 dark:text-indigo-100">{formatNumber(dashboardMetrics.totalVolume)}</p>
                      <p className="text-xs text-indigo-700 dark:text-indigo-300">searches/month</p>
                    </div>
                  </div>
                </div>
              )}
          
        </div>
      </div>
    </main>
  );
}

export default withAuth(NewCampaign);