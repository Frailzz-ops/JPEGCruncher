# Webhook Setup for Image Compression Application

## Overview

This document provides complete instructions for setting up webhooks for your Image Compression application, specifically for Stripe payment processing.

## Stripe Webhook Configuration

### 1. Create Webhook Endpoint in Stripe Dashboard

1. Go to https://dashboard.stripe.com/webhooks
2. Click "Add endpoint"
3. Set the endpoint URL to: `https://your-domain.replit.app/api/webhooks/stripe`
4. Select the following events to listen for:
   - `customer.subscription.created`
   - `customer.subscription.updated` 
   - `customer.subscription.deleted`
   - `invoice.payment_failed`

### 2. Get Your Webhook Secret

1. After creating the endpoint, click on it
2. Find the "Signing secret" section
3. Click "Reveal" and copy the secret (starts with `whsec_`)
4. Add this as `STRIPE_WEBHOOK_SECRET` in your Replit Secrets

### 3. Test Your Webhook

You can test your webhook using Stripe's webhook testing tool:

1. In your Stripe dashboard, go to the webhook endpoint you created
2. Click "Send test webhook"
3. Select an event type (e.g., `customer.subscription.created`)
4. Click "Send test webhook"

## Security Features

Your webhook endpoint includes several security measures:

1. **HMAC Signature Verification**: Every webhook is verified using Stripe's signature
2. **Raw Body Processing**: The endpoint uses `express.raw()` to preserve the raw request body for signature verification
3. **Error Handling**: Comprehensive error handling for webhook processing failures
4. **Logging**: All webhook events are logged for debugging

## Production Deployment

When deploying to production:

1. **Update Webhook URL**: Change the endpoint URL in Stripe dashboard to your production domain
2. **Use Production Keys**: Ensure you're using production Stripe keys (`STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`)
3. **Monitor Logs**: Check your application logs to ensure webhooks are processing correctly

## Webhook Events Handled

### Subscription Events

- **customer.subscription.created**: Sets user to premium plan
- **customer.subscription.updated**: Updates subscription status and billing period
- **customer.subscription.deleted**: Reverts user to free plan
- **invoice.payment_failed**: Marks subscription as past due

### Event Processing

Each event:
1. Verifies the webhook signature
2. Finds the associated user by Stripe customer ID
3. Updates the user's subscription status in the database
4. Logs the processing result

## Fallback Sync Endpoint

For development environments where webhooks might not reach your local server, there's a fallback sync endpoint:

- **Endpoint**: `POST /api/billing/sync`
- **Purpose**: Manually sync subscription status from Stripe
- **Usage**: Called automatically by the frontend when webhook events might be missed

## Troubleshooting

### Common Issues

1. **Webhook Secret Not Set**: Ensure `STRIPE_WEBHOOK_SECRET` is configured in your environment
2. **Signature Verification Failed**: Check that you're using the correct webhook secret
3. **User Not Found**: Verify that the Stripe customer ID is correctly stored in your user records

### Testing Locally

For local development with ngrok:

1. Install ngrok: `npm install -g ngrok`
2. Start your application: `npm run dev`
3. In another terminal: `ngrok http 5000`
4. Use the ngrok HTTPS URL as your webhook endpoint

### Logs to Monitor

- Webhook signature verification results
- Event processing success/failure
- User subscription updates
- Database operation results

## Environment Variables Required

```bash
STRIPE_SECRET_KEY=sk_...          # Your Stripe secret key
STRIPE_WEBHOOK_SECRET=whsec_...   # Your webhook signing secret
DATABASE_URL=postgresql://...     # Database connection
```

## Testing Checklist

- [ ] Webhook endpoint responds to POST requests
- [ ] Signature verification works correctly
- [ ] Subscription events update user records
- [ ] Failed payments are handled appropriately
- [ ] Logs show successful event processing
- [ ] Fallback sync endpoint works for development