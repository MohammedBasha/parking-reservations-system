import { useState } from 'react';
import { ParkingStateReport } from '@/services/api';

interface AdminReportsProps {
  parkingState: ParkingStateReport[];
  isLoading: boolean;
  error: Error | null;
}

export default function AdminReports({
  parkingState,
  isLoading,
  error,
}: AdminReportsProps) {
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading parking state report...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4 text-center">
        <p className="text-red-600">Error loading report: {error.message}</p>
        <p className="text-sm text-gray-600 mt-2">Please try again later.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">Parking State Report</h2>
        <div className="flex space-x-2">
          <button
            onClick={() => setViewMode('table')}
            className={`px-3 py-1 rounded-md ${
              viewMode === 'table'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700'
            }`}
          >
            Table
          </button>
          <button
            onClick={() => setViewMode('cards')}
            className={`px-3 py-1 rounded-md ${
              viewMode === 'cards'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700'
            }`}
          >
            Cards
          </button>
        </div>
      </div>

      {viewMode === 'table' ? (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 border rounded-lg">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Zone
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Occupied
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Free
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Reserved
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Available (Visitors)
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Available (Subscribers)
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Subscribers
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {parkingState.map((zone) => (
                <tr key={zone.zoneId}>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-medium text-gray-900">{zone.name}</div>
                    <div className="text-xs text-gray-500">{zone.zoneId}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 text-xs rounded-full ${
                        zone.open
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {zone.open ? 'Open' : 'Closed'}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">
                    {zone.occupied} / {zone.totalSlots}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">
                    {zone.free}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">
                    {zone.reserved}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">
                    {zone.availableForVisitors}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">
                    {zone.availableForSubscribers}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">
                    {zone.subscriberCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {parkingState.map((zone) => (
            <div
              key={zone.zoneId}
              className="bg-white rounded-lg shadow-sm border p-4"
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-semibold text-lg">{zone.name}</h3>
                  <p className="text-xs text-gray-500">{zone.zoneId}</p>
                </div>
                <span
                  className={`px-2 py-1 text-xs rounded-full ${
                    zone.open
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {zone.open ? 'Open' : 'Closed'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-gray-500">Occupied:</p>
                  <p className="font-medium">
                    {zone.occupied} / {zone.totalSlots}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">Free:</p>
                  <p className="font-medium">{zone.free}</p>
                </div>
                <div>
                  <p className="text-gray-500">Reserved:</p>
                  <p className="font-medium">{zone.reserved}</p>
                </div>
                <div>
                  <p className="text-gray-500">Subscribers:</p>
                  <p className="font-medium">{zone.subscriberCount}</p>
                </div>
                <div>
                  <p className="text-gray-500">For Visitors:</p>
                  <p className="font-medium">{zone.availableForVisitors}</p>
                </div>
                <div>
                  <p className="text-gray-500">For Subscribers:</p>
                  <p className="font-medium">{zone.availableForSubscribers}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}