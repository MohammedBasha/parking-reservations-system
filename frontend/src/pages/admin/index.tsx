import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient, queryKeys, Category, ParkingStateReport } from '@/services/api';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { selectIsAuthenticated, selectIsAdmin, login } from '@/store/slices/authSlice';
import AdminReports from '@/components/AdminReports';
import { useWebSocket, WSAdminUpdateMessage } from '@/services/ws';

export default function AdminPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isAdmin = useAppSelector(selectIsAdmin);
  const wsClient = useWebSocket();

  // State
  const [activeTab, setActiveTab] = useState<'report' | 'control' | 'employees'>('report');
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState<string | null>(null);
  const [adminUpdates, setAdminUpdates] = useState<WSAdminUpdateMessage['payload'][]>([]);
  
  // Control panel state
  const [selectedZoneId, setSelectedZoneId] = useState<string>('');
  const [zoneOpenStatus, setZoneOpenStatus] = useState<boolean>(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [categoryRates, setCategoryRates] = useState({
    rateNormal: 0,
    rateSpecial: 0,
  });
  const [rushHourForm, setRushHourForm] = useState({
    weekDay: 1,
    from: '07:00',
    to: '09:00',
  });
  const [vacationForm, setVacationForm] = useState({
    name: '',
    from: '',
    to: '',
  });

  // Connect to WebSocket
  useEffect(() => {
    wsClient.connect();
    
    // Handle admin updates
    const unsubscribe = wsClient.onMessage((message) => {
      if (message.type === 'admin-update') {
        const adminUpdate = message as WSAdminUpdateMessage;
        setAdminUpdates(prev => [adminUpdate.payload, ...prev].slice(0, 10));
      }
    });

    return () => {
      unsubscribe();
      wsClient.disconnect();
    };
  }, [wsClient]);

  // Queries
  const {
    data: parkingState,
    isLoading: isLoadingParkingState,
    error: parkingStateError,
    refetch: refetchParkingState,
  } = useQuery(
    queryKeys.parkingState,
    () => apiClient.getParkingStateReport(),
    {
      enabled: isAuthenticated && isAdmin,
      refetchInterval: 30000, // Refetch every 30 seconds
    }
  );

  const {
    data: categories,
    isLoading: isLoadingCategories,
  } = useQuery(
    queryKeys.categories,
    () => apiClient.getCategories(),
    {
      enabled: isAuthenticated && isAdmin && activeTab === 'control',
    }
  );

  const {
    data: zones,
    isLoading: isLoadingZones,
  } = useQuery(
    queryKeys.zones('all'),
    () => apiClient.getZonesByGate(''),
    {
      enabled: isAuthenticated && isAdmin && activeTab === 'control',
    }
  );

  // Mutations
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

  const updateZoneOpenStatusMutation = useMutation(
    (params: { id: string; open: boolean }) =>
      apiClient.updateZoneOpenStatus(params.id, params.open),
    {
      onSuccess: () => {
        refetchParkingState();
      },
    }
  );

  const updateCategoryRatesMutation = useMutation(
    (params: { id: string; rates: { rateNormal: number; rateSpecial: number } }) =>
      apiClient.updateCategoryRates(params.id, params.rates),
    {
      onSuccess: () => {
        // Refetch categories
      },
    }
  );

  const addRushHourMutation = useMutation(
    (rushHour: { weekDay: number; from: string; to: string }) =>
      apiClient.addRushHour(rushHour),
    {
      onSuccess: () => {
        // Reset form
        setRushHourForm({
          weekDay: 1,
          from: '07:00',
          to: '09:00',
        });
      },
    }
  );

  const addVacationMutation = useMutation(
    (vacation: { name: string; from: string; to: string }) =>
      apiClient.addVacation(vacation),
    {
      onSuccess: () => {
        // Reset form
        setVacationForm({
          name: '',
          from: '',
          to: '',
        });
      },
    }
  );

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

  // Handle zone open status change
  const handleZoneOpenStatusChange = () => {
    if (!selectedZoneId) return;
    updateZoneOpenStatusMutation.mutate({
      id: selectedZoneId,
      open: zoneOpenStatus,
    });
  };

  // Handle category rates change
  const handleCategoryRatesChange = () => {
    if (!selectedCategoryId) return;
    updateCategoryRatesMutation.mutate({
      id: selectedCategoryId,
      rates: categoryRates,
    });
  };

  // Handle rush hour form submission
  const handleAddRushHour = (e: React.FormEvent) => {
    e.preventDefault();
    addRushHourMutation.mutate(rushHourForm);
  };

  // Handle vacation form submission
  const handleAddVacation = (e: React.FormEvent) => {
    e.preventDefault();
    addVacationMutation.mutate(vacationForm);
  };

  // If not authenticated, show login form
  if (!isAuthenticated || !isAdmin) {
    return (
      <>
        <Head>
          <title>Admin Login - Parking Reservation System</title>
          <meta name="description" content="Admin login for dashboard" />
        </Head>

        <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-md w-full space-y-8">
            <div>
              <h1 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
                Admin Dashboard
              </h1>
              <p className="mt-2 text-center text-sm text-gray-600">
                Please sign in with your admin credentials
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
        <title>Admin Dashboard - Parking Reservation System</title>
        <meta name="description" content="Admin dashboard for parking management" />
      </Head>

      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-md p-4 mb-6">
          <div className="container mx-auto flex flex-col md:flex-row justify-between items-center">
            <h1 className="text-2xl font-bold">Admin Dashboard</h1>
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
          <div className="flex flex-col md:flex-row gap-6">
            {/* Main content */}
            <div className="flex-grow">
              {/* Tabs */}
              <div className="flex border-b border-gray-200 mb-6">
                <button
                  className={`py-3 px-6 font-medium ${
                    activeTab === 'report'
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                  onClick={() => setActiveTab('report')}
                >
                  Parking State
                </button>
                <button
                  className={`py-3 px-6 font-medium ${
                    activeTab === 'control'
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                  onClick={() => setActiveTab('control')}
                >
                  Control Panel
                </button>
                <button
                  className={`py-3 px-6 font-medium ${
                    activeTab === 'employees'
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                  onClick={() => setActiveTab('employees')}
                >
                  Employees
                </button>
              </div>

              {/* Tab content */}
              {activeTab === 'report' && (
                <AdminReports
                  parkingState={parkingState || []}
                  isLoading={isLoadingParkingState}
                  error={parkingStateError as Error}
                />
              )}

              {activeTab === 'control' && (
                <div className="space-y-8">
                  {/* Zone Control */}
                  <div className="bg-white rounded-lg shadow-sm p-6">
                    <h2 className="text-xl font-semibold mb-4">Zone Control</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Select Zone
                        </label>
                        <select
                          value={selectedZoneId}
                          onChange={(e) => {
                            setSelectedZoneId(e.target.value);
                            const zone = zones?.find(z => z.id === e.target.value);
                            if (zone) {
                              setZoneOpenStatus(zone.open);
                            }
                          }}
                          className="input w-full"
                        >
                          <option value="">Select a zone</option>
                          {zones?.map((zone) => (
                            <option key={zone.id} value={zone.id}>
                              {zone.name} ({zone.open ? 'Open' : 'Closed'})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Status
                        </label>
                        <div className="flex items-center space-x-4">
                          <label className="inline-flex items-center">
                            <input
                              type="radio"
                              className="form-radio"
                              checked={zoneOpenStatus}
                              onChange={() => setZoneOpenStatus(true)}
                              disabled={!selectedZoneId}
                            />
                            <span className="ml-2">Open</span>
                          </label>
                          <label className="inline-flex items-center">
                            <input
                              type="radio"
                              className="form-radio"
                              checked={!zoneOpenStatus}
                              onChange={() => setZoneOpenStatus(false)}
                              disabled={!selectedZoneId}
                            />
                            <span className="ml-2">Closed</span>
                          </label>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4">
                      <button
                        onClick={handleZoneOpenStatusChange}
                        disabled={!selectedZoneId || updateZoneOpenStatusMutation.isLoading}
                        className="btn btn-primary"
                      >
                        {updateZoneOpenStatusMutation.isLoading ? 'Updating...' : 'Update Zone Status'}
                      </button>
                    </div>
                  </div>

                  {/* Category Rates */}
                  <div className="bg-white rounded-lg shadow-sm p-6">
                    <h2 className="text-xl font-semibold mb-4">Category Rates</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Select Category
                        </label>
                        <select
                          value={selectedCategoryId}
                          onChange={(e) => {
                            setSelectedCategoryId(e.target.value);
                            const category = categories?.find(c => c.id === e.target.value);
                            if (category) {
                              setCategoryRates({
                                rateNormal: category.rateNormal,
                                rateSpecial: category.rateSpecial,
                              });
                            }
                          }}
                          className="input w-full"
                        >
                          <option value="">Select a category</option>
                          {categories?.map((category) => (
                            <option key={category.id} value={category.id}>
                              {category.name} (Normal: ${category.rateNormal}, Special: ${category.rateSpecial})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Normal Rate ($/hour)
                        </label>
                        <input
                          type="number"
                          value={categoryRates.rateNormal}
                          onChange={(e) => setCategoryRates(prev => ({ ...prev, rateNormal: parseFloat(e.target.value) }))}
                          min="0"
                          step="0.5"
                          className="input w-full"
                          disabled={!selectedCategoryId}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Special Rate ($/hour)
                        </label>
                        <input
                          type="number"
                          value={categoryRates.rateSpecial}
                          onChange={(e) => setCategoryRates(prev => ({ ...prev, rateSpecial: parseFloat(e.target.value) }))}
                          min="0"
                          step="0.5"
                          className="input w-full"
                          disabled={!selectedCategoryId}
                        />
                      </div>
                    </div>
                    <div className="mt-4">
                      <button
                        onClick={handleCategoryRatesChange}
                        disabled={!selectedCategoryId || updateCategoryRatesMutation.isLoading}
                        className="btn btn-primary"
                      >
                        {updateCategoryRatesMutation.isLoading ? 'Updating...' : 'Update Rates'}
                      </button>
                    </div>
                  </div>

                  {/* Rush Hours & Vacations */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Rush Hours */}
                    <div className="bg-white rounded-lg shadow-sm p-6">
                      <h2 className="text-xl font-semibold mb-4">Add Rush Hour</h2>
                      <form onSubmit={handleAddRushHour}>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Day of Week
                            </label>
                            <select
                              value={rushHourForm.weekDay}
                              onChange={(e) => setRushHourForm(prev => ({ ...prev, weekDay: parseInt(e.target.value) }))}
                              className="input w-full"
                              required
                            >
                              <option value={0}>Sunday</option>
                              <option value={1}>Monday</option>
                              <option value={2}>Tuesday</option>
                              <option value={3}>Wednesday</option>
                              <option value={4}>Thursday</option>
                              <option value={5}>Friday</option>
                              <option value={6}>Saturday</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              From (HH:MM)
                            </label>
                            <input
                              type="time"
                              value={rushHourForm.from}
                              onChange={(e) => setRushHourForm(prev => ({ ...prev, from: e.target.value }))}
                              className="input w-full"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              To (HH:MM)
                            </label>
                            <input
                              type="time"
                              value={rushHourForm.to}
                              onChange={(e) => setRushHourForm(prev => ({ ...prev, to: e.target.value }))}
                              className="input w-full"
                              required
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={addRushHourMutation.isLoading}
                            className="btn btn-primary w-full"
                          >
                            {addRushHourMutation.isLoading ? 'Adding...' : 'Add Rush Hour'}
                          </button>
                        </div>
                      </form>
                    </div>

                    {/* Vacations */}
                    <div className="bg-white rounded-lg shadow-sm p-6">
                      <h2 className="text-xl font-semibold mb-4">Add Vacation</h2>
                      <form onSubmit={handleAddVacation}>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Name
                            </label>
                            <input
                              type="text"
                              value={vacationForm.name}
                              onChange={(e) => setVacationForm(prev => ({ ...prev, name: e.target.value }))}
                              className="input w-full"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              From (YYYY-MM-DD)
                            </label>
                            <input
                              type="date"
                              value={vacationForm.from}
                              onChange={(e) => setVacationForm(prev => ({ ...prev, from: e.target.value }))}
                              className="input w-full"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              To (YYYY-MM-DD)
                            </label>
                            <input
                              type="date"
                              value={vacationForm.to}
                              onChange={(e) => setVacationForm(prev => ({ ...prev, to: e.target.value }))}
                              className="input w-full"
                              required
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={addVacationMutation.isLoading}
                            className="btn btn-primary w-full"
                          >
                            {addVacationMutation.isLoading ? 'Adding...' : 'Add Vacation'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'employees' && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-xl font-semibold mb-4">Employee Management</h2>
                  <p className="text-gray-600">
                    Employee management functionality would be implemented here.
                  </p>
                </div>
              )}
            </div>

            {/* Sidebar - Admin Updates */}
            <div className="w-full md:w-80 flex-shrink-0">
              <div className="bg-white rounded-lg shadow-sm p-4">
                <h2 className="text-lg font-semibold mb-3">Recent Updates</h2>
                {adminUpdates.length === 0 ? (
                  <p className="text-gray-500 text-sm">No recent updates</p>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {adminUpdates.map((update, index) => (
                      <div key={index} className="border-b pb-2 last:border-b-0">
                        <div className="flex justify-between items-start">
                          <span className="text-xs text-gray-500">
                            {new Date(update.timestamp).toLocaleTimeString()}
                          </span>
                          <span className="text-xs font-medium text-blue-600">
                            {update.adminId}
                          </span>
                        </div>
                        <p className="text-sm font-medium">
                          {update.action.replace(/-/g, ' ')}
                        </p>
                        <p className="text-xs text-gray-600">
                          {update.targetType}: {update.targetId}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}