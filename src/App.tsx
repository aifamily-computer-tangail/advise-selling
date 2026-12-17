/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { db } from './lib/firebase';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppView, Navbar } from './components/Navbar';
import { FeatureShowcase } from './components/FeatureShowcase';
import { PopularCarousel } from './components/PopularCarousel';
import { ArticleGrid } from './components/ArticleGrid';
import { PostReader } from './components/PostReader';
import { UnlockedLibrary } from './components/UnlockedLibrary';
import { AdminDashboard, AdminTab } from './components/AdminDashboard';
import {
  BlogPost,
  Category,
  PurchaseRecord,
  SiteSettings,
} from './types/blog';
import {
  DEFAULT_SITE_SETTINGS,
  LEGACY_CATEGORY_IDS,
  LEGACY_POST_IDS,
  STARTER_CATEGORIES,
  STARTER_POSTS,
  seedJournalDatabase,
} from './data/starterData';

function JournalApp() {
  const { user, authReady, isAdmin } = useAuth();
  const [view, setView] = useState<AppView>('home');
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('feature');
  const [activePostId, setActivePostId] = useState<string | null>(null);

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(
    STARTER_CATEGORIES.map((c) => ({ ...c }))
  );
  const [posts, setPosts] = useState<BlogPost[]>(
    STARTER_POSTS.map((b) => ({ ...b.post }))
  );
  const [isLiveFirestore, setIsLiveFirestore] = useState(false);
  const [loadingContent, setLoadingContent] = useState(true);
  const [syncingDatabase, setSyncingDatabase] = useState(false);
  const [userPurchases, setUserPurchases] = useState<PurchaseRecord[]>([]);

  const loadPublicContent = useCallback(async () => {
    setLoadingContent(true);
    try {
      const [settingsSnap, catSnap, postSnap] = await Promise.all([
        getDoc(doc(db, 'siteSettings', 'homepage')),
        getDocs(
          query(
            collection(db, 'categories'),
            where('orderIndex', '>=', 0),
            orderBy('orderIndex', 'asc'),
            limit(50)
          )
        ),
        getDocs(
          isAdmin
            ? query(collection(db, 'posts'), limit(50))
            : query(
                collection(db, 'posts'),
                where('isPublished', '==', true),
                limit(50)
              )
        ),
      ]);

      const loadedPostIds = postSnap.docs.map((d) => d.id);
      const onlyLegacyPosts =
        !postSnap.empty &&
        loadedPostIds.every((id) => LEGACY_POST_IDS.includes(id));

      const loadedCatIds = catSnap.docs.map((d) => d.id);
      const onlyLegacyCats =
        !catSnap.empty &&
        loadedCatIds.every((id) => LEGACY_CATEGORY_IDS.includes(id));

      const hasActiveBusinessPosts = !postSnap.empty && !onlyLegacyPosts;

      if (hasActiveBusinessPosts) {
        setIsLiveFirestore(true);
        if (settingsSnap.exists()) {
          const remoteSettings = settingsSnap.data() as SiteSettings;
          if (!LEGACY_POST_IDS.includes(remoteSettings.featurePostId)) {
            setSettings(remoteSettings);
          } else {
            setSettings(DEFAULT_SITE_SETTINGS);
          }
        }
        if (!catSnap.empty && !onlyLegacyCats) {
          setCategories(
            catSnap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Category, 'id'>),
            }))
          );
        } else {
          setCategories(STARTER_CATEGORIES.map((c) => ({ ...c })));
        }
        setPosts(
          postSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<BlogPost, 'id'>),
          }))
        );
      } else {
        setIsLiveFirestore(false);
        if (settingsSnap.exists()) {
          const remoteSettings = settingsSnap.data() as SiteSettings;
          if (!LEGACY_POST_IDS.includes(remoteSettings.featurePostId)) {
            setSettings(remoteSettings);
          } else {
            setSettings(DEFAULT_SITE_SETTINGS);
          }
        } else {
          setSettings(DEFAULT_SITE_SETTINGS);
        }
        setCategories(STARTER_CATEGORIES.map((c) => ({ ...c })));
        setPosts(STARTER_POSTS.map((b) => ({ ...b.post })));
      }
    } catch {
      // Fallback gracefully to starter preview content if initial read fails
      setIsLiveFirestore(false);
      setSettings(DEFAULT_SITE_SETTINGS);
      setCategories(STARTER_CATEGORIES.map((c) => ({ ...c })));
      setPosts(STARTER_POSTS.map((b) => ({ ...b.post })));
    } finally {
      setLoadingContent(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!authReady) return;
    void loadPublicContent();
  }, [authReady, loadPublicContent]);

  useEffect(() => {
    if (!authReady || !user) {
      setUserPurchases([]);
      return;
    }

    let active = true;
    async function loadReaderPurchases() {
      if (!user) return;
      try {
        const snap = await getDocs(
          query(
            collection(db, 'purchases'),
            where('userId', '==', user.uid),
            limit(100)
          )
        );
        if (active) {
          setUserPurchases(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<PurchaseRecord, 'id'>),
            }))
          );
        }
      } catch {
        if (active) setUserPurchases([]);
      }
    }

    void loadReaderPurchases();
    return () => {
      active = false;
    };
  }, [authReady, user]);

  const unlockedPostIds = useMemo(() => {
    return new Set(
      userPurchases
        .filter((p) => p.status === 'completed')
        .map((p) => p.postId)
    );
  }, [userPurchases]);

  const visiblePosts = useMemo(() => {
    return posts.filter((p) => p.isPublished);
  }, [posts]);

  const popularPosts = useMemo(() => {
    const flagged = visiblePosts.filter((p) => p.isPopular);
    return flagged.length > 0 ? flagged : visiblePosts.slice(0, 4);
  }, [visiblePosts]);

  const featuredPost = useMemo(() => {
    if (!settings.featurePostId) return undefined;
    return visiblePosts.find((p) => p.id === settings.featurePostId);
  }, [visiblePosts, settings.featurePostId]);

  const activePost = useMemo(() => {
    if (!activePostId) return null;
    return posts.find((p) => p.id === activePostId) || null;
  }, [posts, activePostId]);

  const activePurchase = useMemo(() => {
    if (!activePost) return undefined;
    return userPurchases.find(
      (p) => p.postId === activePost.id && p.status === 'completed'
    );
  }, [activePost, userPurchases]);

  const handleNavigate = (nextView: AppView, sectionId?: string) => {
    setView(nextView);
    if (nextView !== 'post') {
      setActivePostId(null);
    }
    if (nextView === 'admin') {
      setAdminInitialTab('feature');
    }
    if (sectionId) {
      window.setTimeout(() => {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleSelectPost = (post: BlogPost) => {
    setActivePostId(post.id);
    setView('post');
  };

  const handleSeedDatabase = async () => {
    setSyncingDatabase(true);
    try {
      await seedJournalDatabase();
      await loadPublicContent();
    } finally {
      setSyncingDatabase(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBF9] text-[#162017]">
      <Navbar currentView={view} onNavigate={handleNavigate} />

      <main className="flex-1">
        {view === 'home' && isAdmin && !isLiveFirestore && (
          <div className="bg-[#143D1B] text-[#FAFBF9] border-b border-[#0E2B13]">
            <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <span>
                All 9 Money &amp; Business posts are loaded in preview. Publish
                them to Firestore so readers can unlock paid issues with bKash
                &amp; Rocket.
              </span>
              <button
                type="button"
                disabled={syncingDatabase}
                onClick={() => void handleSeedDatabase()}
                className="px-4 py-1.5 bg-[#C4121A] text-white font-medium hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
              >
                {syncingDatabase
                  ? 'Publishing 9 Posts...'
                  : 'Publish 9 Posts to Database'}
              </button>
            </div>
          </div>
        )}

        {view === 'home' && (
          <>
            <FeatureShowcase
              settings={settings}
              featuredPost={featuredPost}
              isAdmin={isAdmin}
              onReadPost={handleSelectPost}
              onExploreArchive={() =>
                document
                  .getElementById('category-archive')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }
              onEditFeature={() => {
                setAdminInitialTab('feature');
                setView('admin');
              }}
            />

            {loadingContent && posts.length === 0 ? (
              <div className="py-20 text-center text-sm text-[#647465]">
                Loading editorial dispatches...
              </div>
            ) : (
              <>
                <PopularCarousel
                  posts={popularPosts}
                  unlockedPostIds={unlockedPostIds}
                  onSelectPost={handleSelectPost}
                />

                <ArticleGrid
                  posts={visiblePosts}
                  categories={categories}
                  unlockedPostIds={unlockedPostIds}
                  onSelectPost={handleSelectPost}
                />
              </>
            )}
          </>
        )}

        {view === 'post' && activePost && (
          <PostReader
            post={activePost}
            settings={settings}
            purchase={activePurchase}
            isLiveFirestore={isLiveFirestore}
            onBack={() => handleNavigate('home')}
            onPurchaseSaved={(newPurchase) => {
              setUserPurchases((prev) => [
                newPurchase,
                ...prev.filter((p) => p.id !== newPurchase.id),
              ]);
            }}
            onInitializeFirestore={handleSeedDatabase}
          />
        )}

        {view === 'library' && (
          <UnlockedLibrary
            purchases={userPurchases}
            posts={visiblePosts}
            onSelectPost={handleSelectPost}
            onBack={() => handleNavigate('home')}
          />
        )}

        {view === 'admin' && (
          <AdminDashboard
            settings={settings}
            posts={posts}
            categories={categories}
            isLiveFirestore={isLiveFirestore}
            initialTab={adminInitialTab}
            onBackToBlog={() => handleNavigate('home')}
            onRefreshData={loadPublicContent}
            onSeedDatabase={handleSeedDatabase}
          />
        )}
      </main>

      <footer className="border-t border-[#D9E2D7] bg-[#F1F5F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#4A594B]">
          <div className="flex flex-wrap items-center gap-4">
            <img
              src="/assets/aistudio/image2_d78ccd59.png"
              alt="AIFamily"
              className="h-6 w-auto object-contain"
            />
            <span>
              Independent money &amp; business briefings · Supported via bKash
              &amp; Rocket
            </span>
          </div>
          <div className="flex items-center gap-5 font-medium">
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="hover:text-[#C4121A] cursor-pointer"
            >
              Journal
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('library')}
              className="hover:text-[#C4121A] cursor-pointer"
            >
              Unlocked Library
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className="hover:text-[#C4121A] cursor-pointer"
            >
              Admin Studio
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <JournalApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
