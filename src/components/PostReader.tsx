import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Lock, Unlock } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import {
  BlogPost,
  PaymentMethod,
  PurchaseRecord,
  SiteSettings,
} from '../types/blog';
import { STARTER_POSTS } from '../data/starterData';
import { ResilientImage } from './ResilientImage';
import { PaymentModal } from './PaymentModal';

interface PostReaderProps {
  post: BlogPost;
  allPosts: BlogPost[];
  unlockedPostIds: Set<string>;
  settings: SiteSettings;
  purchase?: PurchaseRecord;
  isLiveFirestore: boolean;
  onSelectPost: (post: BlogPost) => void;
  onBack: () => void;
  onPurchaseSaved: (purchase: PurchaseRecord) => void;
  onInitializeFirestore?: () => Promise<void>;
}

function renderProseBlocks(markdownText: string, withDropCap = false) {
  const blocks = markdownText
    .split(/\n\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, idx) => {
    if (block.startsWith('## ')) {
      return (
        <h2
          key={idx}
          className="font-display text-2xl sm:text-3xl font-semibold text-[#143D1B] mt-10 mb-4 leading-snug"
        >
          {block.replace(/^##\s+/, '')}
        </h2>
      );
    }

    if (block.startsWith('> ')) {
      return (
        <blockquote
          key={idx}
          className="my-8 py-6 border-y border-[#C2CFC0] font-display italic text-xl sm:text-2xl text-[#143D1B] leading-relaxed text-center px-4"
        >
          {block.replace(/^>\s+/, '')}
        </blockquote>
      );
    }

    const isFirstParagraph = withDropCap && idx === 0;
    return (
      <p
        key={idx}
        className={`text-base sm:text-[17px] text-[#232F24] leading-[1.8] mb-5 ${
          isFirstParagraph
            ? 'first-letter:font-display first-letter:text-5xl first-letter:font-bold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none first-letter:text-[#C4121A]'
            : ''
        }`}
      >
        {block}
      </p>
    );
  });
}

export function PostReader({
  post,
  allPosts,
  unlockedPostIds,
  settings,
  purchase,
  isLiveFirestore,
  onSelectPost,
  onBack,
  onPurchaseSaved,
  onInitializeFirestore,
}: PostReaderProps) {
  const { user, isAdmin, signingIn, authError, signInWithGoogle } = useAuth();
  const [lockedContent, setLockedContent] = useState<string>('');
  const [loadingPremium, setLoadingPremium] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [paymentMethodModal, setPaymentMethodModal] =
    useState<PaymentMethod | null>(null);

  const relatedPosts = useMemo(() => {
    const candidates = allPosts.filter(
      (item) => item.id !== post.id && item.isPublished
    );
    const sameCategory = candidates.filter(
      (item) => item.categoryId === post.categoryId
    );
    const otherCategories = candidates.filter(
      (item) => item.categoryId !== post.categoryId
    );
    return [...sameCategory, ...otherCategories].slice(0, 5);
  }, [allPosts, post.id, post.categoryId]);

  const sameCategoryCount = useMemo(
    () =>
      relatedPosts.filter((item) => item.categoryId === post.categoryId).length,
    [relatedPosts, post.categoryId]
  );

  const isUnlocked =
    !post.isPaywalled ||
    isAdmin ||
    (purchase !== undefined && purchase.status === 'completed');

  const isPendingVerification =
    post.isPaywalled && !isUnlocked && purchase?.status === 'pending';

  const isRefundedPurchase =
    post.isPaywalled && !isUnlocked && purchase?.status === 'refunded';

  useEffect(() => {
    setPaymentMethodModal(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [post.id]);

  useEffect(() => {
    const onScroll = () => {
      const docEl = document.documentElement;
      const totalScrollable = docEl.scrollHeight - window.innerHeight;
      if (totalScrollable <= 0) {
        setScrollProgress(0);
        return;
      }
      const pct = Math.min(100, Math.max(0, (window.scrollY / totalScrollable) * 100));
      setScrollProgress(pct);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchLockedPart() {
      if (!isUnlocked) {
        setLockedContent('');
        return;
      }

      if (!isLiveFirestore) {
        const starterMatch = STARTER_POSTS.find((s) => s.post.id === post.id);
        if (active) {
          setLockedContent(starterMatch?.lockedContent || '');
        }
        return;
      }

      setLoadingPremium(true);
      try {
        const snap = await getDoc(doc(db, 'posts', post.id, 'premium', 'content'));
        if (active && snap.exists()) {
          const data = snap.data() as { lockedContent?: string };
          setLockedContent(data.lockedContent || '');
        }
      } catch {
        if (active) {
          setLockedContent('');
        }
      } finally {
        if (active) setLoadingPremium(false);
      }
    }

    void fetchLockedPart();
    return () => {
      active = false;
    };
  }, [post.id, isUnlocked, isLiveFirestore]);

  return (
    <article className="bg-[#FAFBF9] min-h-screen">
      {/* Top Reading Depth Bar */}
      <div className="fixed top-16 left-0 right-0 h-[2px] z-30 bg-[#E6ECE4]">
        <div
          className="h-full bg-[#C4121A] transition-transform duration-150 origin-left"
          style={{ transform: `scaleX(${scrollProgress / 100})` }}
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-8 pb-20">
        {/* Back Nav */}
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4A594B] hover:text-[#143D1B] transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>জার্নালে ফিরুন</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Main Reading Column */}
          <div className="lg:col-span-8 min-w-0">
            {/* Article Header */}
            <header className="mb-8">
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#647465] mb-4">
                <span className="text-[#C4121A] font-medium">
                  {post.categoryName}
                </span>
                <span aria-hidden="true">·</span>
                <span>{post.publishedAt}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{post.readTimeMinutes} মিনিট পাঠ</span>
                <span aria-hidden="true">·</span>
                <span>লিখেছেন {post.authorName}</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#143D1B] leading-[1.2] text-balance mb-5">
                {post.title}
              </h1>

              <p className="text-lg sm:text-xl text-[#4A594B] leading-relaxed">
                {post.excerpt}
              </p>
            </header>

            {/* Cover Plate */}
            <figure className="mb-10">
              <div className="aspect-[16/9] bg-[#E6ECE4] border border-[#D9E2D7] overflow-hidden">
                <ResilientImage
                  src={post.coverImage}
                  alt={post.title}
                  fallbackTitle={post.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="mt-2.5 text-xs text-[#647465]">
                চিত্র ১ — {post.title} ({post.categoryName})
              </figcaption>
            </figure>

            {/* Reading Column */}
            <div className="max-w-2xl">
              <div>{renderProseBlocks(post.freeContent, true)}</div>

          {/* Paywall Gate */}
          {post.isPaywalled && !isUnlocked && (
            <div className="relative mt-6">
              <div className="select-none pointer-events-none opacity-45 blur-[2px] py-2">
                <p className="text-base text-[#232F24] leading-[1.8]">
                  এই বিশেষ প্রতিবেদনের পরবর্তী অংশে ই-কমার্স ইউনিট ইকোনমিক্স,
                  সাস পণ্যের রিটেইনার কাঠামো, ডিজিটাল মার্কেটিং কনভার্সন ফানেল
                  এবং বাস্তব অনলাইন ব্যবসার পরীক্ষিত কৌশলগুলো ধাপে ধাপে আলোচনা
                  করা হয়েছে...
                </p>
              </div>
              <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-transparent to-[#FAFBF9]" />

              {isPendingVerification && purchase ? (
                <div className="relative mt-4 bg-white border border-[#C2CFC0] p-6 sm:p-10 text-center">
                  <div className="inline-flex items-center justify-center w-11 h-11 border border-[#D9E2D7] bg-[#F1F5F0] text-[#C4121A] mb-4">
                    <Clock className="w-5 h-5" />
                  </div>

                  <p className="text-xs tracking-wide text-[#C4121A] font-medium mb-2">
                    পেমেন্ট যাচাই অপেক্ষমাণ (Pending)
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#162017] mb-3 text-balance">
                    অ্যাডমিন অনুমোদনের অপেক্ষায় রয়েছে
                  </h2>
                  <p className="text-sm text-[#4A594B] max-w-md mx-auto leading-relaxed mb-6">
                    আপনার{' '}
                    <strong className="text-[#143D1B]">
                      {purchase.method === 'bkash' ? 'বিকাশ' : 'রকেট'}
                    </strong>{' '}
                    পেমেন্ট তথ্য জমা হয়েছে। অ্যাডমিন লেনদেনটি যাচাই করার সাথে
                    সাথেই এই নিবন্ধটি স্বয়ংক্রিয়ভাবে আনলক হয়ে যাবে।
                  </p>

                  <div className="max-w-sm mx-auto bg-[#FAFBF9] border border-[#D9E2D7] p-4 text-xs text-left space-y-2 font-mono">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#647465]">প্রেরক নম্বর</span>
                      <span className="text-[#162017]">
                        {purchase.senderPhone}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#647465]">TrxID</span>
                      <span className="text-[#143D1B] font-semibold">
                        {purchase.trxId}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#647465]">পরিমাণ</span>
                      <span className="text-[#C4121A] font-semibold">
                        ৳{purchase.amountBdt}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#647465]">অবস্থা</span>
                      <span className="text-[#C4121A] font-semibold">
                        যাচাইয়ের অপেক্ষায়
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="relative mt-4 bg-white border border-[#C2CFC0] p-6 sm:p-10 text-center">
                  <div className="inline-flex items-center justify-center w-11 h-11 border border-[#D9E2D7] bg-[#F1F5F0] text-[#C4121A] mb-4">
                    <Lock className="w-5 h-5" />
                  </div>

                  <p className="text-xs tracking-wide text-[#143D1B] font-medium mb-2">
                    পাঠক-সমর্থিত বিশেষ প্রতিবেদন
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#162017] mb-3 text-balance">
                    সম্পূর্ণ নিবন্ধটি পড়তে আনলক করুন
                  </h2>
                  <p className="text-sm text-[#4A594B] max-w-md mx-auto leading-relaxed mb-6">
                    শুরুর অংশটি বিনামূল্যে পড়ার জন্য উন্মুক্ত। সম্পূর্ণ বিশ্লেষণ
                    আনলক করতে বিকাশ অথবা রকেটের মাধ্যমে{' '}
                    <strong className="font-mono text-[#C4121A]">
                      ৳{post.priceBdt}
                    </strong>{' '}
                    পাঠিয়ে ট্রানজ্যাকশন তথ্য জমা দিন (অ্যাডমিন যাচাইয়ের পর আনলক
                    হবে)।
                  </p>

                  {isRefundedPurchase && purchase && (
                    <div
                      role="alert"
                      className="max-w-md mx-auto mb-5 p-3 bg-[#FFF6F6] border border-[#C4121A]/30 text-xs text-[#C4121A] leading-relaxed"
                    >
                      পূর্ববর্তী পেমেন্ট অনুরোধ (TrxID:{' '}
                      <span className="font-mono">{purchase.trxId}</span>)
                      বাতিল/রিফান্ড করা হয়েছে। আনলক করতে সঠিক তথ্য দিয়ে পুনরায়
                      জমা দিন।
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-5">
                    <button
                      type="button"
                      onClick={() => setPaymentMethodModal('bkash')}
                      className="w-full sm:w-auto px-6 py-3 bg-[#E2136E] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                    >
                      বিকাশ দিয়ে আনলক · ৳{post.priceBdt}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethodModal('rocket')}
                      className="w-full sm:w-auto px-6 py-3 bg-[#8C3494] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                    >
                      রকেট দিয়ে আনলক · ৳{post.priceBdt}
                    </button>
                  </div>

                  {!user && (
                    <div className="space-y-3">
                      <button
                        type="button"
                        disabled={signingIn}
                        onClick={() => void signInWithGoogle()}
                        className="text-xs text-[#4A594B] hover:text-[#143D1B] disabled:opacity-60 underline underline-offset-4 cursor-pointer"
                      >
                        {signingIn
                          ? 'সাইন ইন হচ্ছে...'
                          : 'আগে কিনে থাকলে অ্যাক্সেস ফিরে পেতে সাইন ইন করুন'}
                      </button>
                      {authError && (
                        <p
                          role="alert"
                          className="text-xs text-[#C4121A] max-w-md mx-auto leading-relaxed"
                        >
                          {authError}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Unlocked Continuation */}
          {isUnlocked && (
            <div className="mt-8">
              {post.isPaywalled && (
                <div className="mb-8 px-4 py-3 bg-[#F1F5F0] border border-[#D9E2D7] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A594B]">
                  <div className="flex items-center gap-2 text-[#143D1B] font-medium">
                    {purchase ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Unlock className="w-4 h-4" />
                    )}
                    <span>
                      {purchase
                        ? `${
                            purchase.method === 'bkash' ? 'বিকাশ' : 'রকেট'
                          }-এর মাধ্যমে আনলকড`
                        : 'অ্যাডমিন প্রিভিউ আনলকড'}
                    </span>
                  </div>
                  {purchase && (
                    <span className="font-mono tabular-nums text-[#647465]">
                      TrxID: {purchase.trxId}
                    </span>
                  )}
                </div>
              )}

              {loadingPremium ? (
                <div className="py-10 text-center text-sm text-[#647465]">
                  সম্পূর্ণ নিবন্ধ লোড হচ্ছে...
                </div>
              ) : (
                <div>{renderProseBlocks(lockedContent, false)}</div>
              )}
            </div>
          )}
            </div>
          </div>

          {/* Related Posts Sidebar */}
          {relatedPosts.length > 0 && (
            <aside
              aria-label="সম্পর্কিত নিবন্ধসমূহ"
              className="lg:col-span-4 lg:sticky lg:top-24"
            >
              <div className="bg-white border border-[#D9E2D7] p-5 sm:p-6">
                <div className="pb-4 border-b border-[#D9E2D7]">
                  <p className="text-xs font-medium text-[#C4121A] mb-1">
                    {sameCategoryCount > 0
                      ? `${post.categoryName} ও অন্যান্য`
                      : 'আরও পড়ুন'}
                  </p>
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-display text-xl font-semibold text-[#143D1B]">
                      সম্পর্কিত নিবন্ধসমূহ
                    </h2>
                    <span className="font-mono text-xs tabular-nums text-[#647465]">
                      {relatedPosts.length}টি
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-[#E6ECE4]">
                  {relatedPosts.map((related) => {
                    const isRelatedUnlocked =
                      !related.isPaywalled ||
                      isAdmin ||
                      unlockedPostIds.has(related.id);

                    return (
                      <article key={related.id} className="py-4 first:pt-4 last:pb-3">
                        <button
                          type="button"
                          onClick={() => onSelectPost(related)}
                          className="group w-full text-left flex items-start gap-3.5 cursor-pointer"
                        >
                          <div className="w-20 sm:w-24 aspect-[4/3] shrink-0 bg-[#E6ECE4] border border-[#D9E2D7] overflow-hidden">
                            <ResilientImage
                              src={related.coverImage}
                              alt={related.title}
                              fallbackTitle={related.title}
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#647465] mb-1">
                              <span
                                className={
                                  related.categoryId === post.categoryId
                                    ? 'text-[#C4121A] font-medium'
                                    : 'text-[#143D1B] font-medium'
                                }
                              >
                                {related.categoryName}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {related.readTimeMinutes} মিনিট
                              </span>
                              <span aria-hidden="true">·</span>
                              {!related.isPaywalled ? (
                                <span className="text-[#143D1B]">বিনামূল্যে</span>
                              ) : isRelatedUnlocked ? (
                                <span className="text-[#143D1B] font-medium">
                                  আনলকড
                                </span>
                              ) : (
                                <span className="font-mono text-[#C4121A] font-medium">
                                  ৳{related.priceBdt}
                                </span>
                              )}
                            </div>

                            <h3 className="font-display text-base font-semibold text-[#162017] group-hover:text-[#C4121A] transition-colors leading-snug line-clamp-2 mb-1">
                              {related.title}
                            </h3>

                            <p className="text-[11px] text-[#647465]">
                              {related.authorName}
                            </p>
                          </div>
                        </button>
                      </article>
                    );
                  })}
                </div>

                <div className="pt-4 mt-1 border-t border-[#D9E2D7]">
                  <button
                    type="button"
                    onClick={onBack}
                    className="w-full inline-flex items-center justify-between text-xs font-medium text-[#143D1B] hover:text-[#C4121A] transition-colors cursor-pointer"
                  >
                    <span>সব নিবন্ধ দেখুন</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>

      {paymentMethodModal && (
        <PaymentModal
          post={post}
          settings={settings}
          initialMethod={paymentMethodModal}
          isLiveFirestore={isLiveFirestore}
          onClose={() => setPaymentMethodModal(null)}
          onSuccess={(newPurchase) => {
            onPurchaseSaved(newPurchase);
            setPaymentMethodModal(null);
          }}
          onInitializeFirestore={onInitializeFirestore}
        />
      )}
    </article>
  );
}
