export interface Notification {
  channel: 'console' | 'alert' | 'log';
  title: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  type: string;
  metadata?: Record<string, any>;
  id?: string;
  timestamp?: string;
}

export class NotificationSystem {
  private static instance: NotificationSystem;

  private constructor() {}

  public static getInstance(): NotificationSystem {
    if (!NotificationSystem.instance) {
      NotificationSystem.instance = new NotificationSystem();
    }
    return NotificationSystem.instance;
  }

  public sendNotification(notification: Omit<Notification, 'id' | 'timestamp'>): Notification {
    const newNotification: Notification = {
      ...notification,
      id: `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
    };

    switch (newNotification.channel) {
      case 'console':
        this.logToConsole(newNotification);
        break;
      // Add other channels here
      default:
        console.warn(`Unknown notification channel: ${newNotification.channel}`);
    }
    return newNotification;
  }

  private logToConsole(notification: Notification): void {
    const { title, message, severity, timestamp } = notification;
    const color = {
      low: 'blue',
      medium: 'yellow',
      high: 'red',
      critical: 'magenta',
    }[severity];

    console.log(`[${timestamp}] [${severity.toUpperCase()}] ${title}: ${message}`);
  }
}

export const globalNotificationSystem = NotificationSystem.getInstance();