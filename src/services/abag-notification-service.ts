// ABAG Real-time Notification Service
// Monitors significant price movements and market events

import { ABAGCryptoData } from './abag-api-service';

export interface NotificationAlert {
  id: string;
  type: 'price_spike' | 'price_drop' | 'volume_surge' | 'new_high' | 'new_low' | 'technical_signal';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  crypto: {
    symbol: string;
    name: string;
    price: number;
    change: number;
  };
  timestamp: Date;
  read: boolean;
}

export interface NotificationSettings {
  priceChangeThreshold: number; // Percentage change to trigger alert
  volumeSurgeMultiplier: number; // Volume multiplier to trigger alert
  enableBrowserNotifications: boolean;
  enableSoundAlerts: boolean;
  watchedCoins: string[]; // Specific coins to monitor
}

export class ABAGNotificationService {
  private alerts: NotificationAlert[] = [];
  private previousData: Map<string, ABAGCryptoData> = new Map();
  private settings: NotificationSettings = {
    priceChangeThreshold: 5.0, // 5% change
    volumeSurgeMultiplier: 2.0, // 2x normal volume
    enableBrowserNotifications: true,
    enableSoundAlerts: false,
    watchedCoins: ['BTC', 'ETH', 'SOL', 'XRP', 'ADA'] // Default watched coins
  };
  private alertCallbacks: ((alert: NotificationAlert) => void)[] = [];

  constructor() {
    this.requestNotificationPermission();
  }

