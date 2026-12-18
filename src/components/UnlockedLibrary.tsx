import { ArrowLeft, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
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
  const { user, signingIn, authError, signInWithGoogle } = useAuth();

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-8 py-12 min-h-[70vh]">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#4A594B] hover:text-[#143D1B] transition-colors mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>জার্নালে ফিরুন</span>
      </button>

      <div className="pb-6 border-b border-[#D9E2D7] mb-8">
        <p className="text-xs tracking-wide text-[#C4121A] font-medium mb-1.5">
          পাঠক অ্যাকাউন্ট
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#143D1B]">
          আনলক করা লাইব্রেরি ও রসিদ
        </h1>
      </div>

      {!user ? (
        <div className="p-10 bg-white border border-[#D9E2D7] text-center">
          <p className="font-display text-xl text-[#143D1B] mb-2">
            আপনার আনলক করা নিবন্ধ দেখতে সাইন ইন করুন
          </p>
          <p className="text-sm text-[#4A594B] mb-6">
            আপনার বিকাশ এবং রকেট পেমেন্টগুলো আপনার গুগল অ্যাকাউন্টের সাথে সংযুক্ত
            থাকে।
          </p>
          {authError && (
            <div
              role="alert"
              className="max-w-lg mx-auto mb-5 p-3.5 bg-[#FFF6F6] border border-[#C4121A]/30 text-xs text-[#C4121A] leading-relaxed text-left"
            >
              {authError}
            </div>
          )}
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void signInWithGoogle()}
            className="px-6 py-2.5 bg-[#143D1B] text-white text-sm font-medium hover:bg-[#C4121A] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {signingIn ? 'সাইন ইন হচ্ছে...' : 'গুগল দিয়ে সাইন ইন করুন'}
          </button>
        </div>
      ) : purchases.length === 0 ? (
        <div className="p-10 bg-white border border-[#D9E2D7] text-center">
          <p className="font-display text-xl text-[#143D1B] mb-2">
            এখনো কোনো পেইড নিবন্ধ আনলক করা হয়নি
          </p>
          <p className="text-sm text-[#4A594B] mb-6">
            জার্নাল ঘুরে দেখুন এবং বিকাশ বা রকেটের মাধ্যমে যেকোনো বিশেষ
            প্রতিবেদন আনলক করুন।
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-6 py-2.5 bg-[#143D1B] text-white text-sm font-medium hover:bg-[#C4121A] transition-colors cursor-pointer"
          >
            জার্নাল দেখুন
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
                      {item.status === 'completed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {item.status === 'completed'
                        ? 'আনলকড'
                        : item.status === 'pending'
                        ? 'যাচাই অপেক্ষমাণ'
                        : 'বাতিল / রিফান্ডেড'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#162017]">
                      {item.method === 'bkash' ? 'বিকাশ' : 'রকেট'}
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

                {matchedPost && (
                  <button
                    type="button"
                    onClick={() => onSelectPost(matchedPost)}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      item.status === 'completed'
                        ? 'bg-[#143D1B] text-white hover:bg-[#C4121A]'
                        : 'border border-[#C2CFC0] bg-white text-[#143D1B] hover:border-[#143D1B]'
                    }`}
                  >
                    <span>
                      {item.status === 'completed'
                        ? 'নিবন্ধ পড়ুন'
                        : item.status === 'pending'
                        ? 'অবস্থা দেখুন'
                        : 'আবার চেষ্টা করুন'}
                    </span>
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
