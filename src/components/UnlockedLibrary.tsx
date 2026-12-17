import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BlogPost, PurchaseRecord } from '../types/blog';

interface UnlockedLibraryProps {
  purchases: PurchaseRecord[];
  posts: BlogPost[];
  onSelectPost: (post: BlogPost) => void;
  onBack: () => void;
}

export function UnlockedLibrary({
  purchases,
  posts,
  onSelectPost,
  onBack,
}: UnlockedLibraryProps) {
  const { user, signInWithGoogle } = useAuth();

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-8 py-12 min-h-[70vh]">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#4A594B] hover:text-[#143D1B] transition-colors mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Journal</span>
      </button>

      <div className="pb-6 border-b border-[#D9E2D7] mb-8">
        <p className="text-xs uppercase tracking-[0.18em] text-[#C4121A] font-medium mb-1.5">
          Reader Account
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#143D1B]">
          Unlocked Library &amp; Receipts
        </h1>
      </div>

      {!user ? (
        <div className="p-10 bg-white border border-[#D9E2D7] text-center">
          <p className="font-display text-xl text-[#143D1B] mb-2">
            Sign in to view your unlocked essays
          </p>
          <p className="text-sm text-[#4A594B] mb-6">
            Your bKash and Rocket purchases are linked to your Google account.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="px-6 py-2.5 bg-[#143D1B] text-white text-sm font-medium hover:bg-[#C4121A] transition-colors cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      ) : purchases.length === 0 ? (
        <div className="p-10 bg-white border border-[#D9E2D7] text-center">
          <p className="font-display text-xl text-[#143D1B] mb-2">
            No paid editions unlocked yet
          </p>
          <p className="text-sm text-[#4A594B] mb-6">
            Browse the journal and unlock any paywalled dispatch using bKash or
            Rocket.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-6 py-2.5 bg-[#143D1B] text-white text-sm font-medium hover:bg-[#C4121A] transition-colors cursor-pointer"
          >
            Explore Journal
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {purchases.map((item) => {
            const matchedPost = posts.find((p) => p.id === item.postId);
            return (
              <div
                key={item.id}
                className="bg-white border border-[#D9E2D7] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#647465] mb-1.5">
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        item.status === 'completed'
                          ? 'text-[#143D1B]'
                          : 'text-[#C4121A]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {item.status === 'completed' ? 'Unlocked' : 'Refunded'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#162017]">
                      {item.method === 'bkash' ? 'bKash' : 'Rocket'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      TrxID {item.trxId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-[#C4121A] font-medium">
                      ৳{item.amountBdt}
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[#162017]">
                    {item.postTitle}
                  </h2>
                </div>

                {matchedPost && item.status === 'completed' && (
                  <button
                    type="button"
                    onClick={() => onSelectPost(matchedPost)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#143D1B] text-white text-sm font-medium hover:bg-[#C4121A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Read Essay</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
