import React, { useEffect, useState } from 'react';
import { useRoute, useLocation } from 'wouter';
import { Loader2, ArrowLeft, Copy, Check } from 'lucide-react';

interface OrganizerData {
  billTitle: string;
  beneficiaryName: string;
  participants: Array<{
    name: string;
    amount: number;
    status: string;
    paymentLinkId: string;
  }>;
}

export default function Organizer() {
  const [, params] = useRoute("/organizer/:billId");
  const [, setLocation] = useLocation();
  const [data, setData] = useState<OrganizerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    const fetchBillSummary = async () => {
      try {
        const response = await fetch(`/api/bill/${params?.billId}/summary`);
        if (!response.ok) {
          throw new Error('Bill not found');
        }
        const billData = await response.json();
        setData(billData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load bill');
      } finally {
        setLoading(false);
      }
    };

    if (params?.billId) {
      fetchBillSummary();
    }
  }, [params?.billId]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-primary/10 to-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-primary/10 to-white flex items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-2">Error</h1>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-primary/10 to-white flex items-center justify-center">
        <p className="text-gray-600">Loading...</p>
      </div>
    );
  }

  const totalAmount = data.participants.reduce((sum, p) => sum + p.amount, 0);
  const paidAmount = data.participants
    .filter(p => p.status === 'paid')
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary/10 to-white">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <button
          onClick={() => setLocation('/')}
          className="mb-6 flex items-center gap-2 text-primary hover:text-primary/80"
          data-testid="button-back"
        >
          <ArrowLeft size={20} />
          Back
        </button>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="brutal-card p-6 mb-8 bg-white">
          <h1 className="text-3xl font-black mb-2" data-testid="text-bill-title">
            {data.billTitle}
          </h1>
          <p className="text-gray-600 mb-6">
            Beneficiary: <span className="font-bold">{data.beneficiaryName}</span>
          </p>

          <div className="grid grid-cols-2 gap-4 pb-6 border-b">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Amount</p>
              <p className="text-2xl font-black text-primary">${totalAmount.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Paid</p>
              <p className="text-2xl font-black text-green-600">${paidAmount.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-xl font-black mb-4">Participants</h2>
          {data.participants.map((participant, index) => (
            <div key={index} className="brutal-card p-4 bg-white">
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <p className="font-bold text-lg" data-testid={`text-participant-name-${index}`}>
                    {participant.status === 'paid' ? '✅' : '🔴'} {participant.name}
                  </p>
                  <p className="text-sm text-gray-600">
                    {participant.status === 'paid' ? 'Paid' : 'Pending'}
                  </p>
                </div>
                <p className="text-2xl font-black text-primary">${participant.amount.toFixed(2)}</p>
              </div>

              <div className="bg-gray-50 p-3 rounded mb-3">
                <p className="text-xs text-gray-600 mb-1">Payment Link:</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs break-all bg-white p-2 rounded border border-gray-200">
                    {window.location.origin}/p/{participant.paymentLinkId}
                  </code>
                  <button
                    onClick={() => copyToClipboard(`${window.location.origin}/p/${participant.paymentLinkId}`, `link-${index}`)}
                    className="p-2 hover:bg-white rounded transition"
                    data-testid={`button-copy-link-${index}`}
                  >
                    {copied === `link-${index}` ? (
                      <Check size={16} className="text-green-600" />
                    ) : (
                      <Copy size={16} />
                    )}
                  </button>
                </div>
              </div>

              {participant.status !== 'paid' && (
                <a
                  href={`/p/${participant.paymentLinkId}`}
                  className="block text-center text-sm font-bold text-primary hover:text-primary/80 p-2 rounded hover:bg-primary/5"
                  data-testid={`link-payment-${index}`}
                >
                  Send Payment Link
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
