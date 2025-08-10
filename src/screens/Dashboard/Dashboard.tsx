import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import StatusOverview from '../../template components/components/dashboard/StatusOverview';
import MetricCard from '../../template components/components/dashboard/MetricCard';
import Table from '../../template components/components/elements/Table';
import PrimaryButton from '../../template components/components/elements/PrimaryButton';
import StatusBadge from '../../template components/components/elements/StatusBadge';
import { Plus, Loader2 } from 'lucide-react';
import { getDealsWithPagination } from '../../services/dashboardService';

// Interfaces
interface DealStatusCount {
  status: string;
  count: number;
}

interface DashboardMetric {
  value: string | number;
  label: string;
}

interface DealTableRow {
  id: string;
  dealId: string;
  priority: string;
  customerName: string;
  commitmentAmount: string;
  stage: string;
  status: string;
}

interface FilterButton {
  id: string;
  label: string;
  active: boolean;
  status?: string;
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [dealStatusCounts, setDealStatusCounts] = useState<DealStatusCount[]>([]);
  const [dashboardMetrics, setDashboardMetrics] = useState<DashboardMetric[]>([]);
  const [allDeals, setAllDeals] = useState<DealTableRow[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [filterButtons, setFilterButtons] = useState<FilterButton[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [totalDealsCount, setTotalDealsCount] = useState(0);
  const [hasMoreDeals, setHasMoreDeals] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Memoized filtered deals to prevent unnecessary re-renders
  const filteredDeals = useMemo(() => {
    if (activeFilter === 'all') {
      return allDeals;
    } else if (activeFilter === 'my') {
      // For now, return empty array if still loading, implement proper filtering later
      return hasMoreDeals ? [] : allDeals.filter(deal => Math.random() > 0.5);
    } else if (activeFilter.startsWith('status-')) {
      const statusFilter = filterButtons.find(btn => btn.id === activeFilter);
      if (statusFilter?.status) {
        return hasMoreDeals ? [] : allDeals.filter(deal => deal.status === statusFilter.status);
      }
    }
    return allDeals;
  }, [activeFilter, allDeals, hasMoreDeals, filterButtons]);

  const handleFilterChange = (filterId: string) => {
    setActiveFilter(filterId);
    // Update filter buttons active state
    setFilterButtons(prev => prev.map(btn => ({
      ...btn,
      active: btn.id === filterId
    })));
  };

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      // Load Section 1: Deal Status Counts
      const statusResponse = await fetch('https://dealdesk-web-app-fqfnfrezdefbb0g5.centralindia-01.azurewebsites.net/api/dashboard/deal/status-counts');
      if (statusResponse.ok) {
        const statusData = await statusResponse.json();
        setDealStatusCounts(statusData);
        
        // Generate dynamic filter buttons based on status counts
        const dynamicFilters: FilterButton[] = [
          { id: 'all', label: 'All Deals', active: activeFilter === 'all' },
          { id: 'my', label: 'My Deals', active: activeFilter === 'my' },
          ...statusData.map((statusCount: DealStatusCount) => ({
            id: `status-${statusCount.status.toLowerCase().replace(/\s+/g, '-')}`,
            label: statusCount.status,
            active: activeFilter === `status-${statusCount.status.toLowerCase().replace(/\s+/g, '-')}`,
            status: statusCount.status
          }))
        ];
        setFilterButtons(dynamicFilters);
      } else {
        setDealStatusCounts([
          { status: 'Draft', count: 15 },
          { status: 'In-Progress', count: 8 },
          { status: 'In Review', count: 12 },
          { status: 'Approved', count: 25 },
          { status: 'Rejected', count: 3 },
        ]);
      }

      // Load Section 2: Dashboard Metrics (placeholder data for now)
      setDashboardMetrics([
        { value: '8', label: 'Awaiting Approval' },
        { value: '12', label: 'Ready for Signature' },
        { value: '15', label: 'Under Review' },
        { value: '25', label: 'Closed This Quarter' },
      ]);

      // Load Section 3: Initial deals (first 10)
      await loadInitialDeals();
      
      // Load remaining deals in the background
      loadRemainingDealsInBackground();
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      setDealStatusCounts([
        { status: 'Draft', count: 15 },
        { status: 'In-Progress', count: 8 },
        { status: 'In Review', count: 12 },
        { status: 'Approved', count: 25 },
        { status: 'Rejected', count: 3 },
      ]);
      await loadInitialDeals();
    } finally {
      setIsLoading(false);
    }
  };

