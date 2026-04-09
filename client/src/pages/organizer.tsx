import React, { useEffect, useState, useCallback } from 'react';
import { useRoute, useLocation } from 'wouter';
import { Loader2, ArrowLeft, Copy, Check, RefreshCw } from 'lucide-react';

interface OrganizerData {
  billTitle: string;
  beneficiaryName: string;
  totalAmount: number;
  totalCollected: number;
  paidCount: number;
  totalParticipants: number;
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
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchBillSummary = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const response = await fetch(`/api/bill/${params?.billId}/summary`);
      if (!response.ok) {
        throw new Error('Bill not found');
      }
      const billData = await response.json();
      setData(billData);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bill');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [params?.billId]);

  useEffect(() => {
    if (params?.billId) {
      fetchBillSummary(true);
    }
  }, [params?.billId, fetchBillSummary]);

  useEffect(() => {
    if (!params?.billId) return;

    const allPaid = data?.paidCount === data?.totalParticipants;
    if (allPaid) return;

    const interval = setInterval(() => {
      fetchBillSummary(false);
    }, 10000);

    return () => clearInterval(interval);
  }, [params?.billId, data?.paidCount, data?.totalParticipants, fetchBillSummary]);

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

  const progressPercent = data.totalAmount > 0 ? (data.totalCollected / data.totalAmount) * 100 : 0;
  const allPaid = data.paidCount === data.totalParticipants;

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

        <div className="brutal-card p-6 mb-6 bg-white">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-3xl font-black mb-2" data-testid="text-bill-title">
                {data.billTitle}
              </h1>
              <p className="text-gray-600">
                Beneficiary: <span className="font-bold">{data.beneficiaryName}</span>
              </p>
            </div>
            <button
              onClick={() => fetchBillSummary(false)}
              className="p-2 hover:bg-gray-100 rounded-lg transition"
              title="Refresh"
              data-testid="button-refresh"
            >
              <RefreshCw size={20} className="text-gray-500" />
            </button>
          </div>

          <div className="mb-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-bold text-gray-600">
                {data.paidCount} / {data.totalParticipants} paid
              </span>
              <span className="text-sm font-bold" data-testid="text-progress-percent">
                {Math.round(progressPercent)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-4 border-2 border-black overflow-hidden">
              <div
                className={cn("h-full rounded-full transition-all duration-500", allPaid ? "bg-green-500" : "bg-primary")}
                style={{ width: `${progressPercent}%` }}
                data-testid="progress-bar"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600">Total</p>
              <p className="text-xl font-black text-primary" data-testid="text-total-amount">${data.totalAmount.toFixed(2)}</p>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <p className="text-sm text-gray-600">Collected</p>
              <p className="text-xl font-black text-green-600" data-testid="text-total-collected">${data.totalCollected.toFixed(2)}</p>
            </div>
            <div className="text-center p-3 bg-yellow-50 rounded-lg">
              <p className="text-sm text-gray-600">Pending</p>
              <p className="text-xl font-black text-yellow-600" data-testid="text-total-pending">
                ${(data.totalAmount - data.totalCollected).toFixed(2)}
              </p>
            </div>
          </div>

          {lastUpdated && (
            <p className="text-xs text-gray-400 mt-4 text-right" data-testid="text-last-updated">
              Last updated: {lastUpdated.toLocaleTimeString()}
              {!allPaid && ' (auto-refreshes every 10s)'}
            </p>
          )}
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
                  <p className={`text-sm font-bold ${participant.status === 'paid' ? 'text-green-600' : 'text-yellow-600'}`}>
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

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}
