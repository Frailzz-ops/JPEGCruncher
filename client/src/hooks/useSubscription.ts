import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "./useAuth";
import { type Subscription, type UsageStats } from "@shared/schema";
import { useToast } from "./use-toast";

export function useSubscription() {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  // Fetch subscription data
  const {
    data: subscription,
    isLoading: isLoadingSubscription,
    error: subscriptionError,
  } = useQuery<Subscription>({
    queryKey: ['/api/subscription'],
    enabled: isAuthenticated,
    staleTime: 30 * 1000, // 30 seconds - reduced for faster updates
    gcTime: 2 * 60 * 1000, // 2 minutes
    refetchOnWindowFocus: true, // Refresh when user returns to tab
  });

  // Fetch usage stats
  const {
    data: usageStats,
    isLoading: isLoadingUsage,
    error: usageError,
  } = useQuery<UsageStats>({
    queryKey: ['/api/usage-stats'],
    enabled: isAuthenticated,
    staleTime: 15 * 1000, // 15 seconds - reduced for faster updates
    gcTime: 60 * 1000, // 1 minute
    refetchOnWindowFocus: true, // Refresh when user returns to tab
  });

  // Sync subscription mutation for development
  const syncSubscriptionMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/billing/sync'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/subscription'] });
      queryClient.invalidateQueries({ queryKey: ['/api/usage-stats'] });
      toast({
        title: "Subscription Synced",
        description: "Your subscription status has been updated.",
      });
    },
    onError: (error) => {
      console.error('Sync error:', error);
      toast({
        title: "Sync Failed", 
        description: "Unable to sync subscription. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Create checkout session mutation
  const checkoutMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/billing/checkout'),
    onSuccess: async (response) => {
      const data = await response.json();
      // Refresh subscription data to reflect any changes
      queryClient.invalidateQueries({ queryKey: ['/api/subscription'] });
      queryClient.invalidateQueries({ queryKey: ['/api/usage-stats'] });
      if (data.url) {
        window.location.href = data.url;
      }
    },
    onError: (error) => {
      console.error('Checkout error:', error);
      toast({
        title: "Checkout Failed",
        description: "Unable to start the checkout process. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Create billing portal session mutation
  const billingPortalMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/billing/portal'),
    onSuccess: async (response) => {
      const data = await response.json();
      // Refresh subscription data to reflect any changes from portal
      queryClient.invalidateQueries({ queryKey: ['/api/subscription'] });
      queryClient.invalidateQueries({ queryKey: ['/api/usage-stats'] });
      if (data.url) {
        window.location.href = data.url;
      }
    },
    onError: (error) => {
      console.error('Billing portal error:', error);
      toast({
        title: "Billing Portal Failed",
        description: "Unable to access billing portal. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Check quota mutation
  const checkQuotaMutation = useMutation({
    mutationFn: ({ fileSize, batchSize }: { fileSize: number; batchSize: number }) =>
      apiRequest('POST', '/api/check-quota', { fileSize, batchSize }),
    onError: (error) => {
      console.error('Quota check error:', error);
    },
  });

  // Derived states
  const isPremium = subscription?.plan === 'premium' && subscription?.status === 'active';
  const isFreeTier = !isPremium;
  const isLoading = isLoadingSubscription || isLoadingUsage;
  const hasError = subscriptionError || usageError;

  // Plan limits
  const planLimits = isPremium
    ? {
        maxImagesPerDay: Infinity,
        maxFileSize: 50 * 1024 * 1024, // 50MB
        maxBatchSize: 100,
        maxConcurrentJobs: 10,
        priorityProcessing: true,
        advancedSettings: true,
        emailSupport: true,
      }
    : {
        maxImagesPerDay: 50,
        maxFileSize: 10 * 1024 * 1024, // 10MB
        maxBatchSize: 10,
        maxConcurrentJobs: 3,
        priorityProcessing: false,
        advancedSettings: false,
        emailSupport: false,
      };

  // Usage calculations
  const remainingImages = isPremium 
    ? Infinity 
    : Math.max(0, planLimits.maxImagesPerDay - (usageStats?.imagesCompressedToday || 0));

  const usagePercentage = isPremium 
    ? 0 
    : ((usageStats?.imagesCompressedToday || 0) / planLimits.maxImagesPerDay) * 100;

  const isOverLimit = usageStats?.isOverLimit || false;
  const isNearLimit = usagePercentage > 80 && !isPremium;

  // Helper functions
  const startCheckout = async () => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in required",
        description: "Please sign in to upgrade to Premium.",
        variant: "destructive",
      });
      return;
    }
    checkoutMutation.mutate();
  };

  const openBillingPortal = async () => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in required",
        description: "Please sign in to manage your billing.",
        variant: "destructive",
      });
      return;
    }
    billingPortalMutation.mutate();
  };

  const checkCanCompress = async (fileSize: number, batchSize: number) => {
    if (!isAuthenticated) {
      return { allowed: true }; // Allow compression for non-authenticated users (session-based)
    }

    try {
      const response = await checkQuotaMutation.mutateAsync({ fileSize, batchSize });
      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Failed to check quota:', error);
      return { allowed: true }; // Fail open to avoid blocking users
    }
  };

  const refreshSubscription = () => {
    queryClient.invalidateQueries({ queryKey: ['/api/subscription'] });
    queryClient.invalidateQueries({ queryKey: ['/api/usage-stats'] });
  };

  return {
    // Data
    subscription,
    usageStats,
    planLimits,
    
    // States
    isPremium,
    isFreeTier,
    isLoading,
    hasError,
    isOverLimit,
    isNearLimit,
    remainingImages,
    usagePercentage,
    
    // Actions
    startCheckout,
    openBillingPortal,
    checkCanCompress,
    refreshSubscription,
    syncSubscription: () => syncSubscriptionMutation.mutate(),
    
    // Loading states
    isStartingCheckout: checkoutMutation.isPending,
    isOpeningBillingPortal: billingPortalMutation.isPending,
    isCheckingQuota: checkQuotaMutation.isPending,
    isSyncingSubscription: syncSubscriptionMutation.isPending,
  };
}

export type UseSubscriptionReturn = ReturnType<typeof useSubscription>;