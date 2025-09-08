import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function Home() {
  const [gates, setGates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchGates() {
      try {
        const response = await fetch('http://localhost:3000/api/v1/master/gates');
        if (!response.ok) {
          throw new Error('Failed to fetch gates');
        }
        const data = await response.json();
        setGates(data);
        setLoading(false);
      } catch (err) {
        setError('Error loading gates. Please try again later.');
        setLoading(false);
        console.error(err);
      }
    }

    fetchGates();
  }, []);

  return (
    <>
      <Head>
        <title>Parking Reservation System</title>
        <meta name="description" content="Parking Reservation System" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <main className="min-h-screen p-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-8 text-center">Parking Reservation System</h1>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <Link href="/checkpoint" className="card hover:shadow-lg transition-shadow">
              <h2 className="text-xl font-semibold mb-2">Checkpoint</h2>
              <p className="text-gray-600">Process checkout for parking tickets</p>
            </Link>
            <Link href="/admin" className="card hover:shadow-lg transition-shadow">
              <h2 className="text-xl font-semibold mb-2">Admin Dashboard</h2>
              <p className="text-gray-600">Manage parking zones, rates, and more</p>
            </Link>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Available Gates</h2>
            {loading ? (
              <p>Loading gates...</p>
            ) : error ? (
              <p className="text-red-500">{error}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {gates.map((gate) => (
                  <Link 
                    key={gate.id} 
                    href={`/gate/${gate.id}`}
                    className="card hover:shadow-lg transition-shadow"
                  >
                    <h3 className="text-lg font-medium">{gate.name}</h3>
                    <p className="text-gray-600">{gate.location}</p>
                    <p className="text-sm text-gray-500 mt-2">
                      {gate.zoneIds.length} zones available
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}