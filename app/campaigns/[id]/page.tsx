"use client"

import { useState, use, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { withAuth } from "@/contexts/auth-context"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Separator } from "@/components/ui/separator"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { Search, Download, RefreshCw, Eye, HelpCircle, Filter, Grid, List, CheckCircle, CircleX, BarChart3, X, TrendingUp, Users, Target, Link, Star, Clock, Globe, Loader2, Trash2, Plus, ChevronUp, ChevronDown } from "lucide-react"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, BarChart, Bar, Tooltip as ChartTooltip } from "recharts"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { useCampaign, useCampaignDetails } from "@/hooks/useCampaign"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { apiClient } from "@/lib/api"
import { toast } from "sonner"

// Helper function to format data with fallback to "-"
const formatValue = (value: any, formatter?: (val: any) => string): string => {
  if (value === null || value === undefined || value === '') {
    return '-';
  }
  return formatter ? formatter(value) : value.toString();
};

const formatNumber = (value: number | null | undefined): string => {
  return formatValue(value, (val) => val.toLocaleString());
};

const formatCurrency = (value: number | null | undefined): string => {
  return formatValue(value, (val) => `$${typeof val === 'number' ? val.toFixed(2) : '0.00'}`);
};

const formatPercentage = (value: number | null | undefined): string => {
  return formatValue(value, (val) => `${val}%`);
};

