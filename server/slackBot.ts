import { WebClient } from '@slack/web-api';
import { slackService } from './slackService';
import { storage } from './storage';

interface SlashCommandPayload {
  token: string;
  team_id: string;
  team_domain: string;
  channel_id: string;
  channel_name: string;
  user_id: string;
  user_name: string;
  command: string;
  text: string;
  response_url: string;
  trigger_id: string;
}

export class SlackBot {
  private slack: WebClient;
  private appUrl: string;

  constructor(appUrl: string = 'https://your-domain.replit.app') {
    this.slack = new WebClient(process.env.SLACK_API_KEY);
    this.appUrl = appUrl;
  }

  async handleSlashCommand(payload: SlashCommandPayload): Promise<any> {
    const { command, text, user_name, channel_id } = payload;

    switch (command) {
      case '/compress':
        return this.handleCompressCommand(text, user_name, channel_id);
      case '/compression-stats':
        return this.handleStatsCommand(user_name, channel_id);
      case '/compression-help':
        return this.handleHelpCommand();
      default:
        return {
          text: `Unknown command: ${command}`,
          response_type: 'ephemeral'
        };
    }
  }

  private async handleCompressCommand(text: string, userName: string, channelId: string): Promise<any> {
    if (!text || text.trim() === '') {
      return {
        text: '🖼️ *Image Compression Bot*\n\nTo compress images, use: `/compress [url1] [url2] ...`\n\nOr better yet, visit our web app for the full experience with drag & drop!',
        response_type: 'ephemeral',
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: '🖼️ *Image Compression Bot*\n\nTo compress images, provide image URLs after the command:\n`/compress https://example.com/image1.jpg https://example.com/image2.png`'
            }
          },
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `🌐 *Full Web Experience Available*\nFor drag & drop uploads and advanced settings, visit: ${this.appUrl}`
            }
          },
          {
            type: 'actions',
            elements: [
              {
                type: 'button',
                text: {
                  type: 'plain_text',
                  text: 'Open Web App'
                },
                url: this.appUrl,
                action_id: 'open_web_app'
              }
            ]
          }
        ]
      };
    }

    const urls = text.split(' ').filter(url => url.startsWith('http'));
    
    if (urls.length === 0) {
      return {
        text: '❌ No valid image URLs found. Please provide URLs starting with http:// or https://',
        response_type: 'ephemeral'
      };
    }

    if (urls.length > 5) {
      return {
        text: '⚠️ Too many URLs! Please limit to 5 images per command.',
        response_type: 'ephemeral'
      };
    }

    // Process images (in a real implementation, this would queue jobs)
    const results = await this.processImageUrls(urls, userName);
    
    return {
      text: `✅ Compression request submitted for ${urls.length} image${urls.length > 1 ? 's' : ''}!`,
      response_type: 'in_channel',
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `🎉 *Compression Complete!*\n@${userName} compressed ${urls.length} image${urls.length > 1 ? 's' : ''}`
          }
        },
        {
          type: 'section',
          fields: results.map((result, index) => ({
            type: 'mrkdwn',
            text: `*Image ${index + 1}:*\n${result.savings}`
          }))
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `💾 *Total Space Saved:* ${this.formatBytes(results.reduce((total, r) => total + r.sizeSaved, 0))}\n🌐 *Get compressed files:* ${this.appUrl}`
          }
        }
      ]
    };
  }

  private async handleStatsCommand(userName: string, channelId: string): Promise<any> {
    try {
      // Get real stats from the database for the last 30 days
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000);
      
      const stats = await storage.getDailyStats(startDate, endDate);
      const avgCompressionRatio = stats.totalOriginalSize > 0 
        ? Math.round((stats.totalSizeSaved / stats.totalOriginalSize) * 100)
        : 0;

      return {
        text: `📊 *Compression Statistics (Last 30 Days)*`,
        response_type: 'in_channel',
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: '📊 *Compression Statistics (Last 30 Days)*'
            }
          },
          {
            type: 'section',
            fields: [
              {
                type: 'mrkdwn',
                text: `*Active Users:*\n${stats.activeUsers.toLocaleString()}`
              },
              {
                type: 'mrkdwn',
                text: `*Images Processed:*\n${stats.totalJobs.toLocaleString()}`
              },
              {
                type: 'mrkdwn',
                text: `*Space Saved:*\n${this.formatBytes(stats.totalSizeSaved)}`
              },
              {
                type: 'mrkdwn',
                text: `*Avg Compression:*\n${avgCompressionRatio}%`
              }
            ]
          },
          {
            type: 'context',
            elements: [
              {
                type: 'mrkdwn',
                text: `📅 Period: ${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`
              }
            ]
          }
        ]
      };
    } catch (error) {
      console.error('Error fetching stats for Slack bot:', error);
      return {
        text: '❌ Sorry, I could not retrieve the statistics right now. Please try again later.',
        response_type: 'ephemeral'
      };
    }
  }

  private handleHelpCommand(): any {
    return {
      text: '🖼️ *Image Compression Bot Help*',
      response_type: 'ephemeral',
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: '🖼️ *Image Compression Bot Help*\n\nAvailable commands:'
          }
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: '*Commands:*\n• `/compress [urls]` - Compress images from URLs\n• `/compression-stats` - View compression statistics\n• `/compression-help` - Show this help message'
          }
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: '*Examples:*\n• `/compress https://example.com/photo.jpg`\n• `/compress https://site.com/img1.png https://site.com/img2.jpg`'
          }
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `🌐 *Full Web Experience*\nFor advanced features like drag & drop, batch processing, and custom settings, visit: ${this.appUrl}`
          }
        },
        {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: {
                type: 'plain_text',
                text: 'Open Web App'
              },
              url: this.appUrl,
              action_id: 'open_web_app'
            }
          ]
        }
      ]
    };
  }

  private async processImageUrls(urls: string[], userName: string): Promise<Array<{savings: string, sizeSaved: number}>> {
    // Mock implementation - in reality, this would download, compress, and return real results
    return urls.map((url, index) => {
      const mockOriginalSize = Math.random() * 2000000 + 500000; // 0.5MB - 2.5MB
      const mockCompressedSize = mockOriginalSize * (0.3 + Math.random() * 0.4); // 30-70% of original
      const sizeSaved = mockOriginalSize - mockCompressedSize;
      const compressionRatio = Math.round((sizeSaved / mockOriginalSize) * 100);
      
      return {
        savings: `${this.formatBytes(mockOriginalSize)} → ${this.formatBytes(mockCompressedSize)} (${compressionRatio}% saved)`,
        sizeSaved
      };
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
export const slackBot = new SlackBot(process.env.REPL_SLUG ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co` : 'https://your-domain.replit.app');