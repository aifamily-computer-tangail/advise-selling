import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type AppView = 'home' | 'post' | 'admin' | 'library';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
}

export function Navbar({ currentView, onNavigate }: NavbarProps) {
  const {
    user,
    signingIn,
    authError,
    clearAuthError,
    signInWithGoogle,
    switchAccount,
    signOut,
  } = useAuth();
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const firstName = user?.displayName?.split(' ')[0] || 'পাঠক';

  const handleNav = (view: AppView, sectionId?: string) => {
    setMobileOpen(false);
    setAccountOpen(false);
    onNavigate(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAFBF9]/95 backdrop-blur-sm border-b border-[#D9E2D7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Logo */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          aria-label="AIFamily মূল পাতা"
          className="flex items-center shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C4121A]"
        >
          <img
            src="/assets/aistudio/image2_d78ccd59.png"
            alt="AIFamily"
            className="h-8 sm:h-9 w-auto object-contain"
          />
        </button>

        {/* Zone 2: 4 Concise Single-Line Navigation Links */}
        <nav
          aria-label="প্রধান নেভিগেশন"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A594B]"
        >
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer hover:text-[#143D1B] ${
              currentView === 'home'
                ? 'text-[#143D1B] underline underline-offset-8 decoration-[#C4121A] decoration-2'
                : ''
            }`}
          >
            জার্নাল
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', 'popular-carousel')}
            className="whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer hover:text-[#143D1B]"
          >
            জনপ্রিয়
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', 'category-archive')}
            className="whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer hover:text-[#143D1B]"
          >
            বিভাগসমূহ
          </button>
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer hover:text-[#143D1B] ${
              currentView === 'admin'
                ? 'text-[#143D1B] underline underline-offset-8 decoration-[#C4121A] decoration-2'
                : ''
            }`}
          >
            অ্যাডমিন স্টুডিও
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0 relative">
          {!user ? (
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2 bg-[#143D1B] text-[#FAFBF9] text-sm font-medium hover:bg-[#C4121A] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4121A]"
            >
              {signingIn ? 'সাইন ইন হচ্ছে...' : 'সাইন ইন'}
            </button>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((prev) => !prev)}
                className="px-4 py-2 border border-[#143D1B]/30 bg-white text-[#143D1B] text-sm font-medium hover:border-[#C4121A] hover:text-[#C4121A] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4121A]"
              >
                {firstName}
              </button>
              {accountOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-[#D9E2D7] shadow-lg p-3 z-50">
                  <div className="pb-2.5 mb-2.5 border-b border-[#E6ECE4]">
                    <p className="text-sm font-medium text-[#162017] truncate">
                      {user.displayName || 'পাঠক'}
                    </p>
                    <p className="text-xs text-[#647465] truncate">
                      {user.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNav('library')}
                    className="w-full text-left px-2.5 py-2 text-sm text-[#162017] hover:bg-[#F1F5F0] transition-colors cursor-pointer"
                  >
                    আনলকড লাইব্রেরি
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('admin')}
                    className="w-full text-left px-2.5 py-2 text-sm text-[#162017] hover:bg-[#F1F5F0] transition-colors cursor-pointer"
                  >
                    অ্যাডমিন স্টুডিও
                  </button>
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => {
                      setAccountOpen(false);
                      void switchAccount();
                    }}
                    className="w-full text-left px-2.5 py-2 text-sm text-[#143D1B] hover:bg-[#F1F5F0] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    অন্য অ্যাকাউন্ট ব্যবহার করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      void signOut();
                    }}
                    className="w-full text-left px-2.5 py-2 text-sm text-[#C4121A] hover:bg-[#F1F5F0] transition-colors cursor-pointer mt-1 border-t border-[#E6ECE4] pt-2.5"
                  >
                    সাইন আউট
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            aria-label="নেভিগেশন মেনু খুলুন বা বন্ধ করুন"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2.5 text-[#143D1B] hover:bg-[#F1F5F0] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#D9E2D7] bg-[#FAFBF9] px-4 py-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="text-left py-2.5 px-3 text-sm font-medium text-[#162017] hover:bg-[#F1F5F0]"
          >
            জার্নাল
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', 'popular-carousel')}
            className="text-left py-2.5 px-3 text-sm font-medium text-[#162017] hover:bg-[#F1F5F0]"
          >
            জনপ্রিয়
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', 'category-archive')}
            className="text-left py-2.5 px-3 text-sm font-medium text-[#162017] hover:bg-[#F1F5F0]"
          >
            বিভাগসমূহ
          </button>
          <button
            type="button"
            onClick={() => handleNav('library')}
            className="text-left py-2.5 px-3 text-sm font-medium text-[#162017] hover:bg-[#F1F5F0]"
          >
            আনলকড লাইব্রেরি
          </button>
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className="text-left py-2.5 px-3 text-sm font-medium text-[#C4121A] hover:bg-[#F1F5F0]"
          >
            অ্যাডমিন স্টুডিও
          </button>
        </div>
      )}
      {/* Auth Error Bar */}
      {authError && (
        <div
          role="alert"
          className="border-t border-[#C4121A]/25 bg-[#FFF6F6] px-4 sm:px-8 py-2.5"
        >
          <div className="max-w-7xl mx-auto flex items-start justify-between gap-4 text-xs sm:text-sm text-[#C4121A]">
            <p className="leading-relaxed">{authError}</p>
            <button
              type="button"
              onClick={clearAuthError}
              aria-label="ত্রুটি বার্তা বন্ধ করুন"
              className="p-1 hover:bg-[#C4121A]/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