const formatRelativeTime = (dateString: string | null | undefined): string => {
  if (!dateString) return 'Never';
  
  const now = new Date();
  const date = new Date(dateString);
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) {
    return `${diffInSeconds} sec${diffInSeconds !== 1 ? 's' : ''} ago`;
  }
  
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} min${diffInMinutes !== 1 ? 's' : ''} ago`;
  }
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`;
  }
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) {
    return `${diffInDays} day${diffInDays !== 1 ? 's' : ''} ago`;
  }
  
  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths} month${diffInMonths !== 1 ? 's' : ''} ago`;
  }
  
  const diffInYears = Math.floor(diffInMonths / 12);
  return `${diffInYears} year${diffInYears !== 1 ? 's' : ''} ago`;
};

// Keyword Details Content Component
function KeywordDetailsContent({ 
  keyword, 
  keywordId, 
  isWatchlisted, 
  onWatchlistToggle,
  allKeywords = [],
  campaignKeywords = [],
  onReload
}: { 
  keyword: string;
  keywordId: string;
  isWatchlisted: boolean;
  onWatchlistToggle: (keywordId: string) => void;
  allKeywords?: any[];
  campaignKeywords?: any[];
  onReload?: () => void;
}) {
  const [keywordData, setKeywordData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isAnalyzingSERP, setIsAnalyzingSERP] = useState(false)
  const [isReloading, setIsReloading] = useState(false)

  const fetchKeywordDetails = async () => {
    try {
      setLoading(true)
      const response = await apiClient.getKeywordDetails(keywordId)
      if (response.error) {
        setError(response.error)
      } else {
        setKeywordData(response.data?.keyword)
        setError(null)
      }
    } catch (err) {
      setError('Failed to fetch keyword details')
    } finally {
      setLoading(false)
    }
  }

  const handleReload = async () => {
    try {
      setIsReloading(true)
      await fetchKeywordDetails()
      onReload?.()
      //toast.success('Drawer content reloaded successfully')
    } catch (err) {
      toast.error('Failed to reload drawer content')
    } finally {
      setIsReloading(false)
    }
  }

  useEffect(() => {
    fetchKeywordDetails()
  }, [keywordId])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (error || !keywordData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-muted-foreground">{error || 'Keyword not found'}</p>
        </div>
      </div>
    )
  }

  // Extract domain from keyword for domain availability check
  const extractDomain = (keyword: string) => {
    return keyword.toLowerCase().replace(/[^a-z0-9]/g, '')
  }

  const domain = extractDomain(keywordData.keyword || keyword)

  // Process SERP results
  const serpResults = (keywordData.serp_results || []).sort((a: any, b: any) => (a.rank || 0) - (b.rank || 0))
  
  // Calculate metrics from SERP results
  const getPopulationData = () => {
    const population = keywordData.population || 0
    return population.toLocaleString()
  }

  const calculateAvgBacklinks = () => {
    if (!serpResults.length) return 0
    const avgBacklinks = serpResults.reduce((sum: number, result: any) => sum + (result.backlinks || 0), 0) / serpResults.length
    return avgBacklinks.toFixed(0)
  }

  // Create DA/PA distribution data
  const createDADistribution = () => {
    const ranges = {
      'DA 0-20': 0,
      'DA 21-40': 0,
      'DA 41-60': 0,
      'DA 61-80': 0,
      'DA 81-100': 0
    }
    
    serpResults.forEach((result: any) => {
      const da = result.domain_authority || 0
      if (da <= 20) ranges['DA 0-20']++
      else if (da <= 40) ranges['DA 21-40']++
      else if (da <= 60) ranges['DA 41-60']++
      else if (da <= 80) ranges['DA 61-80']++
      else ranges['DA 81-100']++
    })
    
    return Object.entries(ranges).map(([range, value]) => ({ range, value }))
  }

  // Create trends data from keyword.trends
  const createTrendsData = () => {
    if (!keywordData.trend || !Array.isArray(keywordData.trend)) {
      // Default 6 months data if no trends available
      return [
        { month: 'Jan', volume: keywordData.search_volume || 0 },
        { month: 'Feb', volume: keywordData.search_volume || 0 },
        { month: 'Mar', volume: keywordData.search_volume || 0 },
        { month: 'Apr', volume: keywordData.search_volume || 0 },
        { month: 'May', volume: keywordData.search_volume || 0 },
        { month: 'Jun', volume: keywordData.search_volume || 0 }
      ]
    }
    
    // Parse trends data with year, month, and value format
    const trends = keywordData.trend
    
    // Convert month names to short format and use value property
    const monthMap: { [key: string]: string } = {
      'January': 'Jan', 'February': 'Feb', 'March': 'Mar',
      'April': 'Apr', 'May': 'May', 'June': 'Jun',
      'July': 'Jul', 'August': 'Aug', 'September': 'Sep',
      'October': 'Oct', 'November': 'Nov', 'December': 'Dec'
    }
    
    // Get only the last 6 months of data
    const last6Months = trends.slice(-6)
    
    return last6Months.map((trend: any) => ({
      month: monthMap[trend.month] || trend.month,
      volume: trend.value || 0
    }))
  }

  const getSiteTypeColor = (siteType: string) => {
    switch (siteType) {
      case "Directory": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
      case "Aggregator": return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300"
      case "Franchise": return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300"
      case "Local News": return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300"
      case "GOV": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
      case "Chamber": return "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300"
      case "Social Media": return "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-300"
      case "Local": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300"
    }
  }

    const getDAPAColor = (score: number) => {
    if (score <= 15) return "bg-green-100 dark:bg-green-900/20";      // Very Easy
    if (score <= 30) return "bg-lime-50 dark:bg-lime-800/20";        // Easy
    if (score <= 50) return "bg-yellow-100 dark:bg-yellow-800/20";   // Moderate
    return "bg-red-100 dark:bg-red-900/20";                          // Hard
  };

  const handleAnalyzeSERP = async (keywordId: string) => {
    try {
      setIsAnalyzingSERP(true)
      
      const response = await apiClient.refreshKeywordAnalysis(keywordId)
      
      if (response.error) {
        throw new Error(response.error)
      }
      
      toast.success(
        'SERP Analysis Started',
        {
          description: 'Fresh SERP data collection and analysis has been triggered. The results will update automatically when complete.',
          duration: 4000
        }
      )
      
      // Refresh the keyword data after a short delay to show updated status
      setTimeout(async () => {
        try {
          const updatedResponse = await apiClient.getKeywordDetails(keywordId)
          if (!updatedResponse.error) {
            setKeywordData(updatedResponse.data?.keyword)
          }
        } catch (err) {
          console.error('Failed to refresh keyword data:', err)
        }
      }, 2000)
      
    } catch (error: any) {
      console.error('Failed to analyze SERP:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Failed to start SERP analysis'
      toast.error(
        'SERP Analysis Failed',
        {
          description: errorMessage,
          duration: 4000
        }
      )
    } finally {
      setIsAnalyzingSERP(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-bold">Keyword Details: <span className="text-primary">{keywordData.keyword}</span></h2>
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="sm"
              className="h-8 w-8 p-0 mt-0"
              onClick={() => onWatchlistToggle(keywordId)}
            >
              <Star 
                className={`h-5 w-5 ${
                  isWatchlisted 
                    ? 'fill-yellow-400 text-yellow-400' 
                    : 'text-gray-400'
                }`} 
              />
            </Button>
            {/* Domain availability badges - only show if keyword analysis is complete (not pending or initial_processed) */}
            {keywordData.keyword_status !== 'pending' && keywordData.keyword_status !== 'initial_processed' && (
              <>
                {/* .COM domain badge */}
                {keywordData.dotcom ? (
                  <a 
                    href={`https://www.namecheap.com/domains/registration/results/?domain=${domain}.com`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Badge className="bg-green-600 text-white hover:bg-green-700 text-xs cursor-pointer">
                      .COM
                    </Badge>
                  </a>
                ) : (
                  <Badge className="bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500 text-xs">
                    .COM
                  </Badge>
                )}
                
                {/* .NET domain badge */}
                {keywordData.dotnet ? (
                  <a 
                    href={`https://www.namecheap.com/domains/registration/results/?domain=${domain}.net`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Badge className="bg-green-600 text-white hover:bg-green-700 text-xs cursor-pointer">
                      .NET
                    </Badge>
                  </a>
                ) : (
                  <Badge className="bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500 text-xs">
                    .NET
                  </Badge>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Keyword Dashboard Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="p-0">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Search Volume</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(keywordData.search_volume)}</div>
            <p className="text-xs text-muted-foreground">Monthly searches</p>
          </CardContent>
        </Card>
        <Card className="p-0">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Keyword Difficulty</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{keywordData.difficulty_score || 0}/100</div>
            <p className="text-xs text-muted-foreground">Difficulty score</p>
          </CardContent>
        </Card>
        <Card className="p-0">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">City Population</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{getPopulationData()}</div>
            <p className="text-xs text-muted-foreground">{keywordData.city}, {keywordData.state}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg Backlinks</CardTitle>
            <Link className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{calculateAvgBacklinks()}</div>
            <p className="text-xs text-muted-foreground">From SERP results</p>
          </CardContent>
        </Card>
      </div>

      {/* Visual Insights */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-0">
          <CardHeader>
            <CardTitle className="text-md font-bold">Domain Authority Distribution (Top 10)</CardTitle>
            <p className="text-sm text-muted-foreground">Breakdown of DA scores for top ranking pages</p>
          </CardHeader>
          <CardContent>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={createDADistribution()}
                  margin={{
                    top: 20,
                    right: 0,
                    left: -25,
                    bottom: 0,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={true} vertical={false} />
                  <XAxis 
                    dataKey="range" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    interval={0}
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
                  />
                  <Bar 
                    dataKey="value" 
                    fill="var(--chart-1)" 
                    radius={[2, 2, 0, 0]}
                    maxBarSize={48}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        <Card className="p-0">
          <CardHeader>
            <CardTitle className="text-md font-bold">Monthly Search Volume Trend</CardTitle>
            <p className="text-sm text-muted-foreground">Historical search volume trends for the keyword</p>
          </CardHeader>
          <CardContent>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={createTrendsData()}
                  margin={{
                    top: 20,
                    right: 8,
                    left: -25,
                    bottom: 0,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={true} vertical={false} />
                  <XAxis 
                    dataKey="month" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
                    tickFormatter={(value: number) => `${(value / 1000).toFixed(0)}K`}
                  />
                  <ChartTooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-background border border-border rounded-lg shadow-lg p-3">
                            <p className="text-sm font-medium text-foreground">{label}</p>
                            <p className="text-sm text-muted-foreground">
                              Volume: <span className="font-medium text-foreground">{payload[0].value?.toLocaleString()}</span>
                            </p>
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="volume" 
                    stroke="var(--chart-1)" 
                    strokeWidth={3}
                    dot={{ fill: 'var(--chart-1)', strokeWidth: 0, r: 4 }}
                    activeDot={{ r: 6, stroke: 'var(--chart-1)', strokeWidth: 2, fill: '#ffffff' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SERP Overview */}
      <CardHeader className="py-4 pl-0 pb-0 pr-0">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl font-bold">SERP Overview</CardTitle>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="h-4 w-4 text-muted-foreground" /> 
              Last updated: {formatRelativeTime(keywordData.serp_last_updated)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={handleReload}
              disabled={isReloading}
              variant="outline"
              size="sm"
              className="flex items-center gap-2 text-green-400 hover:text-green-600"
            >
              <RefreshCw className={`h-4 w-4 ${isReloading ? 'animate-spin' : ''}`} />
              
            </Button>
            <Button
              onClick={() => handleAnalyzeSERP(keywordId)}
              disabled={isAnalyzingSERP}
              variant="outline"
              size="sm"
              className="flex items-center gap-2 text-blue-400 hover:text-blue-600"
            >
              <RefreshCw className={`h-4 w-4 ${isAnalyzingSERP ? 'animate-spin' : ''}`} />
              {isAnalyzingSERP ? 'Analyzing...' : 'Analyze SERP'}
            </Button>
          </div>
        </div>
      </CardHeader>
      <div className="rounded-md border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted">
              <TableHead className="text-center">#</TableHead>
              <TableHead>URL</TableHead>
              <TableHead style={{boxShadow: '2px 0 4px rgba(0,0,0,0.075)'}}></TableHead>
              <TableHead className="pl-4">Site Type</TableHead>
              <TableHead className="text-center">DA</TableHead>
              <TableHead className="text-center">PA</TableHead>
              <TableHead className="text-center">Title</TableHead>
              <TableHead className="text-center">Desc</TableHead>
              <TableHead className="text-center">URL</TableHead>
              <TableHead className="text-center">Links</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {serpResults.length > 0 ? (
              serpResults.map((result: any) => (
                <TableRow key={result.id}>
                  <TableCell className={`font-medium text-center ${
                    (result.domain_authority < 15 && 
                     result.page_authority < 20 && 
                     result.backlinks < 30) ? 'text-yellow-500' : ''
                  }`}>{result.rank}</TableCell>
                  <TableCell className="max-w-[200px]">
                    <div>
                      <div className="font-medium text-blue-600 hover:underline cursor-pointer truncate"><a href={result.url} target="_blank" rel="noopener noreferrer">{result.title}</a></div>
                      <div className="text-xs text-muted-foreground truncate">{result.url}</div>
                    </div>
                  </TableCell>
                  <TableCell align="center" style={{boxShadow: '2px 0 4px rgba(0,0,0,0.075)'}}>
                    {(result.domain_authority < 15 && 
                      result.page_authority < 20 && 
                      result.backlinks < 30) && (
                      <img src='/low_site.svg' alt={result.title} style={{width: '20px'}} />
                    )}
                  </TableCell>
                  <TableCell className="pl-4">
                    <Badge className={getSiteTypeColor(result.site_type || 'Unknown')}>
                      {result.site_type || 'Unknown'}
                    </Badge>
                  </TableCell>
                  <TableCell className={`${getDAPAColor(result.domain_authority || 0)} text-center`}>
                    {result.domain_authority || 0}
                  </TableCell>
                  <TableCell className={`${getDAPAColor(result.page_authority || 0)} text-center`}>
                    {result.page_authority || 0}
                  </TableCell>
                  <TableCell align="center" className={`${result.title_match === null ? '' : result.title_match ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}>
                    {result.title_match === null ? (
                      <span className="text-muted-foreground">-</span>
                    ) : result.title_match ? (
                      <CheckCircle className="text-green-600 h-4 w-4" />
                    ) : (
                      <CircleX className="text-red-600 h-4 w-4" />
                    )}
                  </TableCell>
                  <TableCell align="center" className={`${result.desc_match === null ? '' : result.desc_match ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}>
                    {result.desc_match === null ? (
                      <span className="text-muted-foreground">-</span>
                    ) : result.desc_match ? (
                      <CheckCircle className="text-green-600 h-4 w-4" />
                    ) : (
                      <CircleX className="text-red-600 h-4 w-4" />
                    )}
                  </TableCell>
                  <TableCell align="center" className={`${result.url_match === null ? '' : result.url_match ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}>
                    {result.url_match === null ? (
                      <span className="text-muted-foreground">-</span>
                    ) : result.url_match ? (
                      <CheckCircle className="text-green-600 h-4 w-4" />
                    ) : (
                      <CircleX className="text-red-600 h-4 w-4" />
                    )}
                  </TableCell>
                  {/* <TableCell align="center">{formatNumber(result.referring_domains)}</TableCell> */}
                  <TableCell align="center">{formatNumber(result.backlinks)}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={10} className="p-4 text-center">
                  <p className="text-muted-foreground">No SERP results available for this keyword yet.</p>
                  <p className="text-sm text-muted-foreground mt-2">SERP analysis will be available after the keyword is processed.</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

    </div>
  )
}

function CampaignDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  // Use the campaign details hook to get both campaign and keywords
  const { 
    campaign, 
    keywords, 
    analytics, 
    loading, 
    error, 
    refetch,
    refreshKeywords 
  } = useCampaignDetails(resolvedParams.id, {
    include_keywords: true,
    include_analytics: true,
    keyword_limit: 100
  })
  
  const analyticsLoading = loading
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([])
  const [refreshingKeywords, setRefreshingKeywords] = useState<Set<string>>(new Set())
  const [volumeRange, setVolumeRange] = useState([0, 10000])
  const [cpcRange, setCpcRange] = useState([0, 100])
  const [difficultyRange, setDifficultyRange] = useState([0, 100])
  const [opportunityRange, setOpportunityRange] = useState([0, 100])
  const [populationRange, setPopulationRange] = useState([0, 5000000])
  const [keywordIntent, setKeywordIntent] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedKeywordForSERP, setSelectedKeywordForSERP] = useState<string | null>(null)
  const [selectedKeywordIdForSERP, setSelectedKeywordIdForSERP] = useState<string | null>(null)
  const [isSERPDrawerOpen, setIsSERPDrawerOpen] = useState(false)
  const [watchlistedKeywords, setWatchlistedKeywords] = useState<string[]>([])
  const [isNewKeywordDialogOpen, setIsNewKeywordDialogOpen] = useState(false)
  const [newKeywordsText, setNewKeywordsText] = useState("")
  const [isAddingKeywords, setIsAddingKeywords] = useState(false)
  const [isDeletingKeywords, setIsDeletingKeywords] = useState(false)
  const [isRefreshingTable, setIsRefreshingTable] = useState(false)
  const [sortBy, setSortBy] = useState<string | null>('opportunity');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)

  // Initialize watchlisted keywords from the keywords data
  useEffect(() => {
    if (keywords && keywords.length > 0) {
      const watchlisted = keywords
        .filter(keyword => keyword.watchlist === true)
        .map(keyword => keyword.id)
      setWatchlistedKeywords(watchlisted)
    }
  }, [keywords?.length])

  // Reset to first page when search query changes
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery])

  const handleKeywordSelect = (keywordId: string) => {
    setSelectedKeywords(prev => 
      prev.includes(keywordId) 
        ? prev.filter(id => id !== keywordId)
        : [...prev, keywordId]
    )
  }

  const handleSelectAll = () => {
    if (!filteredKeywords || filteredKeywords.length === 0) return
    
    if (selectedKeywords.length === filteredKeywords.length) {
      setSelectedKeywords([])
    } else {
      setSelectedKeywords(filteredKeywords.map(k => k.id))
    }
  }

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortOrder('asc')
    }
    setCurrentPage(1) // Reset to first page when sorting changes
  }

  const getSortIcon = (column: string) => {
    if (sortBy !== column) return null
    return sortOrder === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
  }

  const handleKeywordDetails = (keyword: string, keywordId: string) => {
    setSelectedKeywordForSERP(keyword)
    setSelectedKeywordIdForSERP(keywordId)
    setIsSERPDrawerOpen(true)
  }

  const handleWatchlistToggle = async (keywordId: string) => {
    try {
      
      const isCurrentlyWatchlisted = watchlistedKeywords.includes(keywordId)
      
      if (isCurrentlyWatchlisted) {
        // Remove from watchlist
        const response = await apiClient.removeFromWatchlist(keywordId)
        
        if (response.data && !response.error) {
          setWatchlistedKeywords(prev => prev.filter(id => id !== keywordId))
          // Update the keywords data to reflect the watchlist change
          if (keywords) {
            const updatedKeywords = keywords.map(k => 
              k.id === keywordId ? { ...k, watchlist: false } : k
            )
            // Force re-render by updating the keywords reference
            Object.assign(keywords, updatedKeywords)
          }
          toast.success('Removed from watchlist')
        } else {
          console.error('Error removing from watchlist:', response.error)
        }
      } else {
        // Add to watchlist
        const response = await apiClient.addToWatchlist(keywordId)
        
        if (response.data && !response.error) {
          setWatchlistedKeywords(prev => [...prev, keywordId])
          // Update the keywords data to reflect the watchlist change
          if (keywords) {
            const updatedKeywords = keywords.map(k => 
              k.id === keywordId ? { ...k, watchlist: true } : k
            )
            // Force re-render by updating the keywords reference
            Object.assign(keywords, updatedKeywords)
          }
          toast.success('Added to watchlist')
        } else {
          console.error('Error adding to watchlist:', response.error)
        }
      }
    } catch (error) {
      console.error('Error toggling watchlist:', error)
    }
  }

  // Helper functions to check if filters are at default values
  const isVolumeFilterActive = volumeRange[0] !== 0 || volumeRange[1] !== 10000
  const isCpcFilterActive = cpcRange[0] !== 0 || cpcRange[1] !== 100
  const isDifficultyFilterActive = difficultyRange[0] !== 0 || difficultyRange[1] !== 100
  const isOpportunityFilterActive = opportunityRange[0] !== 0 || opportunityRange[1] !== 100
  const isPopulationFilterActive = populationRange[0] !== 0 || populationRange[1] !== 5000000

  // Filter keywords based on search query and filters (only when actively used)
  const filteredKeywords = keywords?.filter(keyword => {
    // Exclude watchlisted keywords by default
    if (keyword.watchlist === true) {
      return false
    }
    
    // Search query filter (keyword name only)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      if (!keyword.keyword.toLowerCase().includes(query)) {
        return false
      }
    }
    
    // Volume range filter - only apply if user has changed from default
    if (isVolumeFilterActive) {
      const volume = keyword.search_volume || 0
      if (volume < volumeRange[0] || volume > volumeRange[1]) {
        return false
      }
    }
    
    // CPC range filter - only apply if user has changed from default
    if (isCpcFilterActive) {
      const cpc = keyword.cpc || 0
      if (cpc < cpcRange[0] || cpc > cpcRange[1]) {
        return false
      }
    }
    
    // Difficulty range filter - only apply if user has changed from default
    if (isDifficultyFilterActive && keyword.difficulty_score !== null && keyword.difficulty_score !== undefined) {
      if (keyword.difficulty_score < difficultyRange[0] || keyword.difficulty_score > difficultyRange[1]) {
        return false
      }
    }
    
    // Opportunity range filter - only apply if user has changed from default
    if (isOpportunityFilterActive && keyword.opportunity_rating !== null && keyword.opportunity_rating !== undefined) {
      if (keyword.opportunity_rating < opportunityRange[0] || keyword.opportunity_rating > opportunityRange[1]) {
        return false
      }
    }
    
    // Population range filter - only apply if user has changed from default
    if (isPopulationFilterActive) {
      const population = keyword.population || 0
      if (population < populationRange[0] || population > populationRange[1]) {
        return false
      }
    }
    

    
    return true
  })?.sort((a, b) => {
    // First, prioritize analyzed keywords (completed status)
    const aIsAnalyzed = a.keyword_status === 'completed'
    const bIsAnalyzed = b.keyword_status === 'completed'
    
    if (aIsAnalyzed && !bIsAnalyzed) return -1
    if (!aIsAnalyzed && bIsAnalyzed) return 1
    
    // If both have same analysis status, sort by selected criteria
    if (!sortBy) return 0
    
    let aValue: any, bValue: any
    
    switch (sortBy) {
      case 'volume':
        aValue = a.search_volume || 0
        bValue = b.search_volume || 0
        break
      case 'cpc':
        aValue = a.cpc || 0
        bValue = b.cpc || 0
        break
      case 'population':
        aValue = a.population || 0
        bValue = b.population || 0
        break
      case 'difficulty':
        aValue = a.difficulty_score || 0
        bValue = b.difficulty_score || 0
        break
      case 'opportunity':
        aValue = a.opportunity_rating || 0
        bValue = b.opportunity_rating || 0
        break
      case 'in_title':
        aValue = a.in_title || 0
        bValue = b.in_title || 0
        break
      case 'in_url':
        aValue = a.in_url || 0
        bValue = b.in_url || 0
        break
      case 'broad_match':
        aValue = a.broad_match || 0
        bValue = b.broad_match || 0
        break
      case 'phrase_match':
        aValue = a.phrase_match || 0
        bValue = b.phrase_match || 0
        break
      default:
        return 0
    }
    
    if (sortOrder === 'asc') {
      return aValue - bValue
    } else {
      return bValue - aValue
    }
  }) || []

  // Pagination calculations
  const totalItems = filteredKeywords.length
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedKeywords = filteredKeywords.slice(startIndex, endIndex)

  // Calculate total non-watchlist keywords count
  const totalNonWatchlistKeywords = keywords?.filter(keyword => keyword.watchlist !== true).length || 0

  const handleBulkAnalysis = () => {
    if (selectedKeywords.length === 0 || !filteredKeywords) return
    
    // Get selected keyword data
    const selectedKeywordData = filteredKeywords.filter(keyword => 
      selectedKeywords.includes(keyword.id)
    )
    
    // For now, we'll just log the selected keywords for bulk analysis
    // In a real app, this would open a bulk analysis dialog or navigate to analysis page
    console.log('Bulk analysis for keywords:', selectedKeywordData.map(k => k.keyword))
    
    // You can add more functionality here like:
    // - Open a modal with bulk analysis options
    // - Navigate to a bulk analysis page
    // - Show a summary of selected keywords
    alert(`Starting bulk analysis for ${selectedKeywords.length} selected keywords`)
  }

  const handleDeleteKeywords = async () => {
    if (selectedKeywords.length === 0) return
    
    setIsDeletingKeywords(true)
    try {
      // Delete each selected keyword
      const deletePromises = selectedKeywords.map(async (keywordId) => {
        const response = await apiClient.deleteKeyword(keywordId)
        return response
      })
      
      await Promise.all(deletePromises)
      
      // Clear selected keywords
      setSelectedKeywords([])
      
      // Refresh only the keywords data without triggering loading state
      await refreshKeywords()
      
      toast.success(`Successfully deleted ${selectedKeywords.length} keyword(s)`)
    } catch (error) {
      console.error('Error deleting keywords:', error)
      toast.error('Failed to delete keywords')
    } finally {
      setIsDeletingKeywords(false)
    }
  }

  const handleAddNewKeywords = async () => {
    if (!newKeywordsText.trim()) {
      toast.error('Please enter keywords to add')
      return
    }
    
    setIsAddingKeywords(true)
     try {
       const response = await apiClient.addKeywordsToCampaign(resolvedParams.id, {
         bulk_keywords: newKeywordsText,
         process_keywords: true
       })
       
       if (response.data) {
          const processedCount = response.data?.processed_count || 0
          const failedKeywords = response.data?.failed_keywords || []
          
          // Clear the textarea
          setNewKeywordsText('')
          
          // Close the dialog
          setIsNewKeywordDialogOpen(false)
          
          // Show refreshing indicator and add delay for backend processing
          setIsRefreshingTable(true)
          toast.info('🔄 Refreshing table with new keywords...', { duration: 2000 })
          
          setTimeout(async () => {
            try {
              // Refresh only the keywords data without triggering loading state
              await refreshKeywords()
              toast.success('✅ Table updated with latest data')
            } catch (error) {
              console.error('Failed to refresh table:', error)
              toast.error('Failed to refresh table data')
            } finally {
              setIsRefreshingTable(false)
            }
          }, 1000) // 1 second delay
          
          // Debug: Log the response data to check structure
         // console.log('Add keywords response:', response.data)
          
          // Show success message for processed keywords
          if (processedCount > 0) {
            toast.success(`✅ Successfully added ${processedCount} keyword(s)`)
          }
          
          // Show detailed error messages for failed keywords
          if (failedKeywords.length > 0) {
            // Show summary notification first
            toast.error(`⚠️ ${failedKeywords.length} keyword(s) were rejected due to invalid cities. Please check the details below.`, {
              duration: 6000
            })
            
            // Show individual error messages
            failedKeywords.forEach((failed: any, index: number) => {
              setTimeout(() => {
                if (failed.error && failed.error.includes('not found in our database')) {
                  toast.error(`❌ "${failed.keyword}" (${failed.city}, ${failed.state}): City not found in our database. Please use a valid US city name.`, {
                    duration: 8000
                  })
                } else {
                  toast.error(`❌ "${failed.keyword}": ${failed.error}`, {
                    duration: 8000
                  })
                }
              }, index * 500) // Stagger the notifications
            })

        }
       }
    } catch (error) {
      console.error('Error adding keywords:', error)
    } finally {
      setIsAddingKeywords(false)
    }
  }

  const handleIndividualRefresh = async (keywordId: string) => {
    try {
      // Add keyword to refreshing set
      setRefreshingKeywords(prev => new Set(prev).add(keywordId))
      
      // Get keyword data for display
      const keyword = filteredKeywords?.find(k => k.id === keywordId)
      const keywordName = keyword ? `${keyword.keyword} (${keyword.city}, ${keyword.state})` : 'keyword'
      
      // Call the refresh API endpoint
      const response = await apiClient.post<{
        success: boolean;
        message?: string;
        job_id?: string;
        analysis_scope?: string[];
      }>(`/api/keywords/${keywordId}/refresh`)
      
      if (response.data?.success) {
        toast.success(
          `Refresh analysis started for ${keywordName}`,
          {
            description: 'This includes fresh SERP data collection and complete analysis. The table will update automatically when complete.',
            duration: 5000
          }
        )
      } else {
        throw new Error(response.data?.message || 'Failed to start refresh analysis')
      }
    } catch (error: any) {
      console.error('Failed to refresh keyword analysis:', error)
      
      const errorMessage = error.response?.data?.message || error.message || 'Failed to start refresh analysis'
      
      toast.error(
        'Refresh Analysis Failed',
        {
          description: errorMessage,
          duration: 5000
        }
      )
    } finally {
      // Remove keyword from refreshing set after a delay
      setTimeout(() => {
        setRefreshingKeywords(prev => {
          const newSet = new Set(prev)
          newSet.delete(keywordId)
          return newSet
        })
      }, 3000) // Keep spinning for 3 seconds to show feedback
    }
  }

  const getDifficultyBadge = (difficulty: number | null | undefined) => {
    if (difficulty === null || difficulty === undefined) {
      return <span className="text-muted-foreground">-</span>
    }
    
    if (difficulty < 20) {
      return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">Easy</Badge>
    } else if (difficulty < 40) {
      return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300">Medium</Badge>
    } else if (difficulty < 60) {
      return <Badge className="bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300">Medium-Hard</Badge>
    } else {
      return <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300">Very Hard</Badge>
    }
  }

  const getOpportunityBadge = (opportunity: number | null | undefined) => {
    if (opportunity === null || opportunity === undefined) {
      return <span className="text-muted-foreground">-</span>
    }
    
    const percentage = opportunity
    const displayValue = `${percentage}%`
    
    if (percentage >= 80) {
      return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">{displayValue}</Badge>
    } else if (percentage >= 60) {
      return <Badge className="bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300">{displayValue}</Badge>
    } else if (percentage >= 40) {
      return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300">{displayValue}</Badge>
    } else {
      return <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300">{displayValue}</Badge>
    }
  }

  // Show loading state
  if (loading) {
    return (
      <div className="flex-1 space-y-6 p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Loading campaign details...</p>
          </div>
        </div>
      </div>
    )
  }

  // Show error state
  if (error) {
    return (
      <div className="flex-1 space-y-6 p-6">
        <Alert variant="destructive">
          <AlertDescription>
            {error}
          </AlertDescription>
        </Alert>
        <div className="flex justify-center">
          <Button onClick={refetch} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  // Show not found state
  if (!campaign) {
    return (
      <div className="flex-1 space-y-6 p-6">
        <Alert>
          <AlertDescription>
            Campaign not found.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header & Controls */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{campaign.name} Overview</h1>
            <Badge variant="default" className="text-white text-xs font-medium">
              {campaign.niche}
            </Badge>
          </div>
          <p className="text-muted-foreground">Campaign performance and keyword analysis</p>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Keywords</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalNonWatchlistKeywords.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Total active keywords</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg. Monthly Volume</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analyticsLoading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                Math.round(analytics?.average_metrics?.search_volume || 0).toLocaleString()
              )}
            </div>
            <p className="text-xs text-muted-foreground">Average monthly searches</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg. CPC</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analyticsLoading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                `$${typeof analytics?.average_metrics?.cpc === 'number' ? analytics.average_metrics.cpc.toFixed(2) : '0.00'}`
              )}
            </div>
            <p className="text-xs text-muted-foreground">Average cost per click</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg. Difficulty</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analyticsLoading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                `${typeof analytics?.average_metrics?.difficulty_score === 'number' ? analytics.average_metrics.difficulty_score.toFixed(0) : '0'}%`
              )}
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">Average keyword difficulty</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters Section */}
      <Card className="p-0">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-xl font-bold">
              <Filter className="h-4 w-4" />
              Filters
            </CardTitle>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => {
                setVolumeRange([0, 10000])
                setCpcRange([0, 100])
                setDifficultyRange([0, 100])
                setOpportunityRange([0, 100])
                setPopulationRange([0, 5000000])

                setSearchQuery("")
              }}
            >
              Clear Filters
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-y-2 gap-x-8 md:grid-cols-2 lg:grid-cols-3">
            {/* Volume Range */}
            <div className="space-y-2">
              <Label className="mb-2">Volume</Label>
              <Slider
                value={volumeRange}
                onValueChange={setVolumeRange}
                max={10000}
                step={50}
                className="w-full [&_[data-slot=slider-track]]:bg-border"
              />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>{volumeRange[0].toLocaleString()}</span>
                <span>{volumeRange[1].toLocaleString()}</span>
              </div>
            </div>

            {/* CPC Range */}
            <div className="space-y-2">
              <Label className="mb-2">CPC ($)</Label>
              <Slider
                value={cpcRange}
                onValueChange={setCpcRange}
                max={100}
                step={0.1}
                className="w-full [&_[data-slot=slider-track]]:bg-border"
              />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>${cpcRange[0]}</span>
                <span>${cpcRange[1]}</span>
              </div>
            </div>

            {/* Difficulty Range */}
            <div className="space-y-2">
              <Label className="mb-2">Difficulty</Label>
              <Slider
                value={difficultyRange}
                onValueChange={setDifficultyRange}
                max={100}
                step={1}
                className="w-full [&_[data-slot=slider-track]]:bg-border"
              />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>{difficultyRange[0]}</span>
                <span>{difficultyRange[1]}</span>
              </div>
            </div>
            {/* Difficulty Range */}
            <div className="space-y-2">
              <Label className="mb-2">Opportunity (%)</Label>
              <Slider
                value={opportunityRange}
                onValueChange={setOpportunityRange}
                max={100}
                step={1}
                className="w-full [&_[data-slot=slider-track]]:bg-border"
              />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>{opportunityRange[0]}%</span>
                <span>{opportunityRange[1]}%</span>
              </div>
            </div>
             {/* Population Range */}
             <div className="space-y-2">
                <Label className="mb-2">Population</Label>
                <Slider
                  value={populationRange}
                  onValueChange={setPopulationRange}
                  max={5000000}
                  step={5000}
                  className="w-full [&_[data-slot=slider-track]]:bg-border"
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>{populationRange[0].toLocaleString()}</span>
                  <span>{populationRange[1].toLocaleString()}</span>
                </div>
              </div>
          </div>
          

        </CardContent>
      </Card>


      {/* Keywords Section */}
       <div className="flex items-center justify-between mb-4">
          <CardTitle className="text-xl font-bold">Keywords</CardTitle>
        </div>

        {/* Search and Actions */}
        <div className="mb-4 flex items-center justify-between gap-4">
            <div className="relative w-80 max-w-full">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search keywords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
            <div className="flex items-center gap-2">
              <Dialog open={isNewKeywordDialogOpen} onOpenChange={setIsNewKeywordDialogOpen}>
                <DialogTrigger asChild>
                  <Button 
                    variant="outline" 
                    className="flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    New Keywords
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[550px]">
                  <DialogHeader>
                    <DialogTitle>Add New Keywords</DialogTitle>
                    <DialogDescription>
                      Enter keywords to add to this campaign. Put each keyword on a new line.
                      Format: "keyword, city, state" (e.g., "pest control, Houston, Texas")
                    </DialogDescription>
                  </DialogHeader>
                  
                  <Alert className="border-amber-200 bg-amber-50 text-amber-800">
                    <HelpCircle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>City Validation:</strong> Only valid US cities are accepted. Keywords with invalid cities will be rejected and you'll receive detailed feedback.
                    </AlertDescription>
                  </Alert>
                  
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="keywords">Keywords</Label>
                      <Textarea
                        id="keywords"
                        placeholder="pest control houston tx, houston, tx"
                        value={newKeywordsText}
                        onChange={(e) => setNewKeywordsText(e.target.value)}
                        className="min-h-[150px]"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button 
                      variant="outline" 
                      onClick={() => setIsNewKeywordDialogOpen(false)}
                      disabled={isAddingKeywords}
                    >
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleAddNewKeywords}
                      disabled={isAddingKeywords || !newKeywordsText.trim()}
                      className="flex items-center gap-1"
                    >
                      {isAddingKeywords ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                      Add Keywords
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Button 
                variant="default" 
                disabled={selectedKeywords.length === 0}
                onClick={() => handleBulkAnalysis()}
                className="flex items-center gap-2 text-white"
              >
                <RefreshCw className="h-4 w-4" />
                Analyse ({selectedKeywords.length})
              </Button>

              <Button 
                variant="destructive" 
                disabled={selectedKeywords.length === 0 || isDeletingKeywords}
                onClick={handleDeleteKeywords}
                className="flex items-center gap-2"
              >
                {isDeletingKeywords ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Delete ({selectedKeywords.length})
              </Button>
            </div>
        </div>

      {/* Keywords Table */}
      <div className="rounded-md border relative">
        {isRefreshingTable && (
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-10 flex items-center justify-center">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Refreshing table data...
            </div>
          </div>
        )}
        <Table>
          <TableHeader>
            <TableRow className="bg-muted">
              <TableHead className="w-12">
                <Checkbox 
                  checked={filteredKeywords && selectedKeywords.length === filteredKeywords.length && filteredKeywords.length > 0}
                  onCheckedChange={handleSelectAll}
                />
              </TableHead>
              <TableHead>Keyword</TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort('volume')}>
                <div className="flex items-center gap-1">
                  Volume
                  {getSortIcon('volume')}
                </div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort('cpc')}>
                <div className="flex items-center gap-1">
                  CPC ($)
                  {getSortIcon('cpc')}
                </div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort('population')}>
                <div className="flex items-center gap-1">
                  Population
                  {getSortIcon('population')}
                </div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort('difficulty')}>
                <div className="flex items-center gap-1">
                  Difficulty
                  {getSortIcon('difficulty')}
                </div>
              </TableHead>
              <TableHead className="text-center cursor-pointer hover:bg-muted/50" onClick={() => handleSort('opportunity')}>
                <div className="flex items-center justify-center gap-1">
                  Opportunity
                  {getSortIcon('opportunity')}
                </div>
              </TableHead>
              <TableHead className="text-center cursor-pointer hover:bg-muted/50" onClick={() => handleSort('in_title')}>
                <div className="flex items-center justify-center gap-1">
                  <Tooltip>
                    <TooltipTrigger>IT</TooltipTrigger>
                    <TooltipContent className="text-white">In Title</TooltipContent>
                  </Tooltip>
                  {getSortIcon('in_title')}
                </div>
              </TableHead>
              <TableHead className="text-center cursor-pointer hover:bg-muted/50" onClick={() => handleSort('in_url')}>
                <div className="flex items-center justify-center gap-1">
                  <Tooltip>
                    <TooltipTrigger>IU</TooltipTrigger>
                    <TooltipContent className="text-white">In URL</TooltipContent>
                  </Tooltip>
                  {getSortIcon('in_url')}
                </div>
              </TableHead>
              <TableHead className="text-center cursor-pointer hover:bg-muted/50" onClick={() => handleSort('broad_match')}>
                <div className="flex items-center justify-center gap-1">
                  <Tooltip>
                    <TooltipTrigger>BM</TooltipTrigger>
                    <TooltipContent className="text-white">Broad Match</TooltipContent>
                  </Tooltip>
                  {getSortIcon('broad_match')}
                </div>
              </TableHead>
              <TableHead className="text-center cursor-pointer hover:bg-muted/50" onClick={() => handleSort('phrase_match')}>
                <div className="flex items-center justify-center gap-1">
                  <Tooltip>
                    <TooltipTrigger>PH</TooltipTrigger>
                    <TooltipContent className="text-white">Phrase Match</TooltipContent>
                  </Tooltip>
                  {getSortIcon('phrase_match')}
                </div>
              </TableHead>

              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedKeywords && paginatedKeywords.length > 0 ? (
              paginatedKeywords.map((keyword) => (
                <TableRow key={keyword.id}>
                  <TableCell>
                    <Checkbox 
                      checked={selectedKeywords.includes(keyword.id)}
                      onCheckedChange={() => handleKeywordSelect(keyword.id)}
                    />
                  </TableCell>
                  <TableCell className="font-medium">{keyword.keyword}</TableCell>
                  <TableCell>{formatNumber(keyword.search_volume)}</TableCell>
                        <TableCell>{formatCurrency(keyword.cpc)}</TableCell>
                  <TableCell>{formatNumber(keyword.population)}</TableCell>
                  <TableCell>{getDifficultyBadge(keyword.difficulty_score)}</TableCell>
                  <TableCell className="text-center">{getOpportunityBadge(keyword.opportunity_rating)}</TableCell>
                  <TableCell className="font-medium text-center">{formatValue(keyword.in_title)}</TableCell>
                  <TableCell className="font-medium text-center">{formatValue(keyword.in_url)}</TableCell>
                  <TableCell className="font-medium text-center">{formatValue(keyword.broad_match)}</TableCell>
                  <TableCell className="font-medium text-center">{formatValue(keyword.phrase_match)}</TableCell>

                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-0">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => handleKeywordDetails(keyword.keyword, keyword.id)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(keyword.keyword)}`, '_blank')}
                      >
                        <Globe className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => handleWatchlistToggle(keyword.id)}
                      >
                        <Star 
                          className={`h-4 w-4 ${
                            watchlistedKeywords.includes(keyword.id) 
                              ? 'fill-yellow-400 text-yellow-400' 
                              : 'text-gray-800'
                          }`} 
                        />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => handleIndividualRefresh(keyword.id)}
                        disabled={refreshingKeywords.has(keyword.id)}
                        title="Refresh keyword analysis with fresh SERP data"
                      >
                        <RefreshCw className={`h-4 w-4 ${refreshingKeywords.has(keyword.id) ? 'animate-spin' : ''}`} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={11} className="text-center py-8">
                  <div className="text-muted-foreground">
                    {analyticsLoading ? (
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading keywords...
                      </div>
                    ) : searchQuery.trim() ? (
                      `No keywords found matching "${searchQuery}".`
                    ) : (
                      'No keywords found for this campaign.'
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalItems > 0 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-muted-foreground">
            Showing {startIndex + 1} - {Math.min(endIndex, totalItems)} of {totalItems} keywords
          </p>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(currentPage - 1)}
            >
              Previous
            </Button>
            
            {/* Page numbers */}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <Button
                key={page}
                variant={currentPage === page ? "default" : "outline"}
                size="sm"
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </Button>
            ))}
            
            <Button 
              variant="outline" 
              size="sm" 
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(currentPage + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Keyword Details Drawer */}
      <Sheet open={isSERPDrawerOpen} onOpenChange={setIsSERPDrawerOpen}>
        <SheetContent className="w-[1024px] sm:max-w-[1024px] overflow-y-auto p-6 [&>button_svg]:w-5 [&>button_svg]:h-5">
          {/* Add required SheetTitle for accessibility */}
          <SheetHeader className="sr-only">
            <SheetTitle>Keyword Details</SheetTitle>
          </SheetHeader>
          {selectedKeywordForSERP && selectedKeywordIdForSERP && (
            <KeywordDetailsContent 
              keyword={selectedKeywordForSERP} 
              keywordId={selectedKeywordIdForSERP} 
              isWatchlisted={watchlistedKeywords.includes(selectedKeywordIdForSERP)} 
              onWatchlistToggle={handleWatchlistToggle}
              allKeywords={filteredKeywords}
              campaignKeywords={keywords || []}
              onReload={() => {
                // Optional: Add any parent-level reload logic here
                console.log('Drawer content reloaded')
              }}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

export default withAuth(CampaignDetailsPage);