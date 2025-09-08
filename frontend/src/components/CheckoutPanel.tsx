import { useState } from 'react';
import { CheckoutResponse, Subscription } from '@/services/api';

interface CheckoutPanelProps {
  checkoutData: CheckoutResponse;
  subscription: Subscription | null;
  onConvertToVisitor: () => void;
  isConverting: boolean;
}

export default function CheckoutPanel({
  checkoutData,
  subscription,
  onConvertToVisitor,
  isConverting,
}: CheckoutPanelProps) {
  const [showDetails, setShowDetails] = useState(true);

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  // Format duration
  const formatDuration = (hours: number) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <div className="p-6">
        <h2 className="text-xl font-bold mb-4">Checkout Summary</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <p className="text-gray-600 text-sm">Ticket ID:</p>
            <p className="font-bold">{checkoutData.ticketId}</p>
          </div>
          <div>
            <p className="text-gray-600 text-sm">Duration:</p>
            <p className="font-bold">{formatDuration(checkoutData.durationHours)}</p>
          </div>
          <div>
            <p className="text-gray-600 text-sm">Check-in:</p>
            <p className="font-medium">{formatDate(checkoutData.checkinAt)}</p>
          </div>
          <div>
            <p className="text-gray-600 text-sm">Check-out:</p>
            <p className="font-medium">{formatDate(checkoutData.checkoutAt)}</p>
          </div>
        </div>

        {subscription && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-md">
            <h3 className="font-semibold text-blue-800 mb-2">Subscription Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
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
              <div className="col-span-2">
                <span className="text-sm text-gray-600">Cars:</span>
                <div className="mt-1 space-y-1">
                  {subscription.cars.map((car, index) => (
                    <div key={index} className="text-sm bg-white p-2 rounded border border-blue-100">
                      <span className="font-medium">{car.plate}</span> - {car.brand} {car.model}, {car.color}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="mt-4">
              <button
                onClick={onConvertToVisitor}
                disabled={isConverting}
                className="btn btn-danger text-sm"
              >
                {isConverting ? 'Converting...' : 'Convert to Visitor Rate'}
              </button>
              <p className="text-xs text-gray-600 mt-1">
                Use this if the vehicle doesn't match the subscription.
              </p>
            </div>
          </div>
        )}

        <div className="mb-4">
          <div className="flex justify-between items-center mb-2">
            <h3 className="font-semibold">Charge Breakdown</h3>
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="text-blue-600 text-sm hover:underline focus:outline-none"
            >
              {showDetails ? 'Hide Details' : 'Show Details'}
            </button>
          </div>
          
          {showDetails && (
            <div className="border rounded-md overflow-hidden mb-4">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time Period</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rate</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {checkoutData.breakdown.map((segment, index) => (
                    <tr key={index} className={segment.rateMode === 'special' ? 'bg-yellow-50' : ''}>
                      <td className="px-4 py-2 text-sm">
                        {formatDate(segment.from)} - {formatDate(segment.to)}
                      </td>
                      <td className="px-4 py-2 text-sm">
                        {formatDuration(segment.hours)}
                      </td>
                      <td className="px-4 py-2 text-sm">
                        {formatCurrency(segment.rate)}/hr
                        {segment.rateMode === 'special' && (
                          <span className="ml-1 text-xs text-yellow-600">(Special)</span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-sm font-medium">
                        {formatCurrency(segment.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="border-t pt-4 flex justify-between items-center">
          <div className="text-lg font-bold">Total Amount:</div>
          <div className="text-2xl font-bold text-blue-600">{formatCurrency(checkoutData.amount)}</div>
        </div>
      </div>
    </div>
  );
}