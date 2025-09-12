import { loadStripe } from '@stripe/stripe-js';

// Get the publishable key with fallback to testing key
const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY || import.meta.env.VITE_TESTING_STRIPE_PUBLIC_KEY;

if (!stripePublishableKey) {
  console.warn('No Stripe publishable key found. Both VITE_STRIPE_PUBLIC_KEY and VITE_TESTING_STRIPE_PUBLIC_KEY are missing.');
}

// Initialize Stripe
export const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null;

// Log which key is being used
if (stripePublishableKey) {
  console.log(`Stripe client initialized with ${import.meta.env.VITE_STRIPE_PUBLIC_KEY ? 'production' : 'testing'} key`);
}