import crypto from 'crypto';

export function verifySlackSignature(rawBody: string, signature: string, timestamp: string): boolean {
  const slackSigningSecret = process.env.SLACK_SIGNING_SECRET;
  
  if (!slackSigningSecret) {
    console.error('SLACK_SIGNING_SECRET not configured');
    return false;
  }

  // Check timestamp to prevent replay attacks (must be within 5 minutes)
  const currentTimestamp = Math.floor(Date.now() / 1000);
  const requestTimestamp = parseInt(timestamp);
  
  if (Math.abs(currentTimestamp - requestTimestamp) > 300) {
    console.error('Slack request timestamp too old');
    return false;
  }

  // Create signature
  const sigBasestring = `v0:${timestamp}:${rawBody}`;
  const mySignature = 'v0=' + crypto
    .createHmac('sha256', slackSigningSecret)
    .update(sigBasestring, 'utf8')
    .digest('hex');

  // Use constant-time comparison to prevent timing attacks
  try {
    return crypto.timingSafeEqual(
      Buffer.from(mySignature, 'utf8'),
      Buffer.from(signature, 'utf8')
    );
  } catch (error) {
    // Handle length mismatch or other comparison errors
    return false;
  }
}

export function slackVerificationMiddleware(req: any, res: any, next: any) {
  const signature = Array.isArray(req.headers['x-slack-signature']) 
    ? req.headers['x-slack-signature'][0] 
    : req.headers['x-slack-signature'];
  const timestamp = Array.isArray(req.headers['x-slack-request-timestamp'])
    ? req.headers['x-slack-request-timestamp'][0]
    : req.headers['x-slack-request-timestamp'];
  const rawBody = req.rawBody;

  if (!signature || !timestamp) {
    return res.status(400).json({ error: 'Missing Slack signature or timestamp' });
  }

  if (!rawBody) {
    return res.status(400).json({ error: 'Missing raw body for signature verification' });
  }

  if (!verifySlackSignature(rawBody, signature, timestamp)) {
    return res.status(401).json({ error: 'Invalid Slack signature' });
  }

  next();
}