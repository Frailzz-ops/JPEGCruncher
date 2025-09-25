import { WebClient } from '@slack/web-api';

// Initialize Slack client with error checking
if (!process.env.SLACK_API_KEY) {
  console.error('SLACK_API_KEY not configured. Slack integration will not work.');
}

const slack = new WebClient(process.env.SLACK_API_KEY);

export interface SlackMessage {
  channel: string;
  text: string;
  blocks?: any[];
}

export interface UserInfo {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
}

export interface CompressionStats {
  totalJobs: number;
  totalSizeSaved: number;
  totalOriginalSize: number;
  totalCompressedSize: number;
}

export class SlackService {
  private defaultChannel: string;

  constructor(defaultChannel: string = '#general') {
    this.defaultChannel = defaultChannel;
  }

  async sendMessage(message: SlackMessage): Promise<void> {
    if (!process.env.SLACK_API_KEY) {
      console.warn('Slack message not sent: SLACK_API_KEY not configured');
      return;
    }

    try {
      const result = await slack.chat.postMessage({
        channel: message.channel || this.defaultChannel,
        text: message.text,
        blocks: message.blocks,
      });
      
      if (result.ok) {
        console.log(`Slack message sent to ${message.channel || this.defaultChannel}`);
      } else {
        console.error('Slack API error:', result.error);
      }
    } catch (error: any) {
      console.error('Failed to send Slack message:', error);
      
      // Handle rate limiting
      if (error.code === 'slack_webapi_rate_limited') {
        console.log(`Rate limited. Retry after ${error.retryAfter} seconds`);
        // In production, implement retry with exponential backoff
      }
    }
  }

  async sendSubscriptionNotification(user: UserInfo, plan: string, action: 'subscribed' | 'cancelled'): Promise<void> {
    const userName = user.firstName && user.lastName 
      ? `${user.firstName} ${user.lastName}` 
      : user.email;

    const emoji = action === 'subscribed' ? '🎉' : '😞';
    const actionText = action === 'subscribed' ? 'subscribed to' : 'cancelled';
    
    const blocks = [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `${emoji} *New Subscription ${action === 'subscribed' ? 'Alert' : 'Cancellation'}*`
        }
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*User:*\n${userName}`
          },
          {
            type: 'mrkdwn',
            text: `*Plan:*\n${plan.charAt(0).toUpperCase() + plan.slice(1)}`
          },
          {
            type: 'mrkdwn',
            text: `*Action:*\n${actionText}`
          },
          {
            type: 'mrkdwn',
            text: `*Time:*\n${new Date().toLocaleString()}`
          }
        ]
      }
    ];

    await this.sendMessage({
      channel: this.defaultChannel,
      text: `${emoji} User ${userName} ${actionText} ${plan} plan`,
      blocks
    });
  }

  async sendCompressionAlert(user: UserInfo, jobsCompleted: number, sizeSaved: number): Promise<void> {
    const userName = user.firstName && user.lastName 
      ? `${user.firstName} ${user.lastName}` 
      : user.email;

    const blocks = [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `✅ *Compression Job Completed*`
        }
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*User:*\n${userName}`
          },
          {
            type: 'mrkdwn',
            text: `*Files Processed:*\n${jobsCompleted}`
          },
          {
            type: 'mrkdwn',
            text: `*Space Saved:*\n${this.formatBytes(sizeSaved)}`
          },
          {
            type: 'mrkdwn',
            text: `*Time:*\n${new Date().toLocaleString()}`
          }
        ]
      }
    ];

    await this.sendMessage({
      channel: this.defaultChannel,
      text: `✅ ${userName} completed compression job - ${jobsCompleted} files, ${this.formatBytes(sizeSaved)} saved`,
      blocks
    });
  }

  async sendErrorNotification(error: string, context?: string): Promise<void> {
    const blocks = [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `🚨 *System Error Alert*`
        }
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Error:*\n\`\`\`${error}\`\`\``
          },
          {
            type: 'mrkdwn',
            text: `*Context:*\n${context || 'Not provided'}`
          },
          {
            type: 'mrkdwn',
            text: `*Time:*\n${new Date().toLocaleString()}`
          }
        ]
      }
    ];

    await this.sendMessage({
      channel: this.defaultChannel,
      text: `🚨 System error: ${error}`,
      blocks
    });
  }

  async sendDailyReport(stats: CompressionStats & { activeUsers: number }): Promise<void> {
    const compressionRatio = stats.totalOriginalSize > 0 
      ? Math.round(((stats.totalOriginalSize - stats.totalCompressedSize) / stats.totalOriginalSize) * 100)
      : 0;

    const blocks = [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `📊 *Daily Usage Report - ${new Date().toLocaleDateString()}*`
        }
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Active Users:*\n${stats.activeUsers}`
          },
          {
            type: 'mrkdwn',
            text: `*Images Processed:*\n${stats.totalJobs}`
          },
          {
            type: 'mrkdwn',
            text: `*Total Space Saved:*\n${this.formatBytes(stats.totalSizeSaved)}`
          },
          {
            type: 'mrkdwn',
            text: `*Compression Ratio:*\n${compressionRatio}%`
          }
        ]
      }
    ];

    await this.sendMessage({
      channel: this.defaultChannel,
      text: `📊 Daily report: ${stats.activeUsers} users, ${stats.totalJobs} images processed, ${this.formatBytes(stats.totalSizeSaved)} saved`,
      blocks
    });
  }

  async sendWeeklyReport(stats: CompressionStats & { activeUsers: number, newSubscriptions: number }): Promise<void> {
    const compressionRatio = stats.totalOriginalSize > 0 
      ? Math.round(((stats.totalOriginalSize - stats.totalCompressedSize) / stats.totalOriginalSize) * 100)
      : 0;

    const blocks = [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `📈 *Weekly Usage Report - Week of ${new Date().toLocaleDateString()}*`
        }
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Active Users:*\n${stats.activeUsers}`
          },
          {
            type: 'mrkdwn',
            text: `*New Subscriptions:*\n${stats.newSubscriptions}`
          },
          {
            type: 'mrkdwn',
            text: `*Images Processed:*\n${stats.totalJobs}`
          },
          {
            type: 'mrkdwn',
            text: `*Total Space Saved:*\n${this.formatBytes(stats.totalSizeSaved)}`
          },
          {
            type: 'mrkdwn',
            text: `*Avg Compression:*\n${compressionRatio}%`
          }
        ]
      }
    ];

    await this.sendMessage({
      channel: this.defaultChannel,
      text: `📈 Weekly report: ${stats.activeUsers} users, ${stats.newSubscriptions} new subscriptions, ${stats.totalJobs} images processed`,
      blocks
    });
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

// Export singleton instance
export const slackService = new SlackService(process.env.SLACK_DEFAULT_CHANNEL || '#general');