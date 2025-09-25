import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";

if (!process.env.REPLIT_DOMAINS) {
  throw new Error("Environment variable REPLIT_DOMAINS not provided");
}

// Normalize domains by trimming whitespace and converting to lowercase
const normalizedDomains = process.env.REPLIT_DOMAINS
  .split(",")
  .map(domain => domain.trim().toLowerCase())
  .filter(domain => domain.length > 0);

if (normalizedDomains.length === 0) {
  throw new Error("No valid domains found in REPLIT_DOMAINS");
}

// Function to resolve incoming hostname to a configured domain
function resolveDomain(hostname: string): string {
  const normalizedHostname = hostname.toLowerCase().trim();
  
  // If the hostname matches one of our configured domains, use it
  if (normalizedDomains.includes(normalizedHostname)) {
    return normalizedHostname;
  }
  
  // For localhost and other development hostnames, use the first configured domain
  if (normalizedHostname === "localhost" || normalizedHostname.startsWith("localhost:")) {
    return normalizedDomains[0];
  }
  
  // For any other hostname, fall back to the first configured domain
  return normalizedDomains[0];
}

const getOidcConfig = memoize(
  async () => {
    // Fix: Use correct OIDC URL and ignore invalid ISSUER_URL if it's a Stripe key
    let issuerUrl = process.env.ISSUER_URL;
    if (!issuerUrl || issuerUrl.startsWith('sk_')) {
      issuerUrl = "https://replit.com/oidc";
    }
    
    console.log(`Using ISSUER_URL: ${issuerUrl}`);
    console.log(`Using REPL_ID: ${process.env.REPL_ID}`);
    
    return await client.discovery(
      new URL(issuerUrl),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  
  // Set secure flag based on environment - only use secure cookies in production
  const isProduction = process.env.NODE_ENV === 'production';
  
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: isProduction, // Only require HTTPS in production
      maxAge: sessionTtl,
      sameSite: isProduction ? 'none' : 'lax', // Adjust sameSite for cross-origin in production
    },
  });
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(
  claims: any,
) {
  await storage.upsertUser({
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
  });
}

export async function setupAuth(app: Express) {
  // Configure trust proxy for Replit infrastructure
  // Trust all proxies in development, specific proxy in production
  const isProduction = process.env.NODE_ENV === 'production';
  app.set("trust proxy", isProduction ? 1 : true);
  
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  const config = await getOidcConfig();

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    const user = {};
    updateUserSession(user, tokens);
    await upsertUser(tokens.claims());
    verified(null, user);
  };

  for (const domain of normalizedDomains) {
    const strategy = new Strategy(
      {
        name: `replitauth:${domain}`,
        config,
        scope: "openid email profile offline_access",
        callbackURL: `https://${domain}/api/callback`,
      },
      verify,
    );
    passport.use(strategy);
  }

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    const resolvedDomain = resolveDomain(req.hostname);
    passport.authenticate(`replitauth:${resolvedDomain}`, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"],
    })(req, res, next);
  });

  app.get("/api/callback", (req, res, next) => {
    const resolvedDomain = resolveDomain(req.hostname);
    passport.authenticate(`replitauth:${resolvedDomain}`, {
      successReturnToOrRedirect: "/",
      failureRedirect: "/api/login",
    })(req, res, next);
  });

  app.get("/api/logout", (req, res) => {
    req.logout(() => {
      res.redirect(
        client.buildEndSessionUrl(config, {
          client_id: process.env.REPL_ID!,
          post_logout_redirect_uri: `${req.protocol}://${req.hostname}`,
        }).href
      );
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  if (!req.isAuthenticated() || !user.expires_at) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    return next();
  }

  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    return next();
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};