  private async requestNotificationPermission(): Promise<void> {
    if ('Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch (error) {
        console.warn('[ABAG Notifications] Permission request failed:', error);
      }
    }
  }

  updateSettings(newSettings: Partial<NotificationSettings>): void {
    this.settings = { ...this.settings, ...newSettings };
    console.log('[ABAG Notifications] Settings updated:', this.settings);
  }

  getSettings(): NotificationSettings {
    return { ...this.settings };
  }

  processMarketData(cryptoData: ABAGCryptoData[]): void {
    const newAlerts: NotificationAlert[] = [];

    cryptoData.forEach(crypto => {
      const previous = this.previousData.get(crypto.symbol);
      
      if (previous) {
        // Check for significant price changes
        const priceChangeAlerts = this.checkPriceChanges(crypto, previous);
        newAlerts.push(...priceChangeAlerts);

        // Check for volume surges
        const volumeAlerts = this.checkVolumeSurges(crypto, previous);
        newAlerts.push(...volumeAlerts);

        // Check for new highs/lows
        const extremeAlerts = this.checkExtremes(crypto, previous);
        newAlerts.push(...extremeAlerts);

        // Check technical signals
        const technicalAlerts = this.checkTechnicalSignals(crypto, previous);
        newAlerts.push(...technicalAlerts);
      }

      // Update previous data
      this.previousData.set(crypto.symbol, { ...crypto });
    });

    // Process new alerts
    newAlerts.forEach(alert => {
      this.addAlert(alert);
    });
  }

  private checkPriceChanges(current: ABAGCryptoData, previous: ABAGCryptoData): NotificationAlert[] {
    const alerts: NotificationAlert[] = [];
    
    // Calculate price change since last update
    const priceChange = ((current.price - previous.price) / previous.price) * 100;
    
    if (Math.abs(priceChange) >= this.settings.priceChangeThreshold) {
      const isSpike = priceChange > 0;
      const severity = Math.abs(priceChange) > 10 ? 'high' : 
                      Math.abs(priceChange) > 7 ? 'medium' : 'low';

      // Only alert for watched coins or major movements
      if (this.settings.watchedCoins.includes(current.symbol) || Math.abs(priceChange) > 8) {
        alerts.push({
          id: `price_${current.symbol}_${Date.now()}`,
          type: isSpike ? 'price_spike' : 'price_drop',
          severity: severity as 'low' | 'medium' | 'high',
          title: `${current.symbol} ${isSpike ? 'Surge' : 'Drop'}`,
          message: `${current.name} ${isSpike ? 'surged' : 'dropped'} ${Math.abs(priceChange).toFixed(2)}% to $${current.price.toFixed(4)}`,
          crypto: {
            symbol: current.symbol,
            name: current.name,
            price: current.price,
            change: priceChange
          },
          timestamp: new Date(),
          read: false
        });
      }
    }

    return alerts;
  }

  private checkVolumeSurges(current: ABAGCryptoData, previous: ABAGCryptoData): NotificationAlert[] {
    const alerts: NotificationAlert[] = [];
    
    // Check if volume increased significantly
    if (previous.volume24h > 0) {
      const volumeIncrease = current.volume24h / previous.volume24h;
      
      if (volumeIncrease >= this.settings.volumeSurgeMultiplier) {
        alerts.push({
          id: `volume_${current.symbol}_${Date.now()}`,
          type: 'volume_surge',
          severity: volumeIncrease > 3 ? 'high' : 'medium',
          title: `${current.symbol} Volume Surge`,
          message: `${current.name} trading volume increased ${volumeIncrease.toFixed(1)}x to $${(current.volume24h / 1e9).toFixed(2)}B`,
          crypto: {
            symbol: current.symbol,
            name: current.name,
            price: current.price,
            change: current.change24h
          },
          timestamp: new Date(),
          read: false
        });
      }
    }

    return alerts;
  }

  private checkExtremes(current: ABAGCryptoData, previous: ABAGCryptoData): NotificationAlert[] {
    const alerts: NotificationAlert[] = [];
    
    // Check for new 24h highs (simplified)
    if (current.change24h > 15 && this.settings.watchedCoins.includes(current.symbol)) {
      alerts.push({
        id: `high_${current.symbol}_${Date.now()}`,
        type: 'new_high',
        severity: 'medium',
        title: `${current.symbol} New High`,
        message: `${current.name} reached new high with +${current.change24h.toFixed(2)}% gain`,
        crypto: {
          symbol: current.symbol,
          name: current.name,
          price: current.price,
          change: current.change24h
        },
        timestamp: new Date(),
        read: false
      });
    }

    return alerts;
  }

  private checkTechnicalSignals(current: ABAGCryptoData, previous: ABAGCryptoData): NotificationAlert[] {
    const alerts: NotificationAlert[] = [];
    
    // Check for technical indicator changes
    const currentTech = current.technicalIndicators;
    const previousTech = previous.technicalIndicators;
    
    if (currentTech && previousTech) {
      // Trend change detection
      if (currentTech.trend !== previousTech.trend && this.settings.watchedCoins.includes(current.symbol)) {
        alerts.push({
          id: `technical_${current.symbol}_${Date.now()}`,
          type: 'technical_signal',
          severity: 'low',
          title: `${current.symbol} Trend Change`,
          message: `${current.name} trend changed from ${previousTech.trend} to ${currentTech.trend}`,
          crypto: {
            symbol: current.symbol,
            name: current.name,
            price: current.price,
            change: current.change24h
          },
          timestamp: new Date(),
          read: false
        });
      }
    }

    return alerts;
  }

  private addAlert(alert: NotificationAlert): void {
    this.alerts.unshift(alert); // Add to beginning
    
    // Limit to 100 alerts
    if (this.alerts.length > 100) {
      this.alerts = this.alerts.slice(0, 100);
    }

    // Trigger callbacks
    this.alertCallbacks.forEach(callback => {
      try {
        callback(alert);
      } catch (error) {
        console.error('[ABAG Notifications] Callback error:', error);
      }
    });

    // Show browser notification
    if (this.settings.enableBrowserNotifications && alert.severity !== 'low') {
      this.showBrowserNotification(alert);
    }

    // Play sound alert
    if (this.settings.enableSoundAlerts && alert.severity === 'high') {
      this.playAlertSound();
    }

    console.log(`[ABAG Notifications] New ${alert.type} alert for ${alert.crypto.symbol}:`, alert.message);
  }

  private showBrowserNotification(alert: NotificationAlert): void {
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        const notification = new Notification(alert.title, {
          body: alert.message,
          icon: '/favicon.ico',
          tag: `abag_${alert.crypto.symbol}`, // Prevent duplicate notifications
          requireInteraction: alert.severity === 'critical'
        });

        // Auto-close after 5 seconds (except critical)
        if (alert.severity !== 'critical') {
          setTimeout(() => notification.close(), 5000);
        }
      } catch (error) {
        console.error('[ABAG Notifications] Browser notification failed:', error);
      }
    }
  }

  private playAlertSound(): void {
    try {
      // Simple beep sound using Web Audio API
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      console.warn('[ABAG Notifications] Sound alert failed:', error);
    }
  }

  // Public methods for UI integration
  getAlerts(): NotificationAlert[] {
    return [...this.alerts];
  }

  getUnreadAlerts(): NotificationAlert[] {
    return this.alerts.filter(alert => !alert.read);
  }

  markAsRead(alertId: string): void {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.read = true;
    }
  }

  markAllAsRead(): void {
    this.alerts.forEach(alert => alert.read = true);
  }

  clearAlerts(): void {
    this.alerts = [];
  }

  onAlert(callback: (alert: NotificationAlert) => void): () => void {
    this.alertCallbacks.push(callback);
    
    // Return unsubscribe function
    return () => {
      const index = this.alertCallbacks.indexOf(callback);
      if (index !== -1) {
        this.alertCallbacks.splice(index, 1);
      }
    };
  }

  addWatchedCoin(symbol: string): void {
    if (!this.settings.watchedCoins.includes(symbol.toUpperCase())) {
      this.settings.watchedCoins.push(symbol.toUpperCase());
    }
  }

  removeWatchedCoin(symbol: string): void {
    const index = this.settings.watchedCoins.indexOf(symbol.toUpperCase());
    if (index !== -1) {
      this.settings.watchedCoins.splice(index, 1);
    }
  }
}

export const abagNotificationService = new ABAGNotificationService();