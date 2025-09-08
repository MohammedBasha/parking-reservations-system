import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient, queryKeys, Zone, Gate, Subscription, CheckinResponse } from '@/services/api';
import { useWebSocket, WSZoneUpdateMessage } from '@/services/ws';
import GateHeader from '@/components/GateHeader';
import ZoneCard from '@/components/ZoneCard';
import TicketModal from '@/components/TicketModal';

export default function GatePage() {
  const router = useRouter();
  const { gateId } = router.query;
  const wsClient = useWebSocket();
  
  // State
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [visitorMode, setVisitorMode] = useState(true);
  const [subscriptionId, setSubscriptionId] = useState('');
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [subscriptionError, setSubscriptionError] = useState<string | null>(null);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [checkinResponse, setCheckinResponse] = useState<CheckinResponse | null>(null);
  const [gateOpening, setGateOpening] = useState(false);

  // Queries
  const {
    data: gate,
    isLoading: isLoadingGate,
    error: gateError,
  } = useQuery(
    [queryKeys.gates, gateId],
    () => apiClient.getGates().then(gates => gates.find(g => g.id === gateId)),
    {
      enabled: !!gateId,
      staleTime: Infinity,
    }
  );

  const {
    data: zones,
    isLoading: isLoadingZones,
    error: zonesError,
  } = useQuery(
    queryKeys.zones(gateId as string),
    () => apiClient.getZonesByGate(gateId as string),
    {
      enabled: !!gateId,
      refetchOnWindowFocus: false,
    }
  );

  // Subscription query
  const fetchSubscription = async (id: string) => {
    if (!id) return null;
    try {
      setSubscriptionError(null);
      const data = await apiClient.getSubscription(id);
      setSubscription(data);
      return data;
    } catch (error) {
      setSubscriptionError((error as Error).message);
      setSubscription(null);
      return null;
    }
  };

  // Check-in mutation
  const checkinMutation = useMutation(
    (params: { zoneId: string; type: 'visitor' | 'subscriber'; subscriptionId?: string }) =>
      apiClient.checkin({
        gateId: gateId as string,
        zoneId: params.zoneId,
        type: params.type,
        subscriptionId: params.subscriptionId,
      }),
    {
      onSuccess: (data) => {
        setCheckinResponse(data);
        setTicketModalOpen(true);
        simulateGateOpening();
      },
      onError: (error) => {
        alert(`Check-in failed: ${(error as Error).message}`);
      },
    }
  );

  // Connect to WebSocket and subscribe to gate updates
  useEffect(() => {
    if (gateId) {
      wsClient.connect();
      wsClient.subscribeToGate(gateId as string);

      // Handle zone updates
      const unsubscribe = wsClient.onMessage((message) => {
        if (message.type === 'zone-update') {
          const zoneUpdate = message as WSZoneUpdateMessage;
          // Update zone in local state
          // This will be handled by React Query's cache update
        }
      });

      return () => {
        unsubscribe();
        wsClient.unsubscribeFromGate(gateId as string);
      };
    }
  }, [gateId, wsClient]);

  // Handle zone selection
  const handleZoneSelect = (zoneId: string) => {
    setSelectedZoneId(zoneId);
  };

  // Handle tab change
  const handleTabChange = (isVisitor: boolean) => {
    setVisitorMode(isVisitor);
    setSelectedZoneId(null);
    setSubscription(null);
    setSubscriptionId('');
    setSubscriptionError(null);
  };

  // Handle subscription ID input
  const handleSubscriptionIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSubscriptionId(e.target.value);
    setSubscription(null);
    setSubscriptionError(null);
  };

  // Handle subscription verification
  const handleVerifySubscription = async () => {
    if (!subscriptionId) {
      setSubscriptionError('Please enter a subscription ID');
      return;
    }
    await fetchSubscription(subscriptionId);
  };

  // Handle check-in
  const handleCheckin = async () => {
    if (!selectedZoneId) return;

    if (visitorMode) {
      checkinMutation.mutate({
        zoneId: selectedZoneId,
        type: 'visitor',
      });
    } else {
      if (!subscription) {
        setSubscriptionError('Please verify a valid subscription first');
        return;
      }

      checkinMutation.mutate({
        zoneId: selectedZoneId,
        type: 'subscriber',
        subscriptionId: subscription.id,
      });
    }
  };

  // Simulate gate opening animation
  const simulateGateOpening = () => {
    setGateOpening(true);
    setTimeout(() => {
      setGateOpening(false);
    }, 3000);
  };

  // Check if a zone is disabled
  const isZoneDisabled = (zone: Zone) => {
    if (!zone.open) return true;
    if (visitorMode && zone.availableForVisitors <= 0) return true;
    
    if (!visitorMode && subscription) {
      // Check if subscription category matches zone category
      return subscription.category !== zone.categoryId;
    }
    
    return false;
  };

  // Loading state
  if (isLoadingGate || isLoadingZones) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading gate information...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (gateError || zonesError || !gate) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold mb-2">Error Loading Gate</h1>
          <p className="text-gray-600 mb-4">
            {(gateError as Error)?.message || (zonesError as Error)?.message || 'Gate not found'}
          </p>
          <button
            onClick={() => router.push('/')}
            className="btn btn-primary"
          >
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{gate.name} - Parking Reservation System</title>
        <meta name="description" content={`Check-in at ${gate.name}`} />
      </Head>

      <div className="min-h-screen bg-gray-50">
        <GateHeader gateName={gate.name} />

        <main className="container mx-auto px-4 py-6">
          {/* Gate opening animation */}
          {gateOpening && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40">
              <div className="bg-white rounded-lg p-8 text-center">
                <div className="text-5xl mb-4">🚧</div>
                <h2 className="text-2xl font-bold mb-2">Gate Opening</h2>
                <p className="text-gray-600">Please proceed to the parking zone.</p>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="flex border-b border-gray-200 mb-6">
            <button
              className={`py-3 px-6 font-medium ${
                visitorMode
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
              onClick={() => handleTabChange(true)}
            >
              Visitor
            </button>
            <button
              className={`py-3 px-6 font-medium ${
                !visitorMode
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
              onClick={() => handleTabChange(false)}
            >
              Subscriber
            </button>
          </div>

          {/* Subscriber verification */}
          {!visitorMode && (
            <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
              <h2 className="text-lg font-semibold mb-3">Verify Subscription</h2>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-grow">
                  <input
                    type="text"
                    value={subscriptionId}
                    onChange={handleSubscriptionIdChange}
                    placeholder="Enter Subscription ID"
                    className="input w-full"
                  />
                  {subscriptionError && (
                    <p className="text-red-500 text-sm mt-1">{subscriptionError}</p>
                  )}
                </div>
                <button
                  onClick={handleVerifySubscription}
                  className="btn btn-primary whitespace-nowrap"
                  disabled={!subscriptionId}
                >
                  Verify
                </button>
              </div>

              {subscription && (
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-md">
                  <h3 className="font-medium text-green-800">Subscription Verified</h3>
                  <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                    <div>
                      <span className="text-sm text-gray-600">Name:</span>
                      <span className="ml-2 font-medium">{subscription.userName}</span>
                    </div>
                    <div>
                      <span className="text-sm text-gray-600">Status:</span>
                      <span className={`ml-2 font-medium ${subscription.active ? 'text-green-600' : 'text-red-600'}`}>
                        {subscription.active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div>
                      <span className="text-sm text-gray-600">Category:</span>
                      <span className="ml-2 font-medium">{subscription.category.replace('cat_', '')}</span>
                    </div>
                    <div>
                      <span className="text-sm text-gray-600">Expires:</span>
                      <span className="ml-2 font-medium">
                        {new Date(subscription.expiresAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Zones */}
          <div className="mb-6">
            <h2 className="text-xl font-semibold mb-4">Available Zones</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {zones?.map((zone) => (
                <ZoneCard
                  key={zone.id}
                  zone={zone}
                  isSelected={selectedZoneId === zone.id}
                  isDisabled={isZoneDisabled(zone)}
                  onSelect={() => handleZoneSelect(zone.id)}
                  visitorMode={visitorMode}
                />
              ))}
            </div>
          </div>

          {/* Action button */}
          <div className="flex justify-center mt-8">
            <button
              onClick={handleCheckin}
              disabled={!selectedZoneId || checkinMutation.isLoading}
              className={`btn ${
                !selectedZoneId || checkinMutation.isLoading
                  ? 'btn-disabled'
                  : 'btn-primary'
              } px-8 py-3 text-lg`}
            >
              {checkinMutation.isLoading ? (
                <>
                  <span className="animate-spin inline-block h-4 w-4 border-t-2 border-b-2 border-white rounded-full mr-2"></span>
                  Processing...
                </>
              ) : (
                'Go'
              )}
            </button>
          </div>
        </main>

        {/* Ticket Modal */}
        {checkinResponse && (
          <TicketModal
            ticket={checkinResponse.ticket}
            zone={checkinResponse.zoneState}
            gateName={gate.name}
            isOpen={ticketModalOpen}
            onClose={() => setTicketModalOpen(false)}
          />
        )}
      </div>
    </>
  );
}