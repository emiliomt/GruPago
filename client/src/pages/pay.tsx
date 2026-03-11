import React, { useEffect, useState } from 'react';
import { useRoute, useLocation } from 'wouter';
import { Copy, Check, Loader2, ArrowLeft } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface PaymentLinkData {
  participantName: string;
  amount: number;
  beneficiaryName: string;
  concept: string;
  status: string;
  paymentLinkId: string;
}

export default function Pay() {
  const [, params] = useRoute("/p/:paymentLinkId");
  const [, setLocation] = useLocation();
  const [data, setData] = useState<PaymentLinkData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTransfer, setShowTransfer] = useState(false);
  const [paying, setPaying] = useState(false);
  const [success, setSuccess] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchPaymentLink = async () => {
      try {
        const response = await fetch(`/api/payment-link/${params?.paymentLinkId}`);
        if (!response.ok) {
          throw new Error('Payment link not found');
        }
        const paymentData = await response.json();
        
        // Check for success parameter in URL
        const searchParams = new URLSearchParams(window.location.search);
        if (searchParams.get('success') === '1' && paymentData.status !== 'paid') {
          // Mark as paid after Stripe redirect
          await fetch(`/api/pay/transfer/${params?.paymentLinkId}/confirm`, {
            method: 'POST',
          }).catch(() => {}); // Silent fail if auto-confirmation fails
        }
        
        setData(paymentData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load payment link');
      } finally {
        setLoading(false);
      }
    };

    if (params?.paymentLinkId) {
      fetchPaymentLink();
    }
  }, [params?.paymentLinkId]);

  const handleCardPayment = async () => {
    try {
      setPaying(true);
      const response = await fetch(`/api/pay/card/${params?.paymentLinkId}`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Payment failed');
      }

      const { checkoutUrl } = await response.json();
      if (checkoutUrl) {
        // Redirect to Stripe checkout
        window.location.href = checkoutUrl;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  const handleTransferPayment = async () => {
    try {
      setPaying(true);
      const response = await fetch(`/api/pay/transfer/${params?.paymentLinkId}/confirm`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Transfer registration failed');
      }

      setSuccess(true);
      setData(prev => prev ? { ...prev, status: 'paid' } : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transfer registration failed');
    } finally {
      setPaying(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="mb-6 flex justify-center">
            <Check className="w-16 h-16 text-green-500" strokeWidth={1.5} />
          </div>
          <h1 className="text-3xl font-black mb-2">¡Pagado!</h1>
          <p className="text-gray-600 mb-6">
            {data.status === 'paid' 
              ? showTransfer 
                ? 'Transfer registered. Thank you!'
                : 'Payment successful by card. Thank you!'
              : 'Payment confirmed'}
          </p>
          <p className="text-sm text-gray-500">You can close this page or wait for redirect.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary/10 to-white">
      <div className="max-w-md mx-auto px-4 py-8">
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
          <h1 className="text-2xl font-black mb-2">
            {data.beneficiaryName} is asking you to pay
          </h1>
          <p className="text-gray-600 mb-6">
            for {data.concept}
          </p>

          <div className="mb-8 space-y-4">
            <div className="flex justify-between items-center pb-4 border-b">
              <span className="text-gray-600">Amount</span>
              <span className="text-2xl font-black text-primary">
                ${data.amount.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between items-center pb-4 border-b">
              <span className="text-gray-600">Beneficiary</span>
              <span className="font-bold">{data.beneficiaryName}</span>
            </div>
            <div className="flex justify-between items-center pb-4 border-b">
              <span className="text-gray-600">Concept</span>
              <span className="font-bold">{data.concept}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Status</span>
              <span className={data.status === 'paid' ? 'text-green-600 font-bold' : 'text-yellow-600 font-bold'}>
                {data.status === 'paid' ? '✅ Paid' : '🔴 Pending'}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <button
            onClick={handleCardPayment}
            disabled={paying || data.status === 'paid'}
            className="w-full brutal-btn text-lg py-4 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            data-testid="button-pay-card"
          >
            {paying ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
            Pay with card
          </button>

          <button
            onClick={() => setShowTransfer(!showTransfer)}
            disabled={data.status === 'paid'}
            className="w-full brutal-btn-secondary text-lg py-4 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            data-testid="button-show-transfer"
          >
            Pay by transfer
          </button>
        </div>

        {showTransfer && data.status !== 'paid' && (
          <div className="mt-6 brutal-card p-6 bg-blue-50 space-y-4">
            <h3 className="font-black text-lg mb-4">Transfer Details</h3>

            <div>
              <p className="text-sm text-gray-600 mb-2">CLABE</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-white p-3 rounded border border-gray-300 font-mono text-sm break-all">
                  123456789012345678
                </code>
                <button
                  onClick={() => copyToClipboard('123456789012345678')}
                  className="p-2 hover:bg-white rounded transition"
                  data-testid="button-copy-clabe"
                >
                  {copied ? <Check size={20} className="text-green-600" /> : <Copy size={20} />}
                </button>
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-600 mb-2">Reference</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-white p-3 rounded border border-gray-300 font-mono text-sm">
                  BARX-301125-JUAN
                </code>
                <button
                  onClick={() => copyToClipboard('BARX-301125-JUAN')}
                  className="p-2 hover:bg-white rounded transition"
                  data-testid="button-copy-ref"
                >
                  {copied ? <Check size={20} className="text-green-600" /> : <Copy size={20} />}
                </button>
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-600 mb-2">QR Code</p>
              <div className="bg-white p-6 rounded border border-gray-300 flex items-center justify-center">
                <QRCodeSVG 
                  value={`CLABE:123456789012345678|REF:BARX-301125-JUAN|AMOUNT:${data.amount.toFixed(2)}`}
                  size={160}
                  level="M"
                  includeMargin={true}
                />
              </div>
            </div>

            <button
              onClick={handleTransferPayment}
              disabled={paying}
              className="w-full brutal-btn text-lg py-4 flex items-center justify-center gap-2 disabled:opacity-50"
              data-testid="button-confirm-transfer"
            >
              {paying ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              I already transferred
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
