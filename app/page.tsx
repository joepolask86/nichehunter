"use client"

import { IconCirclePlusFilled, IconChartBar, IconTrendingDown, IconTrendingUp, IconBell } from "@tabler/icons-react";
import Link from "next/link";
import { Badge, CampaignStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { NotificationDrawer } from "@/components/notification-drawer";
import { useState, useEffect } from "react";
import { Eye, Loader2 } from "lucide-react";
import { withAuth } from "@/contexts/auth-context";
import { useDashboard, formatNumber, calculatePercentageChange } from "@/hooks/use-dashboard";
import { useNotificationStats } from "@/hooks/use-notifications";
import { apiClient } from "@/lib/api";

function Dashboard() {
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const { data, loading, error, refetch } = useDashboard();
  const { stats: notificationStats, loading: notificationStatsLoading } = useNotificationStats();
  
  // State for golden keywords
  const [goldenKeywords, setGoldenKeywords] = useState<Array<{ name: string; score: number }>>([]);
  const [goldenKeywordsLoading, setGoldenKeywordsLoading] = useState(true);

  // Fetch golden keywords from API
  useEffect(() => {
    const fetchGoldenKeywords = async () => {
      try {
        setGoldenKeywordsLoading(true);
        const response = await apiClient.getGoldenKeywords(7);
        if (response.success && response.data?.golden_keywords) {
          setGoldenKeywords(response.data.golden_keywords);
        }
      } catch (error) {
        console.error('Failed to fetch golden keywords:', error);
      } finally {
        setGoldenKeywordsLoading(false);
      }
    };

    fetchGoldenKeywords();
  }, []);

  return (
    <main className="flex flex-col p-6">
      {/* Page Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Button asChild className="flex items-center text-white gap-2">
          <Link href="/new-campaign">
            <IconCirclePlusFilled className="w-4 h-4" />
            <span>New Campaign</span>
          </Link>
        </Button>
      </div>

      {/* Summary Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        {loading ? (
          // Loading state for metrics
          <>
            {/* Campaigns */}
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>No. Of Campaigns</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </CardTitle>
              </CardHeader>
              <CardFooter className="pt-0">
                <p className="text-sm text-muted-foreground">Total campaigns created</p>
              </CardFooter>
            </Card>

            {/* Total Keywords Analyzed */}
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Keywords Analyzed</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </CardTitle>
              </CardHeader>
              <CardFooter className="pt-0">
                <p className="text-sm text-muted-foreground">Keywords with opportunity scores</p>
              </CardFooter>
            </Card>

            {/* Avg. Difficulty Score */}
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Avg. Difficulty Score</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </CardTitle>
              </CardHeader>
              <CardFooter className="pt-0">
                <p className="text-sm text-muted-foreground">Out of 100, lower is better</p>
              </CardFooter>
            </Card>

            {/* Avg. Monthly Search Volume */}
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Avg. Monthly Volume</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </CardTitle>
              </CardHeader>
              <CardFooter className="pt-0">
                <p className="text-sm text-muted-foreground">Average across all keywords</p>
              </CardFooter>
            </Card>
          </>
        ) : error ? (
          // Error state
          <Card className="col-span-full">
            <CardContent className="flex flex-col items-center justify-center py-8">
              <p className="text-destructive mb-4">Failed to load dashboard metrics</p>
              <Button onClick={refetch} variant="outline">
                <Loader2 className="w-4 h-4 mr-2" />
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : (
          // Actual data
          <>
            {/* Campaigns */}
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>No. Of Campaigns</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  {data?.metrics.total_campaigns || 0}
                </CardTitle>
              </CardHeader>
              <CardFooter className="pt-0">
                <p className="text-sm text-muted-foreground">Total campaigns created</p>
              </CardFooter>
            </Card>

            {/* Total Keywords Analyzed */}
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Keywords Analyzed</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  {formatNumber(data?.metrics.keywords_analyzed || 0)}
                </CardTitle>
              </CardHeader>
              <CardFooter className="pt-0">
                <p className="text-sm text-muted-foreground">Keywords with opportunity scores</p>
              </CardFooter>
            </Card>

            {/* Avg. Difficulty Score */}
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Avg. Difficulty Score</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  {data?.metrics.avg_difficulty_score || 0}
                </CardTitle>
              </CardHeader>
              <CardFooter className="pt-0">
                <p className="text-sm text-muted-foreground">Out of 100, lower is better</p>
              </CardFooter>
            </Card>

            {/* Avg. Monthly Search Volume */}
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Avg. Monthly Volume</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  {formatNumber(data?.metrics.avg_search_volume || 0)}
                </CardTitle>
              </CardHeader>
              <CardFooter className="pt-0">
                <p className="text-sm text-muted-foreground">Average across all keywords</p>
              </CardFooter>
            </Card>
          </>
        )}
      </div>

      {/* Recent Campaigns Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
         <div className="col-span-12 lg:col-span-8">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">Recent Keyword Research Campaigns</h2>
                <Link href="/campaigns">
                  <Button variant="outline" size="sm">View All</Button>
                </Link>
              </div>
              <div className="border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted">
                      <TableHead>Campaign Name</TableHead>
                      <TableHead>Niche</TableHead>
                      <TableHead>Keywords</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      // Loading state for table
                      Array.from({ length: 5 }).map((_, index) => (
                        <TableRow key={index}>
                          <TableCell><div className="h-4 bg-muted animate-pulse rounded w-48"></div></TableCell>
                          <TableCell><div className="h-6 bg-muted animate-pulse rounded w-16"></div></TableCell>
                          <TableCell><div className="h-4 bg-muted animate-pulse rounded w-8"></div></TableCell>
                          <TableCell><div className="h-6 bg-muted animate-pulse rounded w-20"></div></TableCell>
                          <TableCell><div className="h-4 bg-muted animate-pulse rounded w-24"></div></TableCell>
                          <TableCell className="text-right"><div className="h-8 bg-muted animate-pulse rounded w-8 ml-auto"></div></TableCell>
                        </TableRow>
                      ))
                    ) : error ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          <p className="text-muted-foreground">Failed to load recent campaigns</p>
                        </TableCell>
                      </TableRow>
                    ) : data?.recentActivity?.recent_campaigns?.length ? (
                      data.recentActivity.recent_campaigns.map((campaign) => (
                        <TableRow key={campaign.id}>
                          <TableCell className="font-medium">{campaign.name}</TableCell>
                          <TableCell>
                            <Badge variant="default" className="text-white text-xs font-medium">
                              Campaign
                            </Badge>
                          </TableCell>
                          <TableCell>{campaign.keyword_count}</TableCell>
                          <TableCell>
                            <CampaignStatusBadge status={campaign.status} />
                          </TableCell>
                          <TableCell>
                            {new Date(campaign.created_at).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </TableCell>
                          <TableCell className="text-right">
                            <Link href={`/campaigns/${campaign.id}`}>
                              <Button variant="ghost" size="sm">
                                <Eye className="h-4 w-4" />
                              </Button>
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          <p className="text-muted-foreground">No recent campaigns found</p>
                          <Link href="/new-campaign">
                            <Button variant="outline" size="sm" className="mt-2">
                              Create Your First Campaign
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
         </div>

         {/* Right Column - Best Golden Keywords */}
         <Card className="col-span-12 lg:col-span-4">
          <CardHeader className="py-4 px-4 pb-0">
            <CardTitle className="text-lg">Top Golden Keywords</CardTitle>
            <CardDescription className="text-xs">Easiest to rank keywords in the SERPs <span className="text-orange-600">(Lower is better)</span></CardDescription>
          </CardHeader>
          <Separator className="my-4" />
          <CardContent>
            <div className="space-y-4 pt-2">
              {goldenKeywordsLoading ? (
                // Loading state for golden keywords
                Array.from({ length: 7 }).map((_, index) => (
                  <div key={index} className="flex items-center">
                    <div className="flex-1">
                      <div className="h-4 bg-muted animate-pulse rounded w-48"></div>
                    </div>
                    <div className="flex items-center">
                      <div className="h-6 bg-muted animate-pulse rounded w-12"></div>
                    </div>
                  </div>
                ))
              ) : goldenKeywords.length > 0 ? (
                goldenKeywords.map((keyword, index) => (
                  <div key={`${keyword.name}-${keyword.score}-${index}`} className="flex items-center">
                    <div className="flex-1">
                      <p className="font-medium text-sm">{keyword.name}</p>
                    </div>
                    <div className="flex items-center">
                      <Badge className="gap-1">
                        <IconChartBar className="w-3 h-3" />
                        {keyword.score}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground">No golden keywords found</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Notification Drawer */}
      <NotificationDrawer 
        open={notificationDrawerOpen} 
        onOpenChange={setNotificationDrawerOpen} 
      />
    </main>
  );
}

export default withAuth(Dashboard);
