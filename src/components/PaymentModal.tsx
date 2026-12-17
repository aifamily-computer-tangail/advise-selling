import React, { useState } from 'react';
import { Check, Copy, Lock, ShieldCheck, X } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { BlogPost, PaymentMethod, PurchaseRecord, SiteSettings } from '../types/blog';

interface PaymentModalProps {
  post: BlogPost;
  settings: SiteSettings;
  initialMethod?: PaymentMethod;
  isLiveFirestore: boolean;
  onClose: () => void;
  onSuccess: (purchase: PurchaseRecord) => void;
  onInitializeFirestore?: () => Promise<void>;
}

const BD_PHONE_REGEX = /^01[3-9][0-9]{8}$/;
const TRX_ID_REGEX = /^[A-Za-z0-9]{6,20}$/;

export function PaymentModal({
  post,
  settings,
  initialMethod = 'bkash',
  isLiveFirestore,
  onClose,
  onSuccess,
  onInitializeFirestore,
}: PaymentModalProps) {
  const { user, isAdmin, signInWithGoogle } = useAuth();
  const [method, setMethod] = useState<PaymentMethod>(initialMethod);
  const [senderPhone, setSenderPhone] = useState('');
  const [trxId, setTrxId] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const receivingNumber =
    method === 'bkash' ? settings.bkashNumber : settings.rocketNumber;
  const brandColor = method === 'bkash' ? '#E2136E' : '#8C3494';
  const brandName = method === 'bkash' ? 'bKash' : 'Rocket (DBBL)';

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(receivingNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleFillSample = () => {
    const prefix = method === 'bkash' ? 'BK' : 'RK';
    const randomCode = Math.random().toString(36).substring(2, 9).toUpperCase();
    setSenderPhone('01712345678');
    setTrxId(`${prefix}${randomCode}`);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!user) {
      setFormError('Please sign in with Google first to save your unlock.');
      return;
    }

    const cleanPhone = senderPhone.trim();
    const cleanTrx = trxId.trim().toUpperCase();

    if (!BD_PHONE_REGEX.test(cleanPhone)) {
      setFormError(
        'Enter a valid 11-digit Bangladesh mobile number (e.g. 01712345678).'
      );
      return;
    }

    if (!TRX_ID_REGEX.test(cleanTrx)) {
      setFormError(
        'Transaction ID must be 6–20 alphanumeric characters (e.g. BK9X4M2P8Q).'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (!isLiveFirestore) {
        if (isAdmin && onInitializeFirestore) {
          await onInitializeFirestore();
        } else {
          setFormError(
            'This journal has not been published to the live database yet. An administrator must initialize the archive in Admin Studio first.'
          );
          setSubmitting(false);
          return;
        }
      }

      const purchaseId = `${user.uid}_${post.id}`;
      const purchasePayload = {
        userId: user.uid,
        userEmail: user.email || 'reader@padmachronicle.com',
        userName: user.displayName || 'Reader',
        postId: post.id,
        postTitle: post.title.slice(0, 180),
        method,
        senderPhone: cleanPhone,
        trxId: cleanTrx,
        amountBdt: post.priceBdt,
        status: 'completed' as const,
        createdAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'purchases', purchaseId), purchasePayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `purchases/${purchaseId}`);
      }

      onSuccess({
        id: purchaseId,
        ...purchasePayload,
        createdAt: new Date(),
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not verify payment. Please try again.';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#143D1B]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div className="w-full max-w-lg bg-[#FAFBF9] border border-[#C2CFC0] shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        {/* Top Gateway Bar */}
        <div
          className="px-6 py-4 text-white flex items-center justify-between"
          style={{ backgroundColor: brandColor }}
        >
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4" />
            <h2 id="payment-modal-title" className="text-base font-semibold">
              Unlock Full Essay via {brandName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment window"
            className="p-1.5 hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Article Summary */}
          <div className="pb-4 border-b border-[#D9E2D7] flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-[#647465] mb-1">{post.categoryName}</p>
              <p className="font-display text-lg font-semibold text-[#143D1B] leading-snug">
                {post.title}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs text-[#647465]">Total Payable</p>
              <p className="font-mono text-xl font-semibold tabular-nums text-[#C4121A]">
                ৳{post.priceBdt}
              </p>
            </div>
          </div>

          {/* Method Switcher */}
          <div>
            <p className="text-xs uppercase tracking-widest text-[#647465] mb-2.5">
              Select Payment Method
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMethod('bkash')}
                className={`py-3 px-4 border text-sm font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                  method === 'bkash'
                    ? 'border-[#E2136E] bg-[#E2136E]/10 text-[#E2136E]'
                    : 'border-[#C2CFC0] bg-white text-[#4A594B] hover:border-[#143D1B]'
                }`}
              >
                <span>bKash</span>
              </button>
              <button
                type="button"
                onClick={() => setMethod('rocket')}
                className={`py-3 px-4 border text-sm font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                  method === 'rocket'
                    ? 'border-[#8C3494] bg-[#8C3494]/10 text-[#8C3494]'
                    : 'border-[#C2CFC0] bg-white text-[#4A594B] hover:border-[#143D1B]'
                }`}
              >
                <span>Rocket (DBBL)</span>
              </button>
            </div>
          </div>

          {!user ? (
            <div className="p-5 bg-white border border-[#D9E2D7] space-y-3">
              <p className="text-sm font-medium text-[#143D1B]">
                Step 1: Sign in to attach this unlock to your reader account
              </p>
              <p className="text-xs text-[#4A594B] leading-relaxed">
                Signing in ensures your unlocked articles remain accessible across
                devices and browsers.
              </p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full py-2.5 px-4 bg-[#143D1B] text-white text-sm font-medium hover:bg-[#C4121A] transition-colors cursor-pointer"
              >
                Continue with Google
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Merchant Wallet Instructions */}
              <div className="p-4 bg-white border border-[#D9E2D7] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#647465]">
                      {method === 'bkash'
                        ? 'Send Money / Payment to bKash'
                        : 'Send Money to Rocket Account'}
                    </p>
                    <p className="font-mono text-lg font-semibold tabular-nums text-[#143D1B]">
                      {receivingNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyNumber()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#C2CFC0] text-xs font-medium text-[#143D1B] hover:border-[#143D1B] cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#143D1B]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <ol className="text-xs text-[#4A594B] space-y-1.5 list-decimal list-inside leading-relaxed pt-2 border-t border-[#E6ECE4]">
                  <li>
                    Open your{' '}
                    <strong className="text-[#162017]">{brandName}</strong> app or
                    dial{' '}
                    <span className="font-mono text-[#162017]">
                      {method === 'bkash' ? '*247#' : '*322#'}
                    </span>
                    .
                  </li>
                  <li>
                    Choose <strong>Send Money</strong> to{' '}
                    <span className="font-mono text-[#162017]">{receivingNumber}</span>{' '}
                    for exact amount{' '}
                    <strong className="font-mono text-[#C4121A]">
                      ৳{post.priceBdt}
                    </strong>
                    .
                  </li>
                  <li>
                    Enter your sender wallet number and Transaction ID (TrxID)
                    below to unlock immediately.
                  </li>
                </ol>
              </div>

              {/* Verification Form */}
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="sender-phone"
                      className="text-xs font-medium text-[#162017]"
                    >
                      Your {brandName} Mobile Number
                    </label>
                    <button
                      type="button"
                      onClick={handleFillSample}
                      className="text-xs text-[#C4121A] hover:underline cursor-pointer"
                    >
                      Use Sample TrxID
                    </button>
                  </div>
                  <input
                    id="sender-phone"
                    type="tel"
                    required
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    placeholder="01712345678"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#C2CFC0] font-mono text-sm text-[#162017] focus:outline-none focus:border-[#143D1B]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="trx-id"
                    className="block text-xs font-medium text-[#162017] mb-1.5"
                  >
                    Transaction ID (TrxID)
                  </label>
                  <input
                    id="trx-id"
                    type="text"
                    required
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value.toUpperCase())}
                    placeholder={method === 'bkash' ? 'e.g. BK9X4M2P8Q' : 'e.g. RK77421905'}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#C2CFC0] font-mono text-sm text-[#162017] uppercase focus:outline-none focus:border-[#143D1B]"
                  />
                </div>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="p-3 bg-[#C4121A]/10 border border-[#C4121A]/30 text-xs text-[#C4121A] leading-relaxed"
                >
                  {formError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs text-[#647465]">
                  <ShieldCheck className="w-4 h-4 text-[#143D1B]" />
                  <span>Instant reader access</span>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ backgroundColor: brandColor }}
                  className="px-6 py-2.5 text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                >
                  {submitting
                    ? 'Verifying...'
                    : `Verify & Unlock (৳${post.priceBdt})`}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
