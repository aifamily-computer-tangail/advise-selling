import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import { BlogPost, SiteSettings } from '../types/blog';
import { ResilientImage } from './ResilientImage';

interface FeatureShowcaseProps {
  settings: SiteSettings;
  featuredPost?: BlogPost;
  isAdmin: boolean;
  onReadPost: (post: BlogPost) => void;
  onExploreArchive: () => void;
  onEditFeature: () => void;
}

export function FeatureShowcase({
  settings,
  featuredPost,
  isAdmin,
  onReadPost,
  onExploreArchive,
  onEditFeature,
}: FeatureShowcaseProps) {
  const handlePrimaryAction = () => {
    if (featuredPost) {
      onReadPost(featuredPost);
    } else {
      onExploreArchive();
    }
  };

  return (
    <section className="border-b border-[#D9E2D7] bg-[#FAFBF9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#C4121A] font-medium mb-4">
                {settings.featureKicker}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#143D1B] leading-[1.1] text-balance mb-5">
                {settings.featureTitle}
              </h1>
              <p className="text-base sm:text-lg text-[#4A594B] leading-relaxed max-w-xl mb-8">
                {settings.featureSubtitle}
              </p>
            </div>

            <div className="pt-4 border-t border-[#D9E2D7] flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="inline-flex items-center gap-3 px-6 py-3 bg-[#143D1B] text-[#FAFBF9] text-sm font-medium hover:bg-[#C4121A] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4121A]"
              >
                <span>
                  {featuredPost ? 'Read Featured Monograph' : 'Browse Archive'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {featuredPost && (
                <div className="text-xs text-[#647465] flex items-center gap-2">
                  <span className="text-[#143D1B] font-medium">
                    {featuredPost.categoryName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {featuredPost.readTimeMinutes} min read
                  </span>
                  {featuredPost.isPaywalled && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-[#C4121A] font-semibold">
                        ৳{featuredPost.priceBdt}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Admin-Controlled Feature Image Column */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="relative overflow-hidden bg-[#E6ECE4] border border-[#D9E2D7] aspect-[16/9] lg:aspect-auto lg:flex-1 min-h-[280px] sm:min-h-[380px]">
              <ResilientImage
                src={settings.featureImageUrl}
                alt={settings.featureTitle}
                fallbackTitle={settings.featureTitle}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-4 text-xs text-[#647465]">
              <span className="italic">
                Plate I — {settings.featureTitle}
              </span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={onEditFeature}
                  className="inline-flex items-center gap-1.5 text-[#C4121A] hover:underline font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Change Feature Image</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
