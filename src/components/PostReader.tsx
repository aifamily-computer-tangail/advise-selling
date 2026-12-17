import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, Unlock } from 'lucide-react';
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
  settings: SiteSettings;
  purchase?: PurchaseRecord;
  isLiveFirestore: boolean;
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
  settings,
  purchase,
  isLiveFirestore,
  onBack,
  onPurchaseSaved,
  onInitializeFirestore,
}: PostReaderProps) {
  const { user, isAdmin, signInWithGoogle } = useAuth();
  const [lockedContent, setLockedContent] = useState<string>('');
  const [loadingPremium, setLoadingPremium] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [paymentMethodModal, setPaymentMethodModal] =
    useState<PaymentMethod | null>(null);

  const isUnlocked =
    !post.isPaywalled ||
    isAdmin ||
    (purchase !== undefined && purchase.status === 'completed');

  useEffect(() => {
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

      <div className="max-w-4xl mx-auto px-4 sm:px-8 pt-8 pb-20">
        {/* Back Nav */}
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4A594B] hover:text-[#143D1B] transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Journal</span>
        </button>

        {/* Article Header */}
        <header className="max-w-3xl mb-10">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#647465] mb-4">
            <span className="text-[#C4121A] font-medium">
              {post.categoryName}
            </span>
            <span aria-hidden="true">·</span>
            <span>{post.publishedAt}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{post.readTimeMinutes} min read</span>
            <span aria-hidden="true">·</span>
            <span>By {post.authorName}</span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#143D1B] leading-[1.12] text-balance mb-5">
            {post.title}
          </h1>

          <p className="text-lg sm:text-xl text-[#4A594B] leading-relaxed">
            {post.excerpt}
          </p>
        </header>

        {/* Cover Plate */}
        <figure className="mb-12">
          <div className="aspect-[16/9] bg-[#E6ECE4] border border-[#D9E2D7] overflow-hidden">
            <ResilientImage
              src={post.coverImage}
              alt={post.title}
              fallbackTitle={post.title}
              className="w-full h-full object-cover"
            />
          </div>
          <figcaption className="mt-2.5 text-xs italic text-[#647465]">
            Fig. 1 — {post.title} ({post.categoryName})
          </figcaption>
        </figure>

        {/* Reading Column */}
        <div className="max-w-2xl mx-auto">
          <div>{renderProseBlocks(post.freeContent, true)}</div>

          {/* Paywall Gate */}
          {post.isPaywalled && !isUnlocked && (
            <div className="relative mt-6">
              <div className="select-none pointer-events-none opacity-45 blur-[2px] py-2">
                <p className="text-base text-[#232F24] leading-[1.8]">
                  In the concluding sections of this briefing, unit-economics
                  breakdowns, margin benchmarks, and operator case studies
                  reveal how disciplined capital allocation compounds returns
                  across changing market cycles...
                </p>
              </div>
              <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-transparent to-[#FAFBF9]" />

              <div className="relative mt-4 bg-white border border-[#C2CFC0] p-6 sm:p-10 text-center">
                <div className="inline-flex items-center justify-center w-11 h-11 border border-[#D9E2D7] bg-[#F1F5F0] text-[#C4121A] mb-4">
                  <Lock className="w-5 h-5" />
                </div>

                <p className="text-xs uppercase tracking-[0.18em] text-[#143D1B] font-medium mb-2">
                  Reader-Supported Monograph
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#162017] mb-3 text-balance">
                  Continue reading the full essay
                </h2>
                <p className="text-sm text-[#4A594B] max-w-md mx-auto leading-relaxed mb-6">
                  The opening section is free to read. Unlock the remainder of
                  this article permanently with a single{' '}
                  <strong className="font-mono text-[#C4121A]">
                    ৳{post.priceBdt}
                  </strong>{' '}
                  payment via bKash or Rocket.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethodModal('bkash')}
                    className="w-full sm:w-auto px-6 py-3 bg-[#E2136E] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Unlock with bKash · ৳{post.priceBdt}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethodModal('rocket')}
                    className="w-full sm:w-auto px-6 py-3 bg-[#8C3494] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Unlock with Rocket · ৳{post.priceBdt}
                  </button>
                </div>

                {!user && (
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="text-xs text-[#4A594B] hover:text-[#143D1B] underline underline-offset-4 cursor-pointer"
                  >
                    Already unlocked this essay? Sign in to restore access
                  </button>
                )}
              </div>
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
                        ? `Unlocked via ${
                            purchase.method === 'bkash' ? 'bKash' : 'Rocket'
                          }`
                        : 'Editorial Preview Unlocked (Admin)'}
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
                  Loading full monograph...
                </div>
              ) : (
                <div>{renderProseBlocks(lockedContent, false)}</div>
              )}
            </div>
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
