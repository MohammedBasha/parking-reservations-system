import { useEffect, useRef } from 'react';
import { Ticket, Zone } from '@/services/api';

interface TicketModalProps {
  ticket: Ticket;
  zone: Zone;
  gateName: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function TicketModal({
  ticket,
  zone,
  gateName,
  isOpen,
  onClose,
}: TicketModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const printRef = useRef<HTMLDivElement>(null);

  // Handle click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  // Handle escape key to close
  useEffect(() => {
    function handleEscapeKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscapeKey);
    }
    
    return () => {
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, [isOpen, onClose]);

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  // Print ticket
  const handlePrint = () => {
    const printContent = printRef.current?.innerHTML;
    const originalContent = document.body.innerHTML;
    
    if (printContent) {
      document.body.innerHTML = `
        <style>
          @media print {
            body {
              font-family: Arial, sans-serif;
              padding: 20px;
            }
            .ticket-header {
              text-align: center;
              margin-bottom: 20px;
            }
            .ticket-content {
              margin-bottom: 20px;
            }
            .ticket-footer {
              text-align: center;
              font-size: 12px;
              margin-top: 30px;
            }
          }
        </style>
        <div class="ticket-print">
          ${printContent}
        </div>
      `;
      
      window.print();
      document.body.innerHTML = originalContent;
      // Need to reattach event handlers after restoring content
      window.location.reload();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div 
        ref={modalRef}
        className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 overflow-hidden"
      >
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Parking Ticket</h2>
            <button 
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
              aria-label="Close"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <div ref={printRef}>
            <div className="ticket-header">
              <h1 className="text-center text-xl font-bold mb-2">Parking Reservation System</h1>
              <p className="text-center text-gray-600 mb-4">Gate: {gateName}</p>
            </div>
            
            <div className="ticket-content border-t border-b border-gray-200 py-4 my-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-gray-600 text-sm">Ticket ID:</p>
                  <p className="font-bold">{ticket.id}</p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Type:</p>
                  <p className="font-bold capitalize">{ticket.type}</p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Zone:</p>
                  <p className="font-bold">{zone.name}</p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Check-in Time:</p>
                  <p className="font-bold">{formatDate(ticket.checkinAt)}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-gray-600 text-sm">Rate:</p>
                  <p className="font-bold">
                    ${ticket.type === 'visitor' ? zone.rateNormal : zone.rateSpecial} / hour
                  </p>
                </div>
              </div>
            </div>
            
            <div className="ticket-footer text-center text-sm text-gray-500">
              <p>Please keep this ticket safe.</p>
              <p>You will need it when checking out.</p>
            </div>
          </div>
          
          <div className="mt-6 flex justify-between">
            <button
              onClick={onClose}
              className="btn btn-secondary"
            >
              Close
            </button>
            <button
              onClick={handlePrint}
              className="btn btn-primary flex items-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              Print Ticket
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}