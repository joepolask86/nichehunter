"use client"

import { IconCirclePlusFilled, IconChartBar, IconTrendingDown, IconTrendingUp } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge, CampaignStatusBadge } from "@/components/ui/badge";
import { withAuth } from "@/contexts/auth-context";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Search, MoreHorizontal, Eye, Edit, Trash2, FolderOpen, PlayCircle, BarChart3, CheckCircle, Clock, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import { apiClient } from "@/lib/api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

// Types
interface Campaign {
  id: string;
  name: string;
  niche: string;
  keyword_count?: number;
  status: 'completed' | 'in-progress' | 'failed' | 'paused' | 'pending';
  created_at: string;
  updated_at: string;
}

interface CampaignStats {
  total_campaigns: number;
  status_breakdown: Record<string, number>;
  total_keywords: number;
}

interface PaginationInfo {
  page: number;
  per_page: number;
  total: number;
  pages: number;
}

function Campaigns() {
  // State management
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [stats, setStats] = useState<CampaignStats | null>(null);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    per_page: 10,
    total: 0,
    pages: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  
  // Edit dialog state
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [campaignName, setCampaignName] = useState("");
  const [selectedNiche, setSelectedNiche] = useState("");
  const [updating, setUpdating] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState(false);

  // Delete dialog state
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deletingCampaign, setDeletingCampaign] = useState<Campaign | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch campaigns data
  const fetchCampaigns = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params: any = {
        page: pagination.page,
        per_page: pagination.per_page,
      };
      
      if (debouncedSearchTerm.trim()) {
        params.search = debouncedSearchTerm.trim();
      }
      
      if (statusFilter) {
        params.status = statusFilter;
      }
      
      const response = await apiClient.getCampaigns(params);
      
      if (response.error) {
        setError(response.error);
        return;
      }
      
      if (response.data) {
        setCampaigns(response.data.campaigns || []);
        setPagination({
          page: response.data.page || 1,
          per_page: response.data.per_page || 10,
          total: response.data.total || 0,
          pages: response.data.pages || 0
        });
      }
    } catch (err) {
      setError('Failed to fetch campaigns');
      console.error('Error fetching campaigns:', err);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.per_page, debouncedSearchTerm, statusFilter]);
  
  // Fetch campaign statistics
  const fetchStats = async () => {
    try {
      const response = await apiClient.getCampaignStats();
      if (response.data && response.data.stats) {
        setStats(response.data.stats);
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };
  
  // Load data on component mount and when dependencies change
  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);
  
  useEffect(() => {
    fetchStats();
  }, []);



  // Handle search with debouncing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      // Reset to page 1 when search term changes
      setPagination(prev => ({ ...prev, page: 1 }));
    }, 1000); // Increased delay to 1 second to wait for user to finish typing
    
    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  // Handle status filter changes immediately
  useEffect(() => {
    setPagination(prev => ({ ...prev, page: 1 }));
  }, [statusFilter]);

  const niches = [
    "Pest Control",
    "Plumbing",
    "Roofing",
    "Electricians",
    "Locksmith",
    "HVAC",
    "Dentists",
    "Tree Service",
    "Carpet Cleaning",
    "Landscaping",
    "Painting",
    "Appliance Repair",
    "Bathroom Remodeling",
    "Gutters",
    "Lawn Care",
    "Mold Remediation",
    "Movers",
    "Solar Installation",
    "Water Damage Restoration",
    "Wildlife Control",
    "House Cleaning",
    "Concrete Contractors",
    "Waterproofers",
    "Heating Contractors",
    "Pool Services",
    "Fencing Contractors",
    "Junk Removal & Cleanout",
    "Garage Doors",
    "Air Duct Cleaning"
  ];

  const handleEditClick = (campaign: Campaign) => {
    setEditingCampaign(campaign);
    setCampaignName(campaign.name);
    setSelectedNiche(campaign.niche);
    setIsEditDialogOpen(true);
  };

  const handleUpdateCampaign = async () => {
    if (!editingCampaign || !campaignName.trim() || !selectedNiche || updating) {
      return;
    }
    
    try {
      setUpdating(true);
      setError(null);
      
      const response = await apiClient.updateCampaign(editingCampaign.id, {
        name: campaignName.trim(),
        niche: selectedNiche
      });
      
      if (response.error) {
        setError(response.error);
        return;
      }
      
      // Show success message
      setUpdateSuccess(true);
      
      // Refresh campaigns list
      await fetchCampaigns();
      
      // Wait 5 seconds then close the dialog
      setTimeout(() => {
        setIsEditDialogOpen(false);
        setEditingCampaign(null);
        setCampaignName("");
        setSelectedNiche("");
        setUpdateSuccess(false);
      }, 3000);
      
    } catch (err) {
      setError('Failed to update campaign');
      console.error('Error updating campaign:', err);
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteClick = (campaign: Campaign) => {
    setDeletingCampaign(campaign);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteCampaign = async () => {
    if (!deletingCampaign) return;

    try {
      setDeleting(true);
      setError(null);

      const response = await apiClient.deleteCampaign(deletingCampaign.id);
      
      if (response.error) {
        setError(response.error);
        return;
      }

      // Refresh campaigns list and stats
      await fetchCampaigns();
      await fetchStats();
      
      // Close the dialog
      setIsDeleteDialogOpen(false);
      setDeletingCampaign(null);
    } catch (err) {
      setError('Failed to delete campaign');
      console.error('Error deleting campaign:', err);
    } finally {
      setDeleting(false);
    }
  };
  
  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };
  
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };
  
  // Generate summary metrics from stats
  const summaryMetrics: Array<{
    title: string;
    value: string;
    change: string | null;
    description: string;
    icon: any;
  }> = stats ? [
    {
      title: "Total Campaigns",
      value: (stats.total_campaigns || 0).toString(),
      change: null,
      description: "All time campaigns",
      icon: FolderOpen,
    },
    {
      title: "Active Campaigns",
      value: (stats.status_breakdown?.['in-progress'] || 0).toString(),
      change: null,
      description: "Currently running analysis",
      icon: Clock,
    },
    {
      title: "Avg. Keywords/Campaign",
      value: (stats.total_campaigns && stats.total_campaigns > 0) ? Math.round((stats.total_keywords || 0) / stats.total_campaigns).toString() : "0",
      change: null,
      description: "Per campaign average",
      icon: BarChart3,
    },
    {
      title: "Completed Campaigns",
      value: (stats.status_breakdown?.['completed'] || 0).toString(),
      change: null,
      description: "Successfully finished",
      icon: CheckCircle,
    },
  ] : [];

  return (
    <main className="flex flex-col p-6 space-y-6">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">My Campaigns</h1>
        <Button asChild className="flex items-center gap-2 text-white">
          <Link href="/new-campaign">
            <IconCirclePlusFilled className="w-4 h-4" />
            <span>New Campaign</span>
          </Link>
        </Button>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              Total Campaigns
              <FolderOpen className="h-4 w-4" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading || !stats ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="text-2xl font-bold">{stats.total_campaigns || 0}</div>
            )}
            <div className="flex items-center text-xs text-muted-foreground">
              All time campaigns
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              Active Campaigns
              <Clock className="h-4 w-4" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading || !stats ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="text-2xl font-bold">{stats.status_breakdown?.['in-progress'] || 0}</div>
            )}
            <div className="flex items-center text-xs text-muted-foreground">
              Currently running analysis
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              Avg. Keywords/Campaign
              <BarChart3 className="h-4 w-4" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading || !stats ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="text-2xl font-bold">
                {(stats.total_campaigns && stats.total_campaigns > 0) ? Math.round((stats.total_keywords || 0) / stats.total_campaigns) : 0}
              </div>
            )}
            <div className="flex items-center text-xs text-muted-foreground">
              Per campaign average
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              Completed Campaigns
              <CheckCircle className="h-4 w-4" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading || !stats ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="text-2xl font-bold">{stats.status_breakdown?.['completed'] || 0}</div>
            )}
            <div className="flex items-center text-xs text-muted-foreground">
              Successfully finished
            </div>
          </CardContent>
        </Card>
      </div>


      {/* Campaign History Table */}
      <CardHeader className="p-0">
        <CardTitle className="text-xl font-bold">Campaign History</CardTitle>
      </CardHeader>
      <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search campaigns..."
            className="pl-8"
            value={searchTerm}
            onChange={handleSearchChange}
          />
        </div>
      
        <div className="border rounded-lg overflow-hidden">
          <Table>
          <TableHeader>
            <TableRow className="bg-muted">
              <TableHead>Campaign Name</TableHead>
              <TableHead>Niche</TableHead>
              <TableHead>Keyword Count</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Last Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  <div className="flex items-center justify-center space-x-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Loading campaigns...</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : campaigns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  {searchTerm ? 'No campaigns found matching your search.' : 'No campaigns found. Create your first campaign to get started.'}
                </TableCell>
              </TableRow>
            ) : (
              campaigns.map((campaign) => (
                <TableRow key={campaign.id}>
                  <TableCell className="font-medium">
                    <Link href={`/campaigns/${campaign.id}`} className="hover:underline">
                      {campaign.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge variant="default" className="text-white text-xs font-medium">
                      {campaign.niche}
                    </Badge>
                  </TableCell>
                  <TableCell>{campaign.keyword_count || 0}</TableCell>
                  <TableCell>
                    <CampaignStatusBadge status={campaign.status} />
                  </TableCell>
                  <TableCell>{new Date(campaign.created_at).toLocaleDateString()}</TableCell>
                  <TableCell>{new Date(campaign.updated_at).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-0">
                      <Link href={`/campaigns/${campaign.id}`}>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleEditClick(campaign)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleDeleteClick(campaign)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {!loading && campaigns.length > 0 && (
          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground min-w-[200px]">
              Showing {((pagination.page - 1) * pagination.per_page) + 1} to {Math.min(pagination.page * pagination.per_page, pagination.total)} of {pagination.total} campaigns
            </div>
            <div className="ml-auto">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => handlePageChange(pagination.page - 1)}
                      className={pagination.page <= 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                  {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                    const pageNum = i + 1;
                    return (
                      <PaginationItem key={pageNum}>
                        <PaginationLink 
                          onClick={() => handlePageChange(pageNum)}
                          isActive={pagination.page === pageNum}
                          className="cursor-pointer"
                        >
                          {pageNum}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  })}
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => handlePageChange(pagination.page + 1)}
                      className={pagination.page >= pagination.pages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          </div>
        )}

        {/* Edit Campaign Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
          if (!updateSuccess) {
            setIsEditDialogOpen(open);
            if (!open) {
              setEditingCampaign(null);
              setCampaignName("");
              setSelectedNiche("");
              setUpdateSuccess(false);
            }
          }
        }}>
          <DialogContent className="p-0 overflow-hidden">
            <DialogHeader className="py-4 px-6 pb-0">
              <DialogTitle>Update Campaign</DialogTitle>
              <DialogDescription>
                Update the campaign name and niche category.
              </DialogDescription>
            </DialogHeader>
            <Separator className="my-0" />
            {/* Success Message */}
              {updateSuccess && (
               <div className="mx-6 my-2">
                  <Alert className="border-green-200 bg-green-50">
                    <CheckCircle className="h-4 w-4 stroke-green-600" />
                    <AlertDescription className="text-green-800">
                      Campaign updated successfully! Wait for a few seconds...
                    </AlertDescription>
                  </Alert>
                </div>
              )}
            <div className="grid gap-4 py-4 px-6 pt-0">
              <div className="grid gap-2">
                <Label htmlFor="campaign-name">Campaign Name</Label>
                <Input
                  id="campaign-name"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  placeholder="Enter campaign name"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="niche-select">Niche</Label>
                <Select value={selectedNiche} onValueChange={setSelectedNiche}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a Niche" />
                  </SelectTrigger>
                  <SelectContent>
                    {niches.map((niche) => (
                      <SelectItem key={niche} value={niche}>
                        {niche}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
            </div>
            <DialogFooter className="py-4 px-6 bg-muted">
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsEditDialogOpen(false);
                  setEditingCampaign(null);
                  setCampaignName("");
                  setSelectedNiche("");
                  setUpdateSuccess(false);
                }}
                disabled={updating || updateSuccess}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleUpdateCampaign} 
                className="text-white"
                disabled={updating || updateSuccess || !campaignName.trim() || !selectedNiche}
              >
                {updating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  'Update'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Campaign</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{deletingCampaign?.name}"? This action will permanently delete:
                <br />• The campaign
                <br />• All keywords belonging to this campaign
                <br />• All SERP results for those keywords
                <br /><br />
                This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteCampaign}
                disabled={deleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete Campaign'
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
    </main>
  );
}

export default withAuth(Campaigns);