import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, X, Crown, Zap } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "wouter";
import { type Subscription, type UsageStats } from "@shared/schema";

const PLANS = [
  {
    name: "Free",
    price: 0,
    interval: "month",
    description: "Perfect for personal use and small projects",
    features: [
      { name: "50 images per day", included: true },
      { name: "Up to 10MB file size", included: true },
      { name: "10 files per batch", included: true },
      { name: "3 concurrent compressions", included: true },
      { name: "Basic compression settings", included: true },
      { name: "JPEG, PNG, WebP support", included: true },
      { name: "Unlimited file downloads", included: false },
      { name: "Advanced compression options", included: false },
      { name: "Priority processing", included: false },
      { name: "Email support", included: false },
    ],
    popular: false,
    cta: "Current Plan",
  },
  {
    name: "Premium",
    price: 9.99,
    interval: "month",
    description: "For professionals and heavy users",
    features: [
      { name: "Unlimited images per day", included: true },
      { name: "Up to 50MB file size", included: true },
      { name: "100 files per batch", included: true },
      { name: "10 concurrent compressions", included: true },
      { name: "Advanced compression settings", included: true },
      { name: "JPEG, PNG, WebP support", included: true },
      { name: "Unlimited file downloads", included: true },
      { name: "Advanced compression options", included: true },
      { name: "Priority processing", included: true },
      { name: "Email support", included: true },
    ],
    popular: true,
    cta: "Upgrade to Premium",
  },
];

export default function Pricing() {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();

  // Fetch current subscription
  const { data: subscription } = useQuery<Subscription>({
    queryKey: ['/api/subscription'],
    enabled: isAuthenticated,
  });

  // Fetch usage stats
  const { data: usageStats } = useQuery<UsageStats>({
    queryKey: ['/api/usage-stats'],
    enabled: isAuthenticated,
  });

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
        title: "Error",
        description: "Failed to start checkout process. Please try again.",
        variant: "destructive",
      });
      setIsLoading(false);
    },
  });

  const handleUpgrade = async () => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in required",
        description: "Please sign in to upgrade to Premium.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    checkoutMutation.mutate();
  };

  const isPremium = subscription?.plan === 'premium' && subscription?.status === 'active';

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-3" data-testid="link-home">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <i className="fas fa-compress-alt text-primary-foreground text-lg"></i>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">JPEG Compressor</h1>
                <p className="text-sm text-muted-foreground">Choose your plan</p>
              </div>
            </Link>
            {isAuthenticated && (
              <Link href="/">
                <Button variant="outline" data-testid="button-back-to-app">
                  Back to App
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Choose the Perfect Plan for Your Needs
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            Start with our free plan or upgrade to Premium for unlimited compression and advanced features.
          </p>
          {isAuthenticated && usageStats && (
            <div className="bg-card border border-border rounded-lg p-6 max-w-2xl mx-auto mb-8">
              <h3 className="text-lg font-semibold mb-4">Your Current Usage</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-primary">
                    {usageStats.imagesCompressedToday}
                  </div>
                  <div className="text-sm text-muted-foreground">Images today</div>
                  {!isPremium && (
                    <div className="text-xs text-muted-foreground mt-1">
                      {50 - usageStats.imagesCompressedToday} remaining
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-2xl font-bold text-primary">
                    {usageStats.totalImagesCompressed}
                  </div>
                  <div className="text-sm text-muted-foreground">Total images</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-primary">
                    {(usageStats.totalSpaceSaved / (1024 * 1024)).toFixed(1)}MB
                  </div>
                  <div className="text-sm text-muted-foreground">Space saved</div>
                </div>
              </div>
              {usageStats.isOverLimit && (
                <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                  <p className="text-sm text-destructive font-medium">
                    Daily limit reached. Upgrade to Premium for unlimited compression!
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Pricing cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {PLANS.map((plan) => {
            const isCurrentPlan = (plan.name.toLowerCase() === 'free' && !isPremium) || 
                                 (plan.name.toLowerCase() === 'premium' && isPremium);
            
            return (
              <Card 
                key={plan.name} 
                className={`relative ${plan.popular ? 'border-primary shadow-lg scale-105' : ''}`}
                data-testid={`card-plan-${plan.name.toLowerCase()}`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground px-3 py-1">
                      <Crown className="w-3 h-3 mr-1" />
                      Most Popular
                    </Badge>
                  </div>
                )}
                
                <CardHeader className="text-center pb-6">
                  <div className="flex items-center justify-center mb-2">
                    <CardTitle className="text-2xl mr-2">{plan.name}</CardTitle>
                    {plan.name === 'Premium' && <Crown className="w-5 h-5 text-primary" />}
                  </div>
                  <CardDescription>{plan.description}</CardDescription>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-foreground">
                      ${plan.price}
                    </span>
                    <span className="text-muted-foreground">/{plan.interval}</span>
                  </div>
                  {isCurrentPlan && (
                    <Badge variant="secondary" className="mt-2" data-testid={`badge-current-${plan.name.toLowerCase()}`}>
                      Current Plan
                    </Badge>
                  )}
                </CardHeader>

                <CardContent>
                  <ul className="space-y-3">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-start space-x-3">
                        {feature.included ? (
                          <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        ) : (
                          <X className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                        )}
                        <span className={`text-sm ${!feature.included ? 'text-muted-foreground line-through' : ''}`}>
                          {feature.name}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>

                <CardFooter>
                  {plan.name === 'Free' ? (
                    <Button 
                      className="w-full" 
                      variant={isCurrentPlan ? "secondary" : "outline"}
                      disabled={isCurrentPlan}
                      data-testid="button-free-plan"
                    >
                      {isCurrentPlan ? "Current Plan" : "Get Started Free"}
                    </Button>
                  ) : (
                    <Button
                      className="w-full"
                      variant={isCurrentPlan ? "secondary" : "default"}
                      onClick={handleUpgrade}
                      disabled={isLoading || isCurrentPlan}
                      data-testid="button-upgrade-premium"
                    >
                      {isLoading ? (
                        <>
                          <div className="animate-spin w-4 h-4 border-2 border-background border-t-transparent rounded-full mr-2" />
                          Processing...
                        </>
                      ) : isCurrentPlan ? (
                        "Current Plan"
                      ) : (
                        <>
                          <Zap className="w-4 h-4 mr-2" />
                          {plan.cta}
                        </>
                      )}
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>

        {/* FAQ Section */}
        <div className="mt-20 max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-foreground mb-8">
            Frequently Asked Questions
          </h2>
          <div className="space-y-6">
            <div className="bg-card border border-border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-2">Can I cancel my subscription anytime?</h3>
              <p className="text-muted-foreground">
                Yes, you can cancel your Premium subscription at any time. You'll continue to have access to Premium features until the end of your billing period.
              </p>
            </div>
            <div className="bg-card border border-border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-2">What happens to my compressed images?</h3>
              <p className="text-muted-foreground">
                All your compressed images are processed locally in your browser and can be downloaded immediately. We don't store your images on our servers.
              </p>
            </div>
            <div className="bg-card border border-border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-2">Is there a trial period for Premium?</h3>
              <p className="text-muted-foreground">
                We don't offer a trial period, but you can cancel within the first month for a full refund if you're not satisfied with the Premium features.
              </p>
            </div>
            <div className="bg-card border border-border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-2">Do you offer team or business plans?</h3>
              <p className="text-muted-foreground">
                Currently, we only offer individual plans. If you're interested in team or enterprise solutions, please contact us for custom pricing.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-card border-t border-border mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-muted-foreground">
            <p>&copy; 2025 JPEG Compressor. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}