  const loadInitialDeals = async () => {
    try {
      const result = await getDealsWithPagination(1, 10);
      setAllDeals(result.deals);
      setTotalDealsCount(result.totalCount);
      setHasMoreDeals(result.hasMore);
    } catch (error) {
      console.error('Error loading initial deals:', error);
      const mockDeals = generateMockDealData().slice(0, 10);
      setAllDeals(mockDeals);
      setTotalDealsCount(50); // Mock total count
      setHasMoreDeals(true);
    }
  };

  const loadRemainingDealsInBackground = async () => {
    if (!hasMoreDeals) return;
    
    setIsLoadingMore(true);
    try {
      let currentPage = 2;
      let allLoadedDeals = [...allDeals];
      
      while (true) {
        const result = await getDealsWithPagination(currentPage, 10);
        allLoadedDeals = [...allLoadedDeals, ...result.deals];
        
        if (!result.hasMore) {
          break;
        }
        currentPage++;
        
        // Add a small delay to prevent overwhelming the API
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      setAllDeals(allLoadedDeals);
      setHasMoreDeals(false);
    } catch (error) {
      console.error('Error loading remaining deals in background:', error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const loadMoreDealsImmediately = async () => {
    if (!hasMoreDeals || isLoadingMore) return;
    
    setIsLoadingMore(true);
    try {
      let currentPage = Math.floor(allDeals.length / 10) + 1;
      let allLoadedDeals = [...allDeals];
      
      // Load next 2-3 chunks immediately
      for (let i = 0; i < 3 && currentPage <= Math.ceil(totalDealsCount / 10); i++) {
        const result = await getDealsWithPagination(currentPage, 10);
        allLoadedDeals = [...allLoadedDeals, ...result.deals];
        
        if (!result.hasMore) {
          setHasMoreDeals(false);
          break;
        }
        currentPage++;
      }
      
      setAllDeals(allLoadedDeals);
    } catch (error) {
      console.error('Error loading more deals immediately:', error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleCreateDeal = () => {
    navigate('/deal-creation');
  };

  // Helper function to generate mock data
  const generateMockDealData = (): DealTableRow[] => {
    const mockDeals: DealTableRow[] = [];
    const statuses = ['Draft', 'In-Progress', 'In Review', 'Approved', 'Rejected'];
    const stages = ['Initial', 'Under Review', 'Approved', 'Closed'];
    const priorities = ['High', 'Low'];
    
    for (let i = 1; i <= 50; i++) {
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const stage = stages[Math.floor(Math.random() * stages.length)];
      const priority = priorities[Math.floor(Math.random() * priorities.length)];
      const currencies = ['USD', 'EUR', 'GBP', 'INR'];
      const currency = currencies[Math.floor(Math.random() * currencies.length)];
      const amount = Math.floor(Math.random() * 1000000) + 100000;
      
      mockDeals.push({
        id: `deal-${i}`,
        dealId: `DEAL-${String(i).padStart(4, '0')}`,
        priority,
        customerName: `Customer ${i}`,
        commitmentAmount: `${currency} ${amount.toLocaleString()}`,
        stage,
        status,
      });
    }
    
    return mockDeals;
  };

  // Table columns configuration
  const tableColumns = [
    {
      key: 'dealId' as keyof DealTableRow,
      header: 'Deal ID',
      width: '120px',
      sortable: true,
    },
    {
      key: 'priority' as keyof DealTableRow,
      header: 'Priority',
      width: '100px',
      sortable: true,
      render: (row: DealTableRow) => (
        <StatusBadge 
          status={row.priority === 'High' ? 'Active' : 'Inactive'} 
        />
      ),
    },
    {
      key: 'customerName' as keyof DealTableRow,
      header: 'Customer Name',
      width: '200px',
      sortable: true,
    },
    {
      key: 'commitmentAmount' as keyof DealTableRow,
      header: 'Commitment Amount',
      width: '150px',
      sortable: true,
      align: 'right' as const,
    },
    {
      key: 'stage' as keyof DealTableRow,
      header: 'Stage',
      width: '120px',
      sortable: true,
      render: (row: DealTableRow) => (
        <StatusBadge status={row.stage as any} />
      ),
    },
    {
      key: 'status' as keyof DealTableRow,
      header: 'Status',
      width: '120px',
      sortable: true,
      render: (row: DealTableRow) => (
        <StatusBadge status={row.status as any} />
      ),
    },
  ];

  return (
    <Layout currentPath={[{ label: 'Dashboard', href: '/dashboard' }]}>
      <div className="space-y-6">
        {/* Header with Create Deal Button */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-slate-600 mt-1">Welcome to QuoteSphere - Your Deal Management Hub</p>
          </div>
          <PrimaryButton
            onClick={handleCreateDeal}
            className="flex items-center gap-2"
          >
            <Plus size={16} />
            Create Deal
          </PrimaryButton>
        </div>

        {/* Section 1: Deal Status Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <StatusOverview
            title="Deal Status Overview"
            statusCounts={dealStatusCounts}
          />
        </div>

        {/* Section 2: Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {dashboardMetrics.map((metric, index) => (
            <MetricCard
              key={index}
              value={metric.value}
              label={metric.label}
            />
          ))}
        </div>

        {/* Section 3: Deals Table */}
        <div className="bg-white rounded-xl shadow-lg p-5">
          {/* Table Header with Filters */}
          <div className="mb-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-2">
              <h2 className="text-xl font-semibold text-slate-800 flex-shrink-0">Deals Overview</h2>
              <div className="flex items-center gap-3 text-sm text-slate-600">
                <span>Total Deals: {isLoading ? '...' : totalDealsCount}</span>
                {isLoading && (
                  <div className="flex items-center gap-2 text-brand-600">
                    <Loader2 size={14} className="animate-spin" />
                    <span>Loading initial data...</span>
                  </div>
                )}
                {isLoadingMore && (
                  <div className="flex items-center gap-2 text-brand-600">
                    <Loader2 size={14} className="animate-spin" />
                    <span>Loading more deals...</span>
                  </div>
                )}
                {!isLoading && !isLoadingMore && hasMoreDeals && (
                  <span className="text-slate-500">Loading remaining deals in background...</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {filterButtons.map((button) => (
                <button
                  key={button.id}
                  onClick={() => handleFilterChange(button.id)}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                    button.active
                      ? 'bg-brand-500 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {button.label}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          {hasMoreDeals && activeFilter !== 'all' && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-md">
              <p className="text-sm text-amber-800">
                ⚠️ Some filtering options are limited while deals are loading in the background. 
                Switch to "All Deals" to see all available data, or wait for loading to complete.
              </p>
            </div>
          )}
          
          {hasMoreDeals && (
            <div className="mb-4 p-4 bg-slate-50 border border-slate-200 rounded-md">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-700">Loading Progress</span>
                <span className="text-sm text-slate-600">{allDeals.length} of {totalDealsCount} deals loaded</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2">
                <div 
                  className="bg-brand-500 h-2 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${(allDeals.length / totalDealsCount) * 100}%` }}
                ></div>
              </div>
              {isLoadingMore && (
                <div className="mt-2 flex items-center gap-2 text-sm text-brand-600">
                  <Loader2 size={14} className="animate-spin" />
                  <span>Loading more deals...</span>
                </div>
              )}
            </div>
          )}
          
          {hasMoreDeals && !isLoadingMore && (
            <div className="mb-4 flex justify-center">
              <PrimaryButton
                onClick={loadMoreDealsImmediately}
                className="flex items-center gap-2"
                disabled={isLoadingMore}
              >
                <Plus size={16} />
                Load More Deals ({allDeals.length} of {totalDealsCount})
              </PrimaryButton>
            </div>
          )}
          
          <Table
            columns={tableColumns}
            data={filteredDeals}
            isLoading={isLoading}
            enableSorting={true}
            enableGlobalFilter={true}
            enablePagination={true}
            pageSize={10}
            className=""
          />
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard; 