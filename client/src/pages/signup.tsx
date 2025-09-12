import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  FileImage, 
  Shield, 
  Zap,
  Upload,
  Settings,
  Download,
  CheckCircle,
  Star,
  ArrowRight
} from "lucide-react";

export default function SignUp() {
  const plans = [
    {
      name: "Free",
      price: "$0",
      period: "forever",
      description: "Perfect for getting started",
      features: [
        "50 images per day",
        "10MB max file size",
        "10 files per batch",
        "3 concurrent jobs",
        "Basic compression settings",
        "Individual downloads"
      ],
      popular: false,
      cta: "Start Free",
      ctaVariant: "outline" as const
    },
    {
      name: "Premium", 
      price: "$9",
      period: "per month",
      description: "For professionals and power users",
      features: [
        "Unlimited images per day",
        "50MB max file size", 
        "100 files per batch",
        "10 concurrent jobs",
        "Advanced compression settings",
        "Batch ZIP downloads",
        "Priority processing",
        "Usage analytics"
      ],
      popular: true,
      cta: "Start Premium",
      ctaVariant: "default" as const
    }
  ];

  const benefits = [
    {
      icon: Shield,
      title: "100% Secure & Private",
      description: "All processing happens in your browser. Your images never leave your device."
    },
    {
      icon: Zap,
      title: "Lightning Fast",
      description: "Advanced algorithms compress images in seconds with minimal quality loss."
    },
    {
      icon: Upload,
      title: "Drag & Drop Easy",
      description: "Simply drag your images or click to select. No technical skills required."
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-background/80 backdrop-blur-sm border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3" data-testid="logo-section">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <FileImage className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">JPEG Compressor</h1>
                <p className="text-xs text-muted-foreground">Professional Image Compression</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button 
                asChild
                variant="outline"
                size="sm"
                data-testid="header-login-button"
              >
                <a href="/api/login">Sign In</a>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="bg-gradient-to-b from-background to-muted/20 py-20 sm:py-24">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <Badge variant="secondary" className="mb-6" data-testid="badge-signup">
              <Star className="w-3 h-3 mr-1" />
              Join Thousands of Users
            </Badge>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground mb-6" data-testid="signup-title">
              Create Your Free Account
            </h1>
            
            <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto" data-testid="signup-description">
              Start compressing images immediately with your free account. No credit card required, 
              upgrade anytime for unlimited access.
            </p>

            <Button 
              asChild
              size="lg"
              className="text-base px-8 py-6 h-auto mb-4"
              data-testid="main-signup-button"
            >
              <a href="/api/login?intent=signup">
                <FileImage className="w-5 h-5 mr-2" />
                Create Free Account
                <ArrowRight className="w-4 h-4 ml-2" />
              </a>
            </Button>
            
            <p className="text-sm text-muted-foreground">
              Already have an account? <a href="/api/login" className="text-primary hover:underline">Sign in</a>
            </p>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-20 sm:py-24" data-testid="benefits-section">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4" data-testid="benefits-title">
                Why Choose JPEG Compressor?
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto" data-testid="benefits-description">
                Join thousands of developers, photographers, and content creators who trust our platform.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
              {benefits.map((benefit, index) => (
                <Card key={index} className="text-center border-border hover:border-primary/50 transition-colors" data-testid={`benefit-card-${index}`}>
                  <CardHeader>
                    <div className="w-16 h-16 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                      <benefit.icon className="w-8 h-8 text-primary" />
                    </div>
                    <CardTitle className="text-xl" data-testid={`benefit-title-${index}`}>
                      {benefit.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-base" data-testid={`benefit-description-${index}`}>
                      {benefit.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing Plans Section */}
        <section className="py-20 sm:py-24 bg-muted/20" data-testid="pricing-section">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4" data-testid="pricing-title">
                Choose Your Plan
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto" data-testid="pricing-description">
                Start free and upgrade when you need more power. No long-term commitments.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {plans.map((plan, index) => (
                <Card 
                  key={index} 
                  className={`relative ${plan.popular ? 'border-primary ring-2 ring-primary/20' : 'border-border'}`}
                  data-testid={`plan-card-${index}`}
                >
                  {plan.popular && (
                    <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2" data-testid="popular-badge">
                      Most Popular
                    </Badge>
                  )}
                  
                  <CardHeader className="text-center pb-4">
                    <CardTitle className="text-2xl" data-testid={`plan-name-${index}`}>{plan.name}</CardTitle>
                    <div className="mt-4">
                      <span className="text-4xl font-bold text-foreground" data-testid={`plan-price-${index}`}>
                        {plan.price}
                      </span>
                      <span className="text-muted-foreground ml-1">/{plan.period}</span>
                    </div>
                    <CardDescription className="mt-2" data-testid={`plan-description-${index}`}>
                      {plan.description}
                    </CardDescription>
                  </CardHeader>
                  
                  <CardContent className="space-y-4">
                    <ul className="space-y-3">
                      {plan.features.map((feature, featureIndex) => (
                        <li key={featureIndex} className="flex items-center" data-testid={`plan-feature-${index}-${featureIndex}`}>
                          <CheckCircle className="w-4 h-4 text-green-500 mr-3 flex-shrink-0" />
                          <span className="text-sm">{feature}</span>
                        </li>
                      ))}
                    </ul>
                    
                    <div className="pt-4">
                      <Button 
                        asChild
                        variant={plan.ctaVariant}
                        size="lg"
                        className="w-full"
                        data-testid={`plan-cta-${index}`}
                      >
                        <a href="/api/login?intent=signup">
                          {plan.cta}
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="py-20 sm:py-24" data-testid="final-cta-section">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-6" data-testid="final-cta-title">
              Ready to Start Compressing?
            </h2>
            <p className="text-lg text-muted-foreground mb-8" data-testid="final-cta-description">
              Create your free account now and start optimizing your images in seconds.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button asChild size="lg" className="text-base px-8 py-6 h-auto" data-testid="final-signup-button">
                <a href="/api/login?intent=signup">
                  <FileImage className="w-5 h-5 mr-2" />
                  Create Free Account
                </a>
              </Button>
              <Button asChild variant="outline" size="lg" className="text-base px-8 py-6 h-auto" data-testid="final-login-button">
                <a href="/api/login">
                  Sign In
                </a>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-card border-t border-border" data-testid="footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between">
            <div className="flex items-center space-x-3 mb-4 sm:mb-0">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <FileImage className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">JPEG Compressor</p>
                <p className="text-xs text-muted-foreground">Professional Image Compression</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2024 JPEG Compressor. Built with ❤️ for creators worldwide.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}