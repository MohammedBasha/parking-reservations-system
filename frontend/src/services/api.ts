/**
 * API service for HTTP requests
 */

import { QueryClient } from '@tanstack/react-query';

// API base URL
const API_BASE_URL = 'http://localhost:3000/api/v1';

// Types
export interface Gate {
  id: string;
  name: string;
  zoneIds: string[];
  location: string;
}

export interface Zone {
  id: string;
  name: string;
  categoryId: string;
  gateIds: string[];
  totalSlots: number;
  occupied: number;
  free: number;
  reserved: number;
  availableForVisitors: number;
  availableForSubscribers: number;
  rateNormal: number;
  rateSpecial: number;
  open: boolean;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  rateNormal: number;
  rateSpecial: number;
}

export interface Subscription {
  id: string;
  userName: string;
  active: boolean;
  category: string;
  cars: {
    plate: string;
    brand: string;
    model: string;
    color: string;
  }[];
  startsAt: string;
  expiresAt: string;
  currentCheckins: {
    ticketId: string;
    zoneId: string;
    checkinAt: string;
  }[];
}

export interface Ticket {
  id: string;
  type: 'visitor' | 'subscriber';
  zoneId: string;
  gateId: string;
  checkinAt: string;
  checkoutAt: string | null;
}

export interface CheckinRequest {
  gateId: string;
  zoneId: string;
  type: 'visitor' | 'subscriber';
  subscriptionId?: string;
}

export interface CheckinResponse {
  ticket: Ticket;
  zoneState: Zone;
}

export interface CheckoutRequest {
  ticketId: string;
  forceConvertToVisitor?: boolean;
}

export interface CheckoutResponse {
  ticketId: string;
  checkinAt: string;
  checkoutAt: string;
  durationHours: number;
  breakdown: {
    from: string;
    to: string;
    hours: number;
    rateMode: 'normal' | 'special';
    rate: number;
    amount: number;
  }[];
  amount: number;
  zoneState: Zone;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  user: {
    id: string;
    username: string;
    role: 'admin' | 'employee';
  };
  token: string;
}

export interface ParkingStateReport {
  zoneId: string;
  name: string;
  totalSlots: number;
  occupied: number;
  free: number;
  reserved: number;
  availableForVisitors: number;
  availableForSubscribers: number;
  subscriberCount: number;
  open: boolean;
}

export interface RushHour {
  id: string;
  weekDay: number;
  from: string;
  to: string;
}

export interface Vacation {
  id: string;
  name: string;
  from: string;
  to: string;
}

// API client class
class ApiClient {
  private token: string | null = null;

  // Set authentication token
  setToken(token: string): void {
    this.token = token;
    localStorage.setItem('auth_token', token);
  }

  // Get authentication token
  getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('auth_token');
    }
    return this.token;
  }

  // Clear authentication token
  clearToken(): void {
    this.token = null;
    localStorage.removeItem('auth_token');
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  // Create headers for requests
  private createHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }

  // Generic fetch method
  private async fetch<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers = this.createHeaders();

    const response = await fetch(url, {
      ...options,
      headers: {
        ...headers,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || `API error: ${response.status} ${response.statusText}`
      );
    }

    return response.json();
  }

  // Authentication
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const response = await this.fetch<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    
    this.setToken(response.token);
    return response;
  }

  // Master data
  async getGates(): Promise<Gate[]> {
    return this.fetch<Gate[]>('/master/gates');
  }

  async getZonesByGate(gateId: string): Promise<Zone[]> {
    return this.fetch<Zone[]>(`/master/zones?gateId=${gateId}`);
  }

  async getCategories(): Promise<Category[]> {
    return this.fetch<Category[]>('/master/categories');
  }

  // Subscriptions
  async getSubscription(id: string): Promise<Subscription> {
    return this.fetch<Subscription>(`/subscriptions/${id}`);
  }

  async getAdminSubscriptions(): Promise<Subscription[]> {
    return this.fetch<Subscription[]>('/admin/subscriptions');
  }

  // Tickets
  async checkin(request: CheckinRequest): Promise<CheckinResponse> {
    return this.fetch<CheckinResponse>('/tickets/checkin', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async checkout(request: CheckoutRequest): Promise<CheckoutResponse> {
    return this.fetch<CheckoutResponse>('/tickets/checkout', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async getTicket(id: string): Promise<Ticket> {
    return this.fetch<Ticket>(`/tickets/${id}`);
  }

  // Admin
  async getParkingStateReport(): Promise<ParkingStateReport[]> {
    return this.fetch<ParkingStateReport[]>('/admin/reports/parking-state');
  }

  async updateCategoryRates(
    id: string,
    rates: { rateNormal?: number; rateSpecial?: number; name?: string; description?: string }
  ): Promise<Category> {
    return this.fetch<Category>(`/admin/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(rates),
    });
  }

  async updateZoneOpenStatus(id: string, open: boolean): Promise<{ zoneId: string; open: boolean }> {
    return this.fetch<{ zoneId: string; open: boolean }>(`/admin/zones/${id}/open`, {
      method: 'PUT',
      body: JSON.stringify({ open }),
    });
  }

  async addRushHour(rushHour: { weekDay: number; from: string; to: string }): Promise<RushHour> {
    return this.fetch<RushHour>('/admin/rush-hours', {
      method: 'POST',
      body: JSON.stringify(rushHour),
    });
  }

  async addVacation(vacation: { name: string; from: string; to: string }): Promise<Vacation> {
    return this.fetch<Vacation>('/admin/vacations', {
      method: 'POST',
      body: JSON.stringify(vacation),
    });
  }
}

// Create singleton instance
export const apiClient = new ApiClient();

// React Query keys
export const queryKeys = {
  gates: 'gates',
  zones: (gateId: string) => ['zones', gateId],
  categories: 'categories',
  subscription: (id: string) => ['subscription', id],
  adminSubscriptions: 'adminSubscriptions',
  ticket: (id: string) => ['ticket', id],
  parkingState: 'parkingState',
};

// Initialize React Query client
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});