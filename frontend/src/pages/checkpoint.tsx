import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { useMutation } from '@tanstack/react-query';
import { apiClient, Ticket, Subscription, CheckoutResponse } from '@/services/api';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { selectIsAuthenticated, selectIsEmployee, login } from '@/store/slices/authSlice';
import CheckoutPanel from '@/components/CheckoutPanel';
import { useWebSocket } from '@/services/ws';

export default function CheckpointPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isEmployee = useAppSelector(selectIsEmployee);
  const wsClient = useWebSocket();

  // State
  const [ticketId, setTicketId] = useState('');
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [checkoutData, setCheckoutData] = useState<CheckoutResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);

  // Connect to WebSocket
  useEffect(() => {
    wsClient.connect();
    return () => {
      wsClient.disconnect();
    };
  }, [wsClient]);

  // Mutations
  const checkoutMutation = useMutation(
    (params: { ticketId: string; forceConvertToVisitor?: boolean }) =>
      apiClient.checkout(params),
    {
      onSuccess: (data) => {
        setCheckoutData(data);
        setError(null);
        setShowConfirmation(false);
      },
      onError: (error) => {
        setError((error as Error).message);
      },
    }
  );

  const loginMutation = useMutation(
    (credentials: { username: string; password: string }) =>
      dispatch(login(credentials)).unwrap(),
    {
      onSuccess: () => {
        setLoginError(null);
      },
      onError: (error) => {
        setLoginError(error as string);
      },
    }
  );

  // Handle ticket ID input
  const handleTicketIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTicketId(e.target.value);
    setTicket(null);
    setSubscription(null);
    setCheckoutData(null);
    setError(null);
    setShowConfirmation(false);
  };

  // Handle login form input
  const handleLoginInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setLoginForm((prev) => ({ ...prev, [name]: value }));
    setLoginError(null);
  };

  // Handle login form submission
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginForm.username || !loginForm.password) {
      setLoginError('Please enter both username and password');
      return;
    }
    loginMutation.mutate(loginForm);
  };

  // Handle ticket lookup
  const handleLookupTicket = async () => {
    if (!ticketId) {
      setError('Please enter a ticket ID');
      return;
    }

    try {
      setError(null);
      // First, get the ticket
      const ticketData = await apiClient.getTicket(ticketId);
      setTicket(ticketData);

      // If it's a subscriber ticket, get the subscription
      if (ticketData.type === 'subscriber') {
        try {
          // We need to find the subscription that has this ticket in currentCheckins
          const subscriptions = await apiClient.getAdminSubscriptions();
          const matchingSub = subscriptions.find(sub => 
            sub.currentCheckins?.some(checkin => checkin.ticketId === ticketId)
          );
          
          if (matchingSub) {
            setSubscription(matchingSub);
          }
        } catch (subError) {
          console.error('Error fetching subscription:', subError);
        }
      }

      // Process checkout
      handleCheckout(false);
    } catch (error) {
      setError((error as Error).message);
      setTicket(null);
      setSubscription(null);
      setCheckoutData(null);
    }
  };

  // Handle checkout
  const handleCheckout = (forceConvertToVisitor: boolean = false) => {
    if (!ticketId) return;

    checkoutMutation.mutate({
      ticketId,
      forceConvertToVisitor,
    });
  };

  // Handle convert to visitor
  const handleConvertToVisitor = () => {
    setShowConfirmation(true);
  };

  // Confirm convert to visitor
  const confirmConvertToVisitor = () => {
    handleCheckout(true);
  };

  // Cancel convert to visitor
  const cancelConvertToVisitor = () => {
    setShowConfirmation(false);
  };

  // If not authenticated, show login form
  if (!isAuthenticated || !isEmployee) {
    return (
      <>
        <Head>
          <title>Employee Login - Parking Reservation System</title>
          <meta name="description" content="Employee login for checkpoint" />
        </Head>

        <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-md w-full space-y-8">
            <div>
              <h1 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
                Checkpoint Login
              </h1>
              <p className="mt-2 text-center text-sm text-gray-600">
                Please sign in with your employee credentials
              </p>
            </div>
            
            <form className="mt-8 space-y-6" onSubmit={handleLogin}>
              <div className="rounded-md shadow-sm -space-y-px">
                <div>
                  <label htmlFor="username" className="sr-only">Username</label>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    required
                    className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                    placeholder="Username"
                    value={loginForm.username}
                    onChange={handleLoginInputChange}
                  />
                </div>
                <div>
                  <label htmlFor="password" className="sr-only">Password</label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                    placeholder="Password"
                    value={loginForm.password}
                    onChange={handleLoginInputChange}
                  />
                </div>
              </div>

              {loginError && (
                <div className="text-red-500 text-sm text-center">{loginError}</div>
              )}

              <div>
                <button
                  type="submit"
                  disabled={loginMutation.isLoading}
                  className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  {loginMutation.isLoading ? 'Signing in...' : 'Sign in'}
                </button>
              </div>
              
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => router.push('/')}
                  className="text-sm text-blue-600 hover:text-blue-500"
                >
                  Return to Home
                </button>
              </div>
            </form>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>Checkpoint - Parking Reservation System</title>
        <meta name="description" content="Process checkout for parking tickets" />
      </Head>

      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-md p-4 mb-6">
          <div className="container mx-auto flex flex-col md:flex-row justify-between items-center">
            <h1 className="text-2xl font-bold">Checkpoint</h1>
            <div className="flex items-center mt-2 md:mt-0">
              <button
                onClick={() => router.push('/')}
                className="text-blue-600 hover:text-blue-800 mr-4"
              >
                Home
              </button>
              <span className="text-gray-600">
                Logged in as <span className="font-medium">{useAppSelector(state => state.auth.user?.username)}</span>
              </span>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-6">
          {/* Confirmation Modal */}
          {showConfirmation && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
                <h2 className="text-xl font-bold mb-4">Confirm Conversion</h2>
                <p className="mb-6">
                  Are you sure you want to convert this subscription ticket to a visitor ticket?
                  This will charge the standard visitor rate.
                </p>
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={cancelConvertToVisitor}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmConvertToVisitor}
                    className="btn btn-danger"
                  >
                    Convert to Visitor
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4">Scan Ticket</h2>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-grow">
                  <input
                    type="text"
                    value={ticketId}
                    onChange={handleTicketIdChange}
                    placeholder="Enter Ticket ID"
                    className="input w-full"
                  />
                  {error && (
                    <p className="text-red-500 text-sm mt-1">{error}</p>
                  )}
                </div>
                <button
                  onClick={handleLookupTicket}
                  disabled={!ticketId || checkoutMutation.isLoading}
                  className={`btn ${
                    !ticketId || checkoutMutation.isLoading
                      ? 'btn-disabled'
                      : 'btn-primary'
                  } whitespace-nowrap`}
                >
                  {checkoutMutation.isLoading ? 'Processing...' : 'Process Checkout'}
                </button>
              </div>
            </div>

            {checkoutData && (
              <CheckoutPanel
                checkoutData={checkoutData}
                subscription={subscription}
                onConvertToVisitor={handleConvertToVisitor}
                isConverting={checkoutMutation.isLoading}
              />
            )}
          </div>
        </main>
      </div>
    </>
  );
}