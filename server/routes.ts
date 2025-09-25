import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import Stripe from "stripe";
import { storage } from "./storage";
import { insertCompressionJobSchema, insertUserSettingSchema, insertSubscriptionSchema } from "@shared/schema";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { slackService } from "./slackService";
import { slackBot } from "./slackBot";
import { slackVerificationMiddleware } from "./slackVerification";

// Initialize Stripe (check for secrets with fallback to testing keys)
let stripe: Stripe | undefined;
const stripeSecretKey = process.env.STRIPE_SECRET_KEY || process.env.TESTING_STRIPE_SECRET_KEY;
if (stripeSecretKey) {
  stripe = new Stripe(stripeSecretKey, {
    apiVersion: "2023-10-16" as any,
  });
  console.log(`Stripe initialized with ${process.env.STRIPE_SECRET_KEY ? 'production' : 'testing'} key`);
} else {
  console.warn('No Stripe secret key found. Both STRIPE_SECRET_KEY and TESTING_STRIPE_SECRET_KEY are missing.');
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Stripe webhook needs raw body for signature verification
  app.use('/api/webhooks/stripe', express.raw({ type: 'application/json' }));
  
  // Slack endpoints need URL-encoded form data parsing and raw body for signature verification
  app.use('/api/slack', express.urlencoded({ 
    extended: false, 
    type: () => true, // Accept all content types to handle charset variations
    verify: (req: any, res, buf) => {
      req.rawBody = buf.toString();
    }
  }));
  
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      console.log(`Fetching user for ID: ${userId}`);
      const user = await storage.getUser(userId);
      console.log(`User found:`, user ? `${user.email} (${user.id})` : 'null');
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Compression jobs routes
  app.post("/api/compression-jobs", async (req: any, res) => {
    try {
      const validatedJob = insertCompressionJobSchema.parse(req.body);
      
      // Add userId if user is authenticated
      if (req.user?.claims?.sub) {
        validatedJob.userId = req.user.claims.sub;
        
        // Check quota for authenticated users
        const quotaCheck = await storage.canUserCompress(
          req.user.claims.sub,
          validatedJob.originalSize || 0,
          1 // Single file
        );
        
        if (!quotaCheck.allowed) {
          return res.status(429).json({ error: quotaCheck.reason });
        }
      }
      
      const job = await storage.createCompressionJob(validatedJob);
      res.json(job);
    } catch (error) {
      console.error("Error creating compression job:", error);
      res.status(400).json({ error: "Invalid job data" });
    }
  });

  app.put("/api/compression-jobs/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      // Get the existing job to check ownership
      const existingJob = await storage.getCompressionJob(id);
      if (!existingJob) {
        return res.status(404).json({ error: "Job not found" });
      }
      
      // Only allow user to update their own jobs or if no userId is set (anonymous jobs)
      if (existingJob.userId && existingJob.userId !== userId) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      // Validate and sanitize updates - only allow specific fields
      const allowedUpdates = {
        status: req.body.status,
        compressedSize: req.body.compressedSize,
        compressionRatio: req.body.compressionRatio,
        error: req.body.error
      };
      
      // Remove undefined values
      const sanitizedUpdates = Object.fromEntries(
        Object.entries(allowedUpdates).filter(([_, value]) => value !== undefined)
      );
      
      const job = await storage.updateCompressionJob(id, sanitizedUpdates);
      if (!job) {
        return res.status(404).json({ error: "Job not found" });
      }
      
      // Send Slack notification when compression job is completed
      if (sanitizedUpdates.status === 'completed' && job.userId && job.compressedSize && job.originalSize) {
        const user = await storage.getUser(job.userId);
        if (user) {
          const sizeSaved = job.originalSize - job.compressedSize;
          await slackService.sendCompressionAlert(
            {
              id: user.id,
              email: user.email || 'Unknown',
              firstName: user.firstName,
              lastName: user.lastName
            },
            1, // Single job
            sizeSaved
          );
        }
      }
      
      res.json(job);
    } catch (error) {
      console.error("Error updating compression job:", error);
      res.status(400).json({ error: "Invalid update data" });
    }
  });

  app.get("/api/compression-jobs/session/:sessionId", async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      const jobs = await storage.getCompressionJobsBySession(sessionId);
      res.json(jobs);
    } catch (error) {
      console.error("Error fetching compression jobs:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/compression-stats/:sessionId", async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      const stats = await storage.getCompressionStats(sessionId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching compression stats:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // User settings routes
  app.get("/api/settings/:sessionId", async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      const settings = await storage.getUserSettings(sessionId);
      if (!settings) {
        return res.status(404).json({ error: "Settings not found" });
      }
      res.json(settings);
    } catch (error) {
      console.error("Error fetching user settings:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/settings", async (req, res) => {
    try {
      const validatedSettings = insertUserSettingSchema.parse(req.body);
      const settings = await storage.saveUserSettings(validatedSettings);
      res.json(settings);
    } catch (error) {
      console.error("Error saving user settings:", error);
      res.status(400).json({ error: "Invalid settings data" });
    }
  });

  app.put("/api/settings/:sessionId", async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      const updates = req.body;
      const settings = await storage.updateUserSettings(sessionId, updates);
      if (!settings) {
        return res.status(404).json({ error: "Settings not found" });
      }
      res.json(settings);
    } catch (error) {
      console.error("Error updating user settings:", error);
      res.status(400).json({ error: "Invalid update data" });
    }
  });

  // Subscription and billing routes
  app.get("/api/subscription", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const subscription = await storage.getSubscription(userId);
      
      if (!subscription) {
        // Return default free subscription
        return res.json({
          plan: 'free',
          status: 'active',
          currentPeriodEnd: null,
          cancelAtPeriodEnd: false,
        });
      }
      
      res.json(subscription);
    } catch (error) {
      console.error("Error fetching subscription:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/usage-stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const usageStats = await storage.getUserUsageStats(userId);
      res.json(usageStats);
    } catch (error) {
      console.error("Error fetching usage stats:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/billing/checkout", isAuthenticated, async (req: any, res) => {
    if (!stripe) {
      return res.status(500).json({ error: "Stripe not configured" });
    }

    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      let customerId = user.stripeCustomerId;
      
      // Create Stripe customer if doesn't exist
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email || '',
          name: user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.email || '',
          metadata: {
            userId: userId,
          },
        });
        customerId = customer.id;
        
        // Update user with Stripe customer ID
        await storage.upsertUser({
          id: userId,
          stripeCustomerId: customerId,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          profileImageUrl: user.profileImageUrl,
        });
      }

      // Create checkout session
      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: 'JPEG Compressor Premium',
                description: 'Unlimited image compression with advanced features',
              },
              unit_amount: 999, // $9.99
              recurring: {
                interval: 'month',
              },
            },
            quantity: 1,
          },
        ],
        mode: 'subscription',
        success_url: `${req.headers.origin}/?success=true`,
        cancel_url: `${req.headers.origin}/?canceled=true`,
        metadata: {
          userId: userId,
        },
      });

      res.json({ url: session.url });
    } catch (error: any) {
      console.error("Error creating checkout session:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/billing/portal", isAuthenticated, async (req: any, res) => {
    if (!stripe) {
      return res.status(500).json({ error: "Stripe not configured" });
    }

    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.stripeCustomerId) {
        return res.status(404).json({ error: "No subscription found" });
      }

      const session = await stripe.billingPortal.sessions.create({
        customer: user.stripeCustomerId,
        return_url: `${req.headers.origin}/`,
      });

      res.json({ url: session.url });
    } catch (error: any) {
      console.error("Error creating billing portal session:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/check-quota", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { fileSize, batchSize } = req.body;
      
      const result = await storage.canUserCompress(userId, fileSize || 0, batchSize || 1);
      res.json(result);
    } catch (error) {
      console.error("Error checking quota:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Stripe webhook endpoint for handling subscription events
  app.post("/api/webhooks/stripe", async (req, res) => {
    if (!stripe) {
      console.error("Stripe not configured for webhook");
      return res.status(500).json({ error: "Stripe not configured" });
    }

    const sig = req.headers['stripe-signature'];
    let event: Stripe.Event;

    try {
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || process.env.TESTING_STRIPE_WEBHOOK_SECRET || '';
      if (!webhookSecret) {
        console.error("No webhook secret configured. Webhooks will not work in production.");
        return res.status(400).send("Webhook secret not configured");
      }
      event = stripe.webhooks.constructEvent(req.body, sig as string, webhookSecret);
      console.log(`Received Stripe webhook event: ${event.type}`);
    } catch (err: any) {
      console.error("Webhook signature verification failed:", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    try {
      switch (event.type) {
        case 'customer.subscription.created':
        case 'customer.subscription.updated': {
          const subscription = event.data.object as Stripe.Subscription;
          const customerId = subscription.customer as string;
          console.log(`Processing subscription ${event.type} for customer ${customerId}, subscription ${subscription.id}`);
          
          // Find user by Stripe customer ID
          const users = await storage.getUsersByStripeCustomerId(customerId);
          const user = users.length > 0 ? users[0] : null;
          if (!user) {
            console.error('User not found for subscription:', subscription.id, 'customer:', customerId);
            break;
          }

          console.log(`Updating subscription for user ${user.id} to premium`);
          await storage.upsertSubscription({
            userId: user.id,
            plan: 'premium',
            status: subscription.status === 'active' ? 'active' : subscription.status,
            stripeCustomerId: customerId,
            stripeSubscriptionId: subscription.id,
            currentPeriodStart: new Date((subscription as any).current_period_start * 1000),
            currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
            cancelAtPeriodEnd: (subscription as any).cancel_at_period_end,
          });
          console.log(`Successfully updated subscription for user ${user.id}`);
          
          // Send Slack notification for new subscription
          await slackService.sendSubscriptionNotification(
            {
              id: user.id,
              email: user.email || 'Unknown',
              firstName: user.firstName,
              lastName: user.lastName
            },
            'premium',
            event.type === 'customer.subscription.created' ? 'subscribed' : 'subscribed'
          );
          break;
        }

        case 'customer.subscription.deleted': {
          const subscription = event.data.object as Stripe.Subscription;
          const customerId = subscription.customer as string;
          
          // Find user by Stripe customer ID
          const users = await storage.getUsersByStripeCustomerId(customerId);
          const user = users.length > 0 ? users[0] : null;
          
          if (user) {
            await storage.updateSubscription(user.id, {
              plan: 'free',
              status: 'canceled',
            });
            
            // Send Slack notification for subscription cancellation
            await slackService.sendSubscriptionNotification(
              {
                id: user.id,
                email: user.email || 'Unknown',
                firstName: user.firstName,
                lastName: user.lastName
              },
              'premium',
              'cancelled'
            );
          }
          break;
        }

        case 'invoice.payment_failed': {
          const invoice = event.data.object as Stripe.Invoice;
          const subscriptionId = (invoice as any).subscription as string;
          
          if (subscriptionId) {
            const subscription = await stripe.subscriptions.retrieve(subscriptionId);
            const customerId = subscription.customer as string;
            
            // Find user by Stripe customer ID
            const users = await storage.getUsersByStripeCustomerId(customerId);
            const user = users.length > 0 ? users[0] : null;
            
            if (user) {
              await storage.updateSubscription(user.id, {
                status: 'past_due',
              });
              
              // Send Slack notification for payment failure
              await slackService.sendErrorNotification(
                `Payment failed for user ${user.email || user.id}`,
                `Invoice: ${invoice.id}, Subscription: ${subscriptionId}`
              );
            }
          }
          break;
        }

        default:
          console.log(`Unhandled event type: ${event.type}`);
      }

      res.json({ received: true });
    } catch (error: any) {
      console.error("Error processing webhook:", error);
      
      // Send Slack notification for webhook processing errors
      await slackService.sendErrorNotification(
        error.message || 'Unknown webhook processing error',
        `Stripe webhook event: ${event?.type || 'unknown'}`
      );
      
      res.status(500).json({ error: "Webhook processing failed" });
    }
  });

  // Fallback endpoint to sync subscription status (useful for development when webhooks don't work)
  app.post("/api/billing/sync", isAuthenticated, async (req: any, res) => {
    if (!stripe) {
      return res.status(500).json({ error: "Stripe not configured" });
    }

    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.stripeCustomerId) {
        return res.status(404).json({ error: "No Stripe customer found" });
      }

      console.log(`Syncing subscriptions for user ${userId}, customer ${user.stripeCustomerId}`);

      // Get all subscriptions for this customer
      const subscriptions = await stripe.subscriptions.list({
        customer: user.stripeCustomerId,
        status: 'all',
        limit: 10,
      });

      console.log(`Found ${subscriptions.data.length} subscriptions for customer ${user.stripeCustomerId}`);

      // Find active subscription
      const activeSubscription = subscriptions.data.find(sub => sub.status === 'active');
      
      if (activeSubscription) {
        console.log(`Found active subscription ${activeSubscription.id}, updating user to premium`);
        await storage.upsertSubscription({
          userId: user.id,
          plan: 'premium',
          status: 'active',
          stripeCustomerId: user.stripeCustomerId,
          stripeSubscriptionId: activeSubscription.id,
          currentPeriodStart: new Date((activeSubscription as any).current_period_start * 1000),
          currentPeriodEnd: new Date((activeSubscription as any).current_period_end * 1000),
          cancelAtPeriodEnd: activeSubscription.cancel_at_period_end,
        });
        res.json({ success: true, plan: 'premium', status: 'active' });
      } else {
        console.log(`No active subscription found, updating user to free`);
        await storage.upsertSubscription({
          userId: user.id,
          plan: 'free',
          status: 'canceled',
          stripeCustomerId: user.stripeCustomerId,
          stripeSubscriptionId: null,
          currentPeriodStart: null,
          currentPeriodEnd: null,
          cancelAtPeriodEnd: false,
        });
        res.json({ success: true, plan: 'free', status: 'canceled' });
      }
    } catch (error: any) {
      console.error("Error syncing subscription:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Slack bot endpoints with signature verification
  app.post("/api/slack/commands", slackVerificationMiddleware, async (req, res) => {
    try {
      const response = await slackBot.handleSlashCommand(req.body);
      res.json(response);
    } catch (error: any) {
      console.error("Error handling Slack command:", error);
      await slackService.sendErrorNotification(
        `Slack bot command error: ${error.message}`,
        `Command: ${req.body?.command || 'unknown'}, User: ${req.body?.user_name || 'unknown'}`
      );
      res.status(500).json({ 
        text: "Sorry, there was an error processing your command. Please try again later.",
        response_type: "ephemeral"
      });
    }
  });

  app.post("/api/slack/interactivity", slackVerificationMiddleware, async (req, res) => {
    try {
      // Handle Slack interactive components (buttons, modals, etc.)
      if (!req.body.payload) {
        return res.status(400).json({ error: "Missing payload" });
      }
      
      const payload = JSON.parse(req.body.payload);
      
      switch (payload.type) {
        case 'button_click':
          // Handle button clicks
          res.json({ text: "Button clicked! Visit our web app for the full experience." });
          break;
        default:
          res.json({ text: "Interaction received" });
      }
    } catch (error: any) {
      console.error("Error handling Slack interactivity:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Admin-only middleware for report endpoints
  const isAdmin = async (req: any, res: any, next: any) => {
    // For now, check if user has admin role or is specific admin user
    // In production, implement proper role-based access control
    const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(email => email.trim());
    const user = await storage.getUser(req.user.claims.sub);
    
    if (!user || !adminEmails.includes(user.email || '')) {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    next();
  };

  // Manual trigger endpoints for reports (admin-only)
  app.post("/api/slack/send-daily-report", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      // Get daily stats from storage
      const today = new Date();
      const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
      
      const dailyStats = await storage.getDailyStats(yesterday, today);
      await slackService.sendDailyReport(dailyStats);
      
      res.json({ success: true, message: "Daily report sent to Slack" });
    } catch (error: any) {
      console.error("Error sending daily report:", error);
      await slackService.sendErrorNotification(
        `Failed to send daily report: ${error.message}`,
        'Manual daily report trigger'
      );
      res.status(500).json({ error: "Failed to send daily report" });
    }
  });

  app.post("/api/slack/send-weekly-report", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      // Get weekly stats from storage
      const today = new Date();
      const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      
      const weeklyStats = await storage.getWeeklyStats(lastWeek, today);
      await slackService.sendWeeklyReport(weeklyStats);
      
      res.json({ success: true, message: "Weekly report sent to Slack" });
    } catch (error: any) {
      console.error("Error sending weekly report:", error);
      await slackService.sendErrorNotification(
        `Failed to send weekly report: ${error.message}`,
        'Manual weekly report trigger'
      );
      res.status(500).json({ error: "Failed to send weekly report" });
    }
  });

  // Global error handler for unhandled errors
  app.use(async (err: Error, req: any, res: any, next: any) => {
    console.error("Unhandled error:", err);
    
    // Send Slack notification for critical errors
    await slackService.sendErrorNotification(
      err.message || 'Unhandled server error',
      `Path: ${req.path}, Method: ${req.method}, User: ${req.user?.claims?.sub || 'Anonymous'}`
    );
    
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
