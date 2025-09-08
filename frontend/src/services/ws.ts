/**
 * WebSocket service for real-time updates
 */

// WebSocket endpoint
const WS_URL = 'ws://localhost:3000/api/v1/ws';

// Message types
export type WSSubscribeMessage = {
  type: 'subscribe';
  payload: {
    gateId: string;
  };
};

export type WSUnsubscribeMessage = {
  type: 'unsubscribe';
  payload: {
    gateId: string;
  };
};

export type WSZoneUpdateMessage = {
  type: 'zone-update';
  payload: any; // Zone object
};

export type WSAdminUpdateMessage = {
  type: 'admin-update';
  payload: {
    adminId: string;
    action: string;
    targetType: string;
    targetId: string;
    details?: any;
    timestamp: string;
  };
};

export type WSMessage = 
  | WSSubscribeMessage 
  | WSUnsubscribeMessage 
  | WSZoneUpdateMessage 
  | WSAdminUpdateMessage;

// WebSocket connection status
export enum ConnectionStatus {
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  DISCONNECTED = 'disconnected',
  RECONNECTING = 'reconnecting',
}

// WebSocket client class
export class WebSocketClient {
  private ws: WebSocket | null = null;
  private status: ConnectionStatus = ConnectionStatus.DISCONNECTED;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private messageHandlers: ((message: WSMessage) => void)[] = [];
  private statusHandlers: ((status: ConnectionStatus) => void)[] = [];

  // Connect to WebSocket server
  connect(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.setStatus(ConnectionStatus.CONNECTING);
    
    try {
      this.ws = new WebSocket(WS_URL);
      
      this.ws.onopen = this.handleOpen.bind(this);
      this.ws.onclose = this.handleClose.bind(this);
      this.ws.onerror = this.handleError.bind(this);
      this.ws.onmessage = this.handleMessage.bind(this);
    } catch (error) {
      console.error('WebSocket connection error:', error);
      this.handleError(error as Event);
    }
  }

  // Disconnect from WebSocket server
  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    
    this.setStatus(ConnectionStatus.DISCONNECTED);
    this.reconnectAttempts = 0;
  }

  // Send message to WebSocket server
  send(message: WSSubscribeMessage | WSUnsubscribeMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.error('WebSocket not connected. Cannot send message.');
    }
  }

  // Subscribe to gate updates
  subscribeToGate(gateId: string): void {
    this.send({
      type: 'subscribe',
      payload: { gateId }
    });
  }

  // Unsubscribe from gate updates
  unsubscribeFromGate(gateId: string): void {
    this.send({
      type: 'unsubscribe',
      payload: { gateId }
    });
  }

  // Add message handler
  onMessage(handler: (message: WSMessage) => void): () => void {
    this.messageHandlers.push(handler);
    return () => {
      this.messageHandlers = this.messageHandlers.filter(h => h !== handler);
    };
  }

  // Add status handler
  onStatusChange(handler: (status: ConnectionStatus) => void): () => void {
    this.statusHandlers.push(handler);
    handler(this.status); // Immediately call with current status
    return () => {
      this.statusHandlers = this.statusHandlers.filter(h => h !== handler);
    };
  }

  // Get current connection status
  getStatus(): ConnectionStatus {
    return this.status;
  }

  // Handle WebSocket open event
  private handleOpen(): void {
    this.reconnectAttempts = 0;
    this.setStatus(ConnectionStatus.CONNECTED);
    console.log('WebSocket connected');
  }

  // Handle WebSocket close event
  private handleClose(event: CloseEvent): void {
    console.log('WebSocket closed:', event.code, event.reason);
    this.attemptReconnect();
  }

  // Handle WebSocket error event
  private handleError(event: Event): void {
    console.error('WebSocket error:', event);
    this.attemptReconnect();
  }

  // Handle WebSocket message event
  private handleMessage(event: MessageEvent): void {
    try {
      const message = JSON.parse(event.data) as WSMessage;
      this.messageHandlers.forEach(handler => handler(message));
    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  }

  // Attempt to reconnect to WebSocket server
  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.setStatus(ConnectionStatus.DISCONNECTED);
      console.error('Max reconnect attempts reached. Giving up.');
      return;
    }

    this.setStatus(ConnectionStatus.RECONNECTING);
    this.reconnectAttempts++;
    
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
    
    this.reconnectTimeout = setTimeout(() => {
      this.connect();
    }, delay);
  }

  // Set connection status and notify handlers
  private setStatus(status: ConnectionStatus): void {
    this.status = status;
    this.statusHandlers.forEach(handler => handler(status));
  }
}

// Create singleton instance
export const wsClient = new WebSocketClient();

// Hook for React components
export function useWebSocket() {
  return wsClient;
}