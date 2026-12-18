import React, { useState } from 'react';
import { Check, Clock, Copy, Lock, ShieldCheck, X } from 'lucide-react';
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
  const { user, isAdmin, signingIn, authError, signInWithGoogle } = useAuth();
  const [method, setMethod] = useState<PaymentMethod>(initialMethod);
  const [senderPhone, setSenderPhone] = useState('');
  const [trxId, setTrxId] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedPurchase, setSubmittedPurchase] =
    useState<PurchaseRecord | null>(null);

  const receivingNumber =
    method === 'bkash' ? settings.bkashNumber : settings.rocketNumber;
  const brandColor = method === 'bkash' ? '#E2136E' : '#8C3494';
  const brandName = method === 'bkash' ? 'বিকাশ' : 'রকেট (ডিবিবিএল)';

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
      setFormError('আপনার আনলক সংরক্ষণ করতে প্রথমে গুগল দিয়ে সাইন ইন করুন।');
      return;
    }

    const cleanPhone = senderPhone.trim();
    const cleanTrx = trxId.trim().toUpperCase();

    if (!BD_PHONE_REGEX.test(cleanPhone)) {
      setFormError(
        'সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678)।'
      );
      return;
    }

    if (!TRX_ID_REGEX.test(cleanTrx)) {
      setFormError(
        'ট্রানজ্যাকশন আইডি (TrxID) ৬ থেকে ২০ অক্ষরের ইংরেজি বর্ণ ও সংখ্যা হতে হবে (যেমন: BK9X4M2P8Q)।'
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
            'এই জার্নালটি এখনো লাইভ ডাটাবেসে প্রকাশিত হয়নি। প্রথমে অ্যাডমিন স্টুডিও থেকে নিবন্ধগুলো প্রকাশ করতে হবে।'
          );
          setSubmitting(false);
          return;
        }
      }

      const purchaseId = `${user.uid}_${post.id}`;
      const purchasePayload = {
        userId: user.uid,
        userEmail: (user.email || 'reader@aifamily.com').slice(0, 160),
        userName: (user.displayName || 'পাঠক').trim().slice(0, 120) || 'পাঠক',
        postId: post.id,
        postTitle: post.title.trim().slice(0, 180) || 'নিবন্ধ',
        method,
        senderPhone: cleanPhone,
        trxId: cleanTrx,
        amountBdt: Math.max(1, Math.round(post.priceBdt)),
        status: 'pending' as const,
        createdAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'purchases', purchaseId), purchasePayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `purchases/${purchaseId}`);
      }

      const savedRecord: PurchaseRecord = {
        id: purchaseId,
        ...purchasePayload,
        createdAt: new Date(),
      };
      setSubmittedPurchase(savedRecord);
      onSuccess(savedRecord);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      if (rawMsg.includes('Missing or insufficient permissions')) {
        setFormError(
          'পেমেন্ট তথ্য জমা দেওয়া যায়নি। অনুগ্রহ করে পেজটি রিলোড করে আবার চেষ্টা করুন (লাইভ সাইটটি সর্বশেষ সংস্করণে পাবলিশ করা আছে কি না নিশ্চিত করুন)।'
        );
      } else {
        setFormError(
          rawMsg || 'পেমেন্ট তথ্য জমা দেওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
        );
      }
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
              {brandName}-এর মাধ্যমে সম্পূর্ণ নিবন্ধ আনলক করুন
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="পেমেন্ট উইন্ডো বন্ধ করুন"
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
              <p className="text-xs text-[#647465]">মোট প্রদেয়</p>
              <p className="font-mono text-xl font-semibold tabular-nums text-[#C4121A]">
                ৳{post.priceBdt}
              </p>
            </div>
          </div>

          {/* Method Switcher (only before submission) */}
          {!submittedPurchase && (
            <div>
              <p className="text-xs tracking-wide text-[#647465] mb-2.5">
                পেমেন্ট মাধ্যম নির্বাচন করুন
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
                  <span>বিকাশ</span>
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
                  <span>রকেট (ডিবিবিএল)</span>
                </button>
              </div>
            </div>
          )}

          {submittedPurchase ? (
            <div className="p-6 bg-white border border-[#C2CFC0] text-center space-y-4">
              <div className="inline-flex items-center justify-center w-11 h-11 border border-[#D9E2D7] bg-[#F1F5F0] text-[#C4121A]">
                <Clock className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#C4121A]">
                  পেমেন্ট যাচাই অপেক্ষমাণ (Pending)
                </p>
                <h3 className="font-display text-xl font-semibold text-[#143D1B]">
                  আপনার পেমেন্ট তথ্য জমা হয়েছে
                </h3>
                <p className="text-xs sm:text-sm text-[#4A594B] leading-relaxed">
                  অ্যাডমিন আপনার {brandName} লেনদেনটি যাচাই করার সাথে সাথেই
                  এই নিবন্ধটি আপনার অ্যাকাউন্টে স্বয়ংক্রিয়ভাবে আনলক হয়ে যাবে।
                </p>
              </div>
              <div className="p-3.5 bg-[#FAFBF9] border border-[#D9E2D7] text-xs text-left space-y-1.5 font-mono">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#647465]">প্রেরক নম্বর:</span>
                  <span className="text-[#162017]">
                    {submittedPurchase.senderPhone}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#647465]">TrxID:</span>
                  <span className="text-[#143D1B] font-semibold">
                    {submittedPurchase.trxId}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#647465]">অবস্থা:</span>
                  <span className="text-[#C4121A] font-semibold">
                    যাচাইয়ের অপেক্ষায়
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 px-5 bg-[#143D1B] text-white text-sm font-medium hover:bg-[#C4121A] transition-colors cursor-pointer"
              >
                ঠিক আছে
              </button>
            </div>
          ) : !user ? (
            <div className="p-5 bg-white border border-[#D9E2D7] space-y-3">
              <p className="text-sm font-medium text-[#143D1B]">
                ধাপ ১: আপনার পাঠক অ্যাকাউন্টে আনলক যুক্ত করতে সাইন ইন করুন
              </p>
              <p className="text-xs text-[#4A594B] leading-relaxed">
                সাইন ইন করলে আপনার আনলক করা সব নিবন্ধ যেকোনো ডিভাইস ও ব্রাউজার
                থেকে স্থায়ীভাবে পড়া যাবে।
              </p>
              {authError && (
                <div
                  role="alert"
                  className="p-3 bg-[#FFF6F6] border border-[#C4121A]/30 text-xs text-[#C4121A] leading-relaxed"
                >
                  {authError}
                </div>
              )}
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signInWithGoogle()}
                className="w-full py-2.5 px-4 bg-[#143D1B] text-white text-sm font-medium hover:bg-[#C4121A] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {signingIn ? 'সাইন ইন হচ্ছে...' : 'গুগল দিয়ে সাইন ইন করুন'}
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
                        ? 'বিকাশ সেন্ড মানি / পেমেন্ট নম্বর'
                        : 'রকেট অ্যাকাউন্ট সেন্ড মানি নম্বর'}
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
                        <span>কপি হয়েছে</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>কপি</span>
                      </>
                    )}
                  </button>
                </div>

                <ol className="text-xs text-[#4A594B] space-y-1.5 list-decimal list-inside leading-relaxed pt-2 border-t border-[#E6ECE4]">
                  <li>
                    আপনার{' '}
                    <strong className="text-[#162017]">{brandName}</strong>{' '}
                    অ্যাপ খুলুন অথবা ডায়াল করুন{' '}
                    <span className="font-mono text-[#162017]">
                      {method === 'bkash' ? '*247#' : '*322#'}
                    </span>
                    ।
                  </li>
                  <li>
                    <strong>সেন্ড মানি</strong> অপশন থেকে{' '}
                    <span className="font-mono text-[#162017]">
                      {receivingNumber}
                    </span>{' '}
                    নম্বরে ঠিক{' '}
                    <strong className="font-mono text-[#C4121A]">
                      ৳{post.priceBdt}
                    </strong>{' '}
                    পাঠান।
                  </li>
                  <li>
                    নিচে আপনার প্রেরক মোবাইল নম্বর এবং ট্রানজ্যাকশন আইডি
                    (TrxID) জমা দিন; অ্যাডমিন যাচাই করার পর নিবন্ধটি আনলক হবে।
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
                      আপনার {brandName} মোবাইল নম্বর
                    </label>
                    <button
                      type="button"
                      onClick={handleFillSample}
                      className="text-xs text-[#C4121A] hover:underline cursor-pointer"
                    >
                      নমুনা TrxID ব্যবহার করুন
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
                    ট্রানজ্যাকশন আইডি (TrxID)
                  </label>
                  <input
                    id="trx-id"
                    type="text"
                    required
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value.toUpperCase())}
                    placeholder={
                      method === 'bkash' ? 'যেমন: BK9X4M2P8Q' : 'যেমন: RK77421905'
                    }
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
                  <span>অ্যাডমিন যাচাইয়ের পর আনলক</span>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ backgroundColor: brandColor }}
                  className="px-6 py-2.5 text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                >
                  {submitting
                    ? 'জমা হচ্ছে...'
                    : `পেমেন্ট তথ্য জমা দিন (৳${post.priceBdt})`}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
