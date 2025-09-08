import { useEffect, useState } from 'react';
import { ConnectionStatus, useWebSocket } from '@/services/ws';

interface GateHeaderProps {
  gateName: string;
}

export default function GateHeader({ gateName }: GateHeaderProps) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const wsClient = useWebSocket();
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(
    wsClient.getStatus()
  );

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Monitor WebSocket connection status
  useEffect(() => {
    const unsubscribe = wsClient.onStatusChange(setConnectionStatus);
    return unsubscribe;
  }, [wsClient]);

  // Format time as HH:MM:SS
  const formattedTime = currentTime.toLocaleTimeString();

  // Get connection status text and color
  const getConnectionStatusInfo = () => {
    switch (connectionStatus) {
      case ConnectionStatus.CONNECTED:
        return { text: 'Connected', color: 'text-green-600' };
      case ConnectionStatus.CONNECTING:
        return { text: 'Connecting...', color: 'text-yellow-600' };
      case ConnectionStatus.RECONNECTING:
        return { text: 'Reconnecting...', color: 'text-yellow-600' };
      case ConnectionStatus.DISCONNECTED:
        return { text: 'Disconnected', color: 'text-red-600' };
      default:
        return { text: 'Unknown', color: 'text-gray-600' };
    }
  };

  const statusInfo = getConnectionStatusInfo();

  return (
    <header className="bg-white shadow-md p-4 mb-6">
      <div className="flex flex-col md:flex-row justify-between items-center">
        <h1 className="text-2xl font-bold">{gateName}</h1>
        <div className="flex items-center space-x-6 mt-2 md:mt-0">
          <div className="flex items-center">
            <span className="mr-2">Status:</span>
            <span className={`font-medium ${statusInfo.color}`}>
              {statusInfo.text}
            </span>
          </div>
          <div className="text-lg font-medium">{formattedTime}</div>
        </div>
      </div>
    </header>
  );
}