import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Upload, 
  Zap, 
  Download, 
  Shield, 
  Smartphone, 
  Clock,
  FileImage,
  Settings,
  Users,
  Star,
  CheckCircle
} from "lucide-react";

export default function Landing() {
  const features = [
    {
      icon: Upload,
      title: "Drag & Drop Upload",
      description: "Simply drag your images or click to select up to 10 files at once"
    },
    {
      icon: Settings,
      title: "AI-Enhanced Compression",
      description: "AI-powered optimization with fine-tuning for quality, progressive encoding, and metadata removal"
    },
    {
      icon: Zap,
      title: "Lightning Fast",
      description: "Process multiple images simultaneously with our optimized algorithms"
    },
    {
      icon: Download,
      title: "Instant Download",
      description: "Download individual images or get everything in a single ZIP file"
    },
    {
      icon: Shield,
      title: "100% Private",
      description: "All processing happens in your browser - your images never leave your device"
    },
    {
      icon: FileImage,
      title: "Multiple Formats",
      description: "Supports JPEG, PNG, and WebP with automatic format conversion"
    }
  ];

  const steps = [
    {
      number: "1",
      title: "Upload Images",
      description: "Drag and drop your images or click to select files from your device",
      icon: Upload
    },
    {
      number: "2", 
      title: "Customize Settings",
      description: "Adjust compression quality and choose advanced options for optimal results",
      icon: Settings
    },
    {
      number: "3",
      title: "Download Results", 
      description: "Get your compressed images individually or as a convenient ZIP package",
      icon: Download
    }
  ];

  const stats = [
    { number: "50%", label: "Average Size Reduction" },
    { number: "10MB", label: "Max File Size" },
    { number: "10", label: "Files Per Batch" },
    { number: "100%", label: "Privacy Protected" }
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
            <div className="hidden sm:flex items-center space-x-2">
              <Button 
                variant="outline"
                size="sm"
                data-testid="header-signup-button"
                onClick={() => window.location.href = '/api/login?intent=signup'}
              >
                Sign Up
              </Button>
              <Button 
                size="sm"
                data-testid="header-login-button"
                onClick={() => window.location.href = '/api/login'}
              >
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="bg-gradient-to-b from-background to-muted/20 py-20 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <Badge variant="secondary" className="mb-6" data-testid="badge-feature">
                <Zap className="w-3 h-3 mr-1" />
                Fast & Secure Compression
              </Badge>
              
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground mb-6" data-testid="hero-title">
                Compress Images Without
                <span className="text-primary block">Losing Quality</span>
              </h1>
              
              <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-3xl mx-auto" data-testid="hero-description">
                Professional image compression tool that reduces file sizes by up to 80% while maintaining visual quality. 
                Perfect for web developers, photographers, and content creators.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
                <Button 
                  size="lg"
                  className="text-base px-8 py-6 h-auto"
                  data-testid="hero-cta-button"
                  onClick={() => window.location.href = '/api/login?intent=signup'}
                >
                  <FileImage className="w-5 h-5 mr-2" />
                  Get Started Free
                </Button>
                
                <div className="flex items-center text-muted-foreground text-sm">
                  <Shield className="w-4 h-4 mr-2" />
                  <span>100% secure • No data stored</span>
                </div>
              </div>

              {/* Stats Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mx-auto" data-testid="stats-section">
                {stats.map((stat, index) => (
                  <div key={index} className="text-center">
                    <div className="text-2xl sm:text-3xl font-bold text-foreground" data-testid={`stat-number-${index}`}>
                      {stat.number}
                    </div>
                    <div className="text-sm text-muted-foreground" data-testid={`stat-label-${index}`}>
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 sm:py-24" data-testid="features-section">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4" data-testid="features-title">
                Everything You Need for Image Compression
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto" data-testid="features-description">
                Professional-grade tools with an intuitive interface designed for both beginners and experts.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {features.map((feature, index) => (
                <Card key={index} className="border-border hover:border-primary/50 transition-colors" data-testid={`feature-card-${index}`}>
                  <CardHeader>
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                      <feature.icon className="w-6 h-6 text-primary" />
                    </div>
                    <CardTitle className="text-xl" data-testid={`feature-title-${index}`}>
                      {feature.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-base" data-testid={`feature-description-${index}`}>
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="py-20 sm:py-24 bg-muted/20" data-testid="how-it-works-section">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4" data-testid="how-it-works-title">
                Simple 3-Step Process
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto" data-testid="how-it-works-description">
                Get started in seconds with our streamlined compression workflow.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
              {steps.map((step, index) => (
                <div key={index} className="text-center relative" data-testid={`step-${index}`}>
                  {index < steps.length - 1 && (
                    <div className="hidden lg:block absolute top-16 left-1/2 w-full h-0.5 bg-border transform translate-x-8 z-0" />
                  )}
                  
                  <div className="relative z-10">
                    <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-xl font-bold mb-6 mx-auto" data-testid={`step-number-${index}`}>
                      {step.number}
                    </div>
                    
                    <step.icon className="w-8 h-8 text-primary mx-auto mb-4" />
                    
                    <h3 className="text-xl font-semibold text-foreground mb-4" data-testid={`step-title-${index}`}>
                      {step.title}
                    </h3>
                    
                    <p className="text-muted-foreground" data-testid={`step-description-${index}`}>
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-20 sm:py-24" data-testid="benefits-section">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-6" data-testid="benefits-title">
                  Why Choose Our Compressor?
                </h2>
                
                <div className="space-y-6">
                  <div className="flex items-start space-x-4" data-testid="benefit-0">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mt-0.5">
                      <CheckCircle className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-1">Browser-Based Processing</h3>
                      <p className="text-muted-foreground">Your images never leave your device. All compression happens locally for maximum privacy and security.</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-4" data-testid="benefit-1">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mt-0.5">
                      <CheckCircle className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-1">AI-Powered Algorithms</h3>
                      <p className="text-muted-foreground">State-of-the-art AI-enhanced compression technology that intelligently maintains image quality while maximizing size reduction.</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-4" data-testid="benefit-2">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mt-0.5">
                      <CheckCircle className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-1">Batch Processing</h3>
                      <p className="text-muted-foreground">Compress multiple images simultaneously with customizable concurrent processing limits.</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-4" data-testid="benefit-3">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mt-0.5">
                      <CheckCircle className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-1">Completely Free</h3>
                      <p className="text-muted-foreground">No limits, no watermarks, no hidden fees. Professional image compression available to everyone.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative">
                <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl p-8">
                  <div className="text-center">
                    <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-6">
                      <Zap className="w-10 h-10 text-primary-foreground" />
                    </div>
                    <h3 className="text-2xl font-bold text-foreground mb-4">Ready to Get Started?</h3>
                    <p className="text-muted-foreground mb-6">Join thousands of users who trust our compression tool for their image optimization needs.</p>
                    <Button size="lg" data-testid="benefits-cta-button" onClick={() => window.location.href = '/api/login?intent=signup'}>
                      Start Compressing Now
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Social Proof Section */}
        <section className="py-20 sm:py-24 bg-muted/20" data-testid="social-proof-section">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4" data-testid="social-proof-title">
                Trusted by Professionals
              </h2>
              <p className="text-lg text-muted-foreground" data-testid="social-proof-description">
                Developers, designers, and content creators rely on our tool daily
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <Card className="text-center" data-testid="social-proof-card-0">
                <CardContent className="pt-6">
                  <div className="flex justify-center mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-5 h-5 text-yellow-400 fill-current" />
                    ))}
                  </div>
                  <p className="text-muted-foreground mb-4">"This tool has saved me hours of manual compression work. The quality is exceptional and it's incredibly fast."</p>
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                      <Users className="w-4 h-4 text-primary-foreground" />
                    </div>
                    <div className="text-left">
                      <p className="font-semibold text-sm">Web Developer</p>
                      <p className="text-muted-foreground text-xs">Digital Agency</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="text-center" data-testid="social-proof-card-1">
                <CardContent className="pt-6">
                  <div className="flex justify-center mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-5 h-5 text-yellow-400 fill-current" />
                    ))}
                  </div>
                  <p className="text-muted-foreground mb-4">"Perfect for optimizing images for my blog. The privacy aspect is exactly what I was looking for."</p>
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                      <Users className="w-4 h-4 text-primary-foreground" />
                    </div>
                    <div className="text-left">
                      <p className="font-semibold text-sm">Content Creator</p>
                      <p className="text-muted-foreground text-xs">Blogger</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="text-center" data-testid="social-proof-card-2">
                <CardContent className="pt-6">
                  <div className="flex justify-center mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-5 h-5 text-yellow-400 fill-current" />
                    ))}
                  </div>
                  <p className="text-muted-foreground mb-4">"The batch processing feature is a game-changer. I can compress hundreds of photos in minutes."</p>
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                      <Users className="w-4 h-4 text-primary-foreground" />
                    </div>
                    <div className="text-left">
                      <p className="font-semibold text-sm">Photographer</p>
                      <p className="text-muted-foreground text-xs">Freelancer</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="py-20 sm:py-24" data-testid="final-cta-section">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-6" data-testid="final-cta-title">
              Start Compressing Images Today
            </h2>
            <p className="text-lg text-muted-foreground mb-8" data-testid="final-cta-description">
              Join thousands of users who have already optimized millions of images with our free compression tool.
            </p>
            <Button size="lg" className="text-base px-8 py-6 h-auto" data-testid="final-cta-button" onClick={() => window.location.href = '/api/login?intent=signup'}>
              <FileImage className="w-5 h-5 mr-2" />
              Get Started Now - It's Free
            </Button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-card border-t border-border" data-testid="footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Brand Column */}
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                  <FileImage className="w-6 h-6 text-primary-foreground" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground">JPEG Compressor</h3>
                  <p className="text-sm text-muted-foreground">Professional Image Compression</p>
                </div>
              </div>
              <p className="text-muted-foreground mb-4 max-w-md">
                The most trusted image compression tool for web developers, photographers, and content creators. 
                Reduce file sizes without compromising quality.
              </p>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <Shield className="w-4 h-4" />
                  <span>100% Secure</span>
                </div>
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span>Always Free</span>
                </div>
              </div>
            </div>

            {/* Features Column */}
            <div>
              <h4 className="font-semibold text-foreground mb-4">Features</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li data-testid="footer-feature-0">Batch Processing</li>
                <li data-testid="footer-feature-1">Advanced Settings</li>
                <li data-testid="footer-feature-2">Multiple Formats</li>
                <li data-testid="footer-feature-3">ZIP Downloads</li>
                <li data-testid="footer-feature-4">Quality Preview</li>
              </ul>
            </div>

            {/* Support Column */}
            <div>
              <h4 className="font-semibold text-foreground mb-4">Support</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li data-testid="footer-support-0">Help Center</li>
                <li data-testid="footer-support-1">Privacy Policy</li>
                <li data-testid="footer-support-2">Terms of Service</li>
                <li data-testid="footer-support-3">Contact Us</li>
              </ul>
            </div>
          </div>

          <Separator className="my-8" />

          <div className="flex flex-col sm:flex-row items-center justify-between">
            <div className="text-sm text-muted-foreground mb-4 sm:mb-0">
              <p>© 2024 JPEG Compressor. Built with ❤️ for creators worldwide.</p>
              <p className="text-xs mt-1">This application uses AI technology to enhance image compression optimization.</p>
            </div>
            <div className="flex items-center space-x-2">
              <Button 
                variant="outline" 
                size="sm"
                data-testid="footer-signup-button"
                onClick={() => window.location.href = '/api/login?intent=signup'}
              >
                Sign Up
              </Button>
              <Button 
                size="sm"
                data-testid="footer-login-button"
                onClick={() => window.location.href = '/api/login'}
              >
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}