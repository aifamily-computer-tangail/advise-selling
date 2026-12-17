import { useMemo, useState } from 'react';
import { Lock, Search, Check } from 'lucide-react';
import { BlogPost, Category } from '../types/blog';
import { ResilientImage } from './ResilientImage';

interface ArticleGridProps {
  posts: BlogPost[];
  categories: Category[];
  unlockedPostIds: Set<string>;
  onSelectPost: (post: BlogPost) => void;
}

export function ArticleGrid({
  posts,
  categories,
  unlockedPostIds,
  onSelectPost,
}: ArticleGridProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesCat =
        selectedCategoryId === 'all' || post.categoryId === selectedCategoryId;
      const matchesQuery =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.categoryName.toLowerCase().includes(q) ||
        post.authorName.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [posts, selectedCategoryId, searchQuery]);

  return (
    <section id="category-archive" className="bg-[#FAFBF9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 lg:py-16">
        {/* Archive Heading & Search */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#D9E2D7]">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#C4121A] font-medium mb-1.5">
              Archive by Department
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#143D1B]">
              Essays &amp; Field Reports
            </h2>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#647465] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles or authors..."
              aria-label="Search blog posts"
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#C2CFC0] text-sm text-[#162017] placeholder:text-[#647465] focus:outline-none focus:border-[#143D1B]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter posts by category"
          className="flex flex-wrap items-center gap-2 py-6"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategoryId === 'all'}
            onClick={() => setSelectedCategoryId('all')}
            className={`px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              selectedCategoryId === 'all'
                ? 'bg-[#143D1B] text-[#FAFBF9] border-[#143D1B]'
                : 'bg-white text-[#4A594B] border-[#D9E2D7] hover:border-[#C4121A] hover:text-[#C4121A]'
            }`}
          >
            All Essays
          </button>

          {categories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-[#143D1B] text-[#FAFBF9] border-[#143D1B]'
                    : 'bg-white text-[#4A594B] border-[#D9E2D7] hover:border-[#C4121A] hover:text-[#C4121A]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Posts Grid */}
        {filteredPosts.length === 0 ? (
          <div className="py-16 text-center border border-[#D9E2D7] bg-white">
            <p className="font-display text-xl text-[#143D1B] mb-2">
              No essays match your current filter
            </p>
            <p className="text-sm text-[#647465] mb-5">
              Try selecting another category or clearing your search query.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryId('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 border border-[#143D1B] text-sm font-medium text-[#143D1B] hover:bg-[#143D1B] hover:text-white transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-2">
            {filteredPosts.map((post) => {
              const isUnlocked =
                !post.isPaywalled || unlockedPostIds.has(post.id);

              return (
                <article
                  key={post.id}
                  onClick={() => onSelectPost(post)}
                  className="group bg-white border border-[#D9E2D7] hover:border-[#143D1B] transition-colors flex flex-col cursor-pointer"
                >
                  <div className="aspect-[4/3] bg-[#E6ECE4] overflow-hidden border-b border-[#D9E2D7]">
                    <ResilientImage
                      src={post.coverImage}
                      alt={post.title}
                      fallbackTitle={post.title}
                      className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#647465] mb-3">
                        <span className="text-[#C4121A] font-medium">
                          {post.categoryName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {post.readTimeMinutes} min read
                        </span>
                        <span aria-hidden="true">·</span>
                        {post.isPaywalled ? (
                          isUnlocked ? (
                            <span className="inline-flex items-center gap-1 text-[#143D1B] font-medium">
                              <Check className="w-3 h-3" />
                              Unlocked
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#162017] font-medium">
                              <Lock className="w-3 h-3 text-[#C4121A]" />
                              ৳{post.priceBdt}
                            </span>
                          )
                        ) : (
                          <span className="text-[#143D1B]">Free Essay</span>
                        )}
                      </div>

                      <h3 className="font-display text-xl font-semibold text-[#162017] leading-snug text-balance mb-2.5 group-hover:text-[#C4121A] transition-colors">
                        {post.title}
                      </h3>

                      <p className="text-sm text-[#4A594B] leading-relaxed line-clamp-3 mb-5">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#E6ECE4] flex items-center justify-between text-xs text-[#647465]">
                      <span>{post.authorName}</span>
                      <span>{post.publishedAt}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
