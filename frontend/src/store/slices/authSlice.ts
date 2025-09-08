import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { apiClient, LoginRequest, LoginResponse } from '@/services/api';
import { RootState } from '../store';

// Define the auth state interface
interface AuthState {
  user: {
    id: string;
    username: string;
    role: 'admin' | 'employee';
  } | null;
  token: string | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

// Initialize the auth state from localStorage if available
const getInitialState = (): AuthState => {
  if (typeof window === 'undefined') {
    return {
      user: null,
      token: null,
      status: 'idle',
      error: null,
    };
  }

  const token = localStorage.getItem('auth_token');
  const userJson = localStorage.getItem('auth_user');
  
  return {
    user: userJson ? JSON.parse(userJson) : null,
    token,
    status: 'idle',
    error: null,
  };
};

// Create async thunk for login
export const login = createAsyncThunk<
  LoginResponse,
  LoginRequest,
  { rejectValue: string }
>('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const response = await apiClient.login(credentials);
    // Store user in localStorage
    localStorage.setItem('auth_user', JSON.stringify(response.user));
    return response;
  } catch (error) {
    return rejectWithValue((error as Error).message);
  }
});

// Create auth slice
const authSlice = createSlice({
  name: 'auth',
  initialState: getInitialState(),
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.status = 'idle';
      state.error = null;
      
      // Clear localStorage
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      
      // Clear token from API client
      apiClient.clearToken();
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action: PayloadAction<LoginResponse>) => {
        state.status = 'succeeded';
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Failed to login';
      });
  },
});

// Export actions and reducer
export const { logout, clearError } = authSlice.actions;

// Export selectors
export const selectAuth = (state: RootState) => state.auth;
export const selectUser = (state: RootState) => state.auth.user;
export const selectIsAuthenticated = (state: RootState) => !!state.auth.token;
export const selectIsAdmin = (state: RootState) => state.auth.user?.role === 'admin';
export const selectIsEmployee = (state: RootState) => state.auth.user?.role === 'employee';

export default authSlice.reducer;