import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Lock, Pause, Play } from 'lucide-react';
import { BlogPost } from '../types/blog';
import { ResilientImage } from './ResilientImage';

interface PopularCarouselProps {
  posts: BlogPost[];
  unlockedPostIds: Set<string>;
  onSelectPost: (post: BlogPost) => void;
}

function useVisibleColumns(): number {
  const [cols, setCols] = useState<number>(() => {
    if (typeof window === 'undefined') return 3;
    if (window.innerWidth >= 1024) return 3;
    if (window.innerWidth >= 768) return 2;
    return 1;
  });

  useEffect(() => {
    const updateCols = () => {
      if (window.innerWidth >= 1024) setCols(3);
      else if (window.innerWidth >= 768) setCols(2);
      else setCols(1);
    };
    window.addEventListener('resize', updateCols);
    return () => window.removeEventListener('resize', updateCols);
  }, []);

  return cols;
}

export function PopularCarousel({
  posts,
  unlockedPostIds,
  onSelectPost,
}: PopularCarouselProps) {
  const visibleCount = useVisibleColumns();
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [hovered, setHovered] = useState(false);

  const safePosts = posts.slice(0, 9);
  const total = safePosts.length;
  const maxIndex = Math.max(0, total - visibleCount);

  useEffect(() => {
    if (activeIndex > maxIndex) {
      setActiveIndex(maxIndex);
    }
  }, [activeIndex, maxIndex]);

  useEffect(() => {
    if (maxIndex === 0 || !autoPlay || hovered) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 3000);
    return () => window.clearInterval(timer);
  }, [maxIndex, autoPlay, hovered]);

  if (total === 0) return null;

  const goPrev = () => {
    if (maxIndex === 0) return;
    setActiveIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  const goNext = () => {
    if (maxIndex === 0) return;
    setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  const rangeStart = activeIndex + 1;
  const rangeEnd = Math.min(total, activeIndex + visibleCount);

  return (
    <section
      id="popular-carousel"
      className="border-b border-[#D9E2D7] bg-[#F1F5F0]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 lg:py-16">
        {/* Section Header + Controls */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs tracking-wide text-[#C4121A] font-medium mb-1.5">
              বাছাইকৃত শীর্ষ রচনা
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#143D1B]">
              জনপ্রিয় নিবন্ধসমূহ
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs tabular-nums text-[#4A594B] mr-1">
              {String(rangeStart).padStart(2, '0')}–
              {String(rangeEnd).padStart(2, '0')} /{' '}
              {String(total).padStart(2, '0')}
            </span>
            <div className="flex items-center gap-2">
              {maxIndex > 0 && (
                <button
                  type="button"
                  aria-label={
                    autoPlay ? 'অটো-স্ক্রল বন্ধ করুন' : 'অটো-স্ক্রল চালু করুন'
                  }
                  onClick={() => setAutoPlay((prev) => !prev)}
                  className="w-11 h-11 flex items-center justify-center border border-[#C2CFC0] bg-white text-[#143D1B] hover:border-[#C4121A] hover:text-[#C4121A] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4121A]"
                >
                  {autoPlay ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                </button>
              )}
              <button
                type="button"
                aria-label="আগের জনপ্রিয় নিবন্ধসমূহ"
                onClick={goPrev}
                disabled={maxIndex === 0}
                className="w-11 h-11 flex items-center justify-center border border-[#C2CFC0] bg-white text-[#143D1B] hover:border-[#C4121A] hover:text-[#C4121A] disabled:opacity-40 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4121A]"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="পরবর্তী জনপ্রিয় নিবন্ধসমূহ"
                onClick={goNext}
                disabled={maxIndex === 0}
                className="w-11 h-11 flex items-center justify-center border border-[#C2CFC0] bg-white text-[#143D1B] hover:border-[#C4121A] hover:text-[#C4121A] disabled:opacity-40 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4121A]"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 3-Column Horizontal Carousel Viewport */}
        <div
          className="overflow-hidden"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          <div className="-mx-3">
            <div
              className="w-full flex transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{
                transform: `translateX(-${(activeIndex * 100) / visibleCount}%)`,
              }}
            >
              {safePosts.map((post) => {
                const isUnlocked =
                  !post.isPaywalled || unlockedPostIds.has(post.id);

                return (
                  <div
                    key={post.id}
                    className="px-3 box-border shrink-0 flex"
                    style={{ width: `${100 / visibleCount}%` }}
                  >
                    <article
                      onClick={() => onSelectPost(post)}
                      className="group w-full bg-white border border-[#D9E2D7] hover:border-[#143D1B] transition-colors flex flex-col cursor-pointer"
                    >
                      <div className="aspect-[4/3] bg-[#E6ECE4] overflow-hidden border-b border-[#D9E2D7]">
                        <ResilientImage
                          src={post.coverImage}
                          alt={post.title}
                          fallbackTitle={post.title}
                          className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                        />
                      </div>

                      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#647465] mb-3">
                            <span className="text-[#C4121A] font-medium">
                              {post.categoryName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {post.readTimeMinutes} মিনিট পাঠ
                            </span>
                            <span aria-hidden="true">·</span>
                            {post.isPaywalled ? (
                              isUnlocked ? (
                                <span className="inline-flex items-center gap-1 text-[#143D1B] font-medium">
                                  <Check className="w-3 h-3" />
                                  আনলকড
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#162017] font-medium">
                                  <Lock className="w-3 h-3 text-[#C4121A]" />
                                  ৳{post.priceBdt}
                                </span>
                              )
                            ) : (
                              <span className="text-[#143D1B]">বিনামূল্যে</span>
                            )}
                          </div>

                          <h3 className="font-display text-xl font-semibold text-[#143D1B] leading-snug text-balance mb-2.5 group-hover:text-[#C4121A] transition-colors line-clamp-2">
                            {post.title}
                          </h3>

                          <p className="text-sm text-[#4A594B] leading-relaxed line-clamp-2 mb-5">
                            {post.excerpt}
                          </p>
                        </div>

                        <div className="pt-4 border-t border-[#E6ECE4] flex items-center justify-between gap-3">
                          <span className="text-xs text-[#647465] truncate">
                            {post.authorName}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143D1B] group-hover:text-[#C4121A] whitespace-nowrap shrink-0">
                            <span>নিবন্ধ পড়ুন</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Slide Position Bars */}
        {maxIndex > 0 && (
          <div className="mt-6 flex items-center justify-center gap-2">
            {Array.from({ length: maxIndex + 1 }).map((_, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`জনপ্রিয় নিবন্ধ স্লাইড ${idx + 1} দেখুন`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 transition-all cursor-pointer ${
                    isActive
                      ? 'w-8 bg-[#C4121A]'
                      : 'w-4 bg-[#C2CFC0] hover:bg-[#143D1B]'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
