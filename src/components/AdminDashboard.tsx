import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Image as ImageIcon,
  Lock,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Edit3,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import {
  BlogPost,
  Category,
  PurchaseRecord,
  PurchaseStatus,
  SiteSettings,
} from '../types/blog';
import { EDITORIAL_IMAGE_PRESETS } from '../data/starterData';
import { ResilientImage } from './ResilientImage';

export type AdminTab = 'feature' | 'posts' | 'categories' | 'payments';

interface AdminDashboardProps {
  settings: SiteSettings;
  posts: BlogPost[];
  categories: Category[];
  isLiveFirestore: boolean;
  initialTab?: AdminTab;
  onBackToBlog: () => void;
  onRefreshData: () => Promise<void>;
  onSeedDatabase: () => Promise<void>;
}

const BD_PHONE_REGEX = /^01[3-9][0-9]{8}$/;
const BD_ROCKET_REGEX = /^01[3-9][0-9]{8,9}$/;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function AdminDashboard({
  settings,
  posts,
  categories,
  isLiveFirestore,
  initialTab = 'feature',
  onBackToBlog,
  onRefreshData,
  onSeedDatabase,
}: AdminDashboardProps) {
  const {
    user,
    isAdmin,
    signingIn,
    authError,
    signInWithGoogle,
    switchAccount,
    signOut,
  } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);

  // Feature Image & Wallet Settings State
  const [featureForm, setFeatureForm] = useState<SiteSettings>(settings);
  const [savingFeature, setSavingFeature] = useState(false);

  // Post Editor State
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [showPostForm, setShowPostForm] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postSlug, setPostSlug] = useState('');
  const [postCategoryId, setPostCategoryId] = useState('');
  const [postExcerpt, setPostExcerpt] = useState('');
  const [postCoverImage, setPostCoverImage] = useState(
    EDITORIAL_IMAGE_PRESETS[0].url
  );
  const [postFreeContent, setPostFreeContent] = useState('');
  const [postLockedContent, setPostLockedContent] = useState('');
  const [postIsPaywalled, setPostIsPaywalled] = useState(true);
  const [postPriceBdt, setPostPriceBdt] = useState(120);
  const [postIsPopular, setPostIsPopular] = useState(false);
  const [postIsPublished, setPostIsPublished] = useState(true);
  const [postAuthorName, setPostAuthorName] = useState('M Shahid Islam');
  const [postReadTime, setPostReadTime] = useState(7);
  const [postPublishedAt, setPostPublishedAt] = useState('১৬ ডিসেম্বর ২০২৬');
  const [savingPost, setSavingPost] = useState(false);

  // Category Form State
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState(1);
  const [savingCat, setSavingCat] = useState(false);

  // Payments Ledger State
  const [allPurchases, setAllPurchases] = useState<PurchaseRecord[]>([]);
  const [loadingPurchases, setLoadingPurchases] = useState(false);
  const [purchaseFilter, setPurchaseFilter] = useState<'all' | PurchaseStatus>('all');
  const [updatingPurchaseId, setUpdatingPurchaseId] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setFeatureForm(settings);
  }, [settings]);

  useEffect(() => {
    if (!postCategoryId && categories.length > 0) {
      setPostCategoryId(categories[0].id);
    }
  }, [categories, postCategoryId]);

  const loadAllPurchases = async () => {
    if (!isAdmin) return;
    setLoadingPurchases(true);
    try {
      const q = query(
        collection(db, 'purchases'),
        orderBy('createdAt', 'desc'),
        limit(100)
      );
      const snap = await getDocs(q);
      const list: PurchaseRecord[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PurchaseRecord, 'id'>),
      }));
      setAllPurchases(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'purchases');
    } finally {
      setLoadingPurchases(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAllPurchases();
    }
  }, [isAdmin, activeTab]);

  const revenueStats = useMemo(() => {
    return allPurchases.reduce(
      (acc, p) => {
        if (p.status === 'pending') {
          acc.pendingCount += 1;
          return acc;
        }
        if (p.status !== 'completed') return acc;
        acc.total += p.amountBdt;
        acc.count += 1;
        if (p.method === 'bkash') acc.bkash += p.amountBdt;
        if (p.method === 'rocket') acc.rocket += p.amountBdt;
        return acc;
      },
      { total: 0, bkash: 0, rocket: 0, count: 0, pendingCount: 0 }
    );
  }, [allPurchases]);

  const filteredPurchases = useMemo(() => {
    if (purchaseFilter === 'all') return allPurchases;
    return allPurchases.filter((p) => p.status === purchaseFilter);
  }, [allPurchases, purchaseFilter]);

  const showToast = (msg: string) => {
    setErrorNotice(null);
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice(null), 4000);
  };

  const handleSeed = async () => {
    setSeeding(true);
    setErrorNotice(null);
    try {
      await onSeedDatabase();
      showToast('৯টি বাংলা নিবন্ধ, বিভাগ ও ফিচার ছবি ডাটাবেসে প্রকাশিত হয়েছে।');
    } catch (err) {
      setErrorNotice(
        err instanceof Error ? err.message : 'ডাটাবেসে তথ্য প্রকাশ করা যায়নি।'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveFeature = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNotice(null);

    if (!BD_PHONE_REGEX.test(featureForm.bkashNumber.trim())) {
      setErrorNotice('বিকাশ নম্বরটি সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর হতে হবে (01XXXXXXXXX)।');
      return;
    }
    if (!BD_ROCKET_REGEX.test(featureForm.rocketNumber.trim())) {
      setErrorNotice('রকেট নম্বরটি ১১–১২ সংখ্যার সঠিক নম্বর হতে হবে (01XXXXXXXXX)।');
      return;
    }

    setSavingFeature(true);
    try {
      await setDoc(doc(db, 'siteSettings', 'homepage'), {
        featureImageUrl: featureForm.featureImageUrl.trim(),
        featureKicker: featureForm.featureKicker.trim(),
        featureTitle: featureForm.featureTitle.trim(),
        featureSubtitle: featureForm.featureSubtitle.trim(),
        featurePostId: featureForm.featurePostId.trim(),
        bkashNumber: featureForm.bkashNumber.trim(),
        rocketNumber: featureForm.rocketNumber.trim(),
        updatedAt: serverTimestamp(),
      });
      await onRefreshData();
      showToast('হোমপেজের ফিচার ছবি ও পেমেন্ট ওয়ালেট সংরক্ষিত হয়েছে।');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteSettings/homepage');
    } finally {
      setSavingFeature(false);
    }
  };

  const openNewPostForm = () => {
    setEditingPostId(null);
    setPostTitle('');
    setPostSlug('');
    setPostCategoryId(categories[0]?.id || '');
    setPostExcerpt('');
    setPostCoverImage(EDITORIAL_IMAGE_PRESETS[1].url);
    setPostFreeContent('');
    setPostLockedContent('');
    setPostIsPaywalled(true);
    setPostPriceBdt(120);
    setPostIsPopular(false);
    setPostIsPublished(true);
    setPostAuthorName('M Shahid Islam');
    setPostReadTime(6);
    setPostPublishedAt('১৬ ডিসেম্বর ২০২৬');
    setShowPostForm(true);
  };

  const openEditPostForm = async (post: BlogPost) => {
    setEditingPostId(post.id);
    setPostTitle(post.title);
    setPostSlug(post.slug);
    setPostCategoryId(post.categoryId);
    setPostExcerpt(post.excerpt);
    setPostCoverImage(post.coverImage);
    setPostFreeContent(post.freeContent);
    setPostIsPaywalled(post.isPaywalled);
    setPostPriceBdt(post.priceBdt);
    setPostIsPopular(post.isPopular);
    setPostIsPublished(post.isPublished);
    setPostAuthorName(post.authorName);
    setPostReadTime(post.readTimeMinutes);
    setPostPublishedAt(post.publishedAt);
    setPostLockedContent('');
    setShowPostForm(true);

    if (isLiveFirestore) {
      try {
        const premSnap = await getDoc(
          doc(db, 'posts', post.id, 'premium', 'content')
        );
        if (premSnap.exists()) {
          const data = premSnap.data() as { lockedContent?: string };
          setPostLockedContent(data.lockedContent || '');
        }
      } catch {
        // Ignore if not created yet
      }
    }
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNotice(null);

    const matchedCat = categories.find((c) => c.id === postCategoryId);
    if (!matchedCat) {
      setErrorNotice('প্রথমে একটি বিভাগ নির্বাচন বা তৈরি করুন।');
      return;
    }

    const cleanTitle = postTitle.trim();
    const asciiSlug = slugify(postSlug || cleanTitle);
    const cleanSlug = asciiSlug || `post-${Date.now().toString(36)}`;
    const cleanFree = postFreeContent.trim();
    const cleanExcerpt = postExcerpt.trim();

    if (cleanTitle.length < 3) {
      setErrorNotice('নিবন্ধের শিরোনাম অন্তত ৩ অক্ষরের হতে হবে।');
      return;
    }
    if (cleanExcerpt.length < 10) {
      setErrorNotice('সারসংক্ষেপ অন্তত ১০ অক্ষরের হতে হবে।');
      return;
    }
    if (cleanFree.length < 20) {
      setErrorNotice('বিনামূল্যে পড়ার প্রিভিউ অংশ অন্তত ২০ অক্ষরের হতে হবে।');
      return;
    }
    if (postIsPaywalled && (postPriceBdt < 1 || postPriceBdt > 10000)) {
      setErrorNotice('পেওয়াল মূল্য ৳১ থেকে ৳১০,০০০ টাকার মধ্যে হতে হবে।');
      return;
    }

    setSavingPost(true);
    try {
      if (!isLiveFirestore) {
        await onSeedDatabase();
      }

      const targetId =
        editingPostId || `post-${cleanSlug}-${Date.now().toString(36)}`;
      const batch = writeBatch(db);
      const postRef = doc(db, 'posts', targetId);
      const premRef = doc(db, 'posts', targetId, 'premium', 'content');

      const basePayload = {
        title: cleanTitle.slice(0, 180),
        slug: cleanSlug,
        categoryId: matchedCat.id,
        categoryName: matchedCat.name,
        excerpt: cleanExcerpt.slice(0, 400),
        coverImage: postCoverImage.trim().slice(0, 500),
        freeContent: cleanFree.slice(0, 25000),
        isPaywalled: postIsPaywalled,
        priceBdt: postIsPaywalled ? Math.round(postPriceBdt) : 0,
        isPopular: postIsPopular,
        isPublished: postIsPublished,
        authorName: postAuthorName.trim().slice(0, 100) || 'M Shahid Islam',
        readTimeMinutes: Math.max(1, Math.min(120, Math.round(postReadTime))),
        publishedAt: postPublishedAt.trim().slice(0, 40) || '১৬ ডিসেম্বর ২০২৬',
        updatedAt: serverTimestamp(),
      };

      if (editingPostId) {
        batch.update(postRef, basePayload);
      } else {
        batch.set(postRef, {
          ...basePayload,
          createdAt: serverTimestamp(),
        });
      }

      batch.set(premRef, {
        lockedContent: postLockedContent.trim().slice(0, 40000),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setShowPostForm(false);
      setEditingPostId(null);
      await onRefreshData();
      showToast(editingPostId ? 'নিবন্ধ হালনাগাদ হয়েছে।' : 'নতুন নিবন্ধ প্রকাশিত হয়েছে।');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'posts');
    } finally {
      setSavingPost(false);
    }
  };

  const handleTogglePostField = async (
    post: BlogPost,
    field: 'isPopular' | 'isPublished'
  ) => {
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        [field]: !post[field],
        updatedAt: serverTimestamp(),
      });
      await onRefreshData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `posts/${post.id}`);
    }
  };

  const handleDeletePost = async (post: BlogPost) => {
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'posts', post.id, 'premium', 'content'));
      batch.delete(doc(db, 'posts', post.id));
      await batch.commit();
      await onRefreshData();
      showToast(`"${post.title}" মুছে ফেলা হয়েছে।`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${post.id}`);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNotice(null);

    const cleanName = catName.trim();
    const cleanSlug = slugify(catSlug || cleanName) || `cat-${Date.now().toString(36)}`;
    if (!cleanName) {
      setErrorNotice('বিভাগের নাম দেওয়া আবশ্যক।');
      return;
    }

    setSavingCat(true);
    try {
      if (!isLiveFirestore) {
        await onSeedDatabase();
      }

      const id = editingCatId || `cat-${cleanSlug}`;
      const catRef = doc(db, 'categories', id);
      if (editingCatId) {
        await updateDoc(catRef, {
          name: cleanName.slice(0, 60),
          slug: cleanSlug,
          description: catDesc.trim().slice(0, 240),
          orderIndex: Math.max(0, Math.min(100, Math.round(catOrder))),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(catRef, {
          name: cleanName.slice(0, 60),
          slug: cleanSlug,
          description: catDesc.trim().slice(0, 240),
          orderIndex: Math.max(0, Math.min(100, Math.round(catOrder))),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setEditingCatId(null);
      setCatName('');
      setCatSlug('');
      setCatDesc('');
      setCatOrder(categories.length + 1);
      await onRefreshData();
      showToast(editingCatId ? 'বিভাগ হালনাগাদ হয়েছে।' : 'নতুন বিভাগ তৈরি হয়েছে।');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'categories');
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    const inUse = posts.some((p) => p.categoryId === cat.id);
    if (inUse) {
      setErrorNotice(
        `"${cat.name}" বিভাগে এখনো নিবন্ধ রয়েছে, তাই এটি মুছে ফেলা যাবে না।`
      );
      return;
    }
    try {
      await deleteDoc(doc(db, 'categories', cat.id));
      await onRefreshData();
      showToast(`"${cat.name}" বিভাগটি মুছে ফেলা হয়েছে।`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `categories/${cat.id}`);
    }
  };

  const handleUpdatePurchaseStatus = async (
    purchase: PurchaseRecord,
    nextStatus: PurchaseStatus
  ) => {
    setUpdatingPurchaseId(purchase.id);
    setErrorNotice(null);
    try {
      await updateDoc(doc(db, 'purchases', purchase.id), {
        status: nextStatus,
      });
      await loadAllPurchases();
      showToast(
        `লেনদেন ${purchase.trxId} এখন "${
          nextStatus === 'completed'
            ? 'যাচাইকৃত ও আনলকড'
            : nextStatus === 'pending'
            ? 'অপেক্ষমাণ'
            : 'বাতিল / রিফান্ডেড'
        }" হিসেবে সংরক্ষিত।`
      );
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `purchases/${purchase.id}`
      );
    } finally {
      setUpdatingPurchaseId(null);
    }
  };

  // Non-signed-in or Non-Admin Gate
  if (!user || !isAdmin) {
    return (
      <section className="max-w-xl mx-auto px-4 sm:px-8 py-16 min-h-[70vh]">
        <button
          type="button"
          onClick={onBackToBlog}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4A594B] hover:text-[#143D1B] mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>জার্নালে ফিরুন</span>
        </button>

        <div className="bg-white border border-[#C2CFC0] p-8">
          <p className="text-xs tracking-wide text-[#647465] mb-2">
            সম্পাদকীয় ব্যাকএন্ড
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#143D1B] mb-3">
            অ্যাডমিন স্টুডিও অ্যাক্সেস
          </h1>

          {!user ? (
            <>
              <p className="text-sm text-[#4A594B] leading-relaxed mb-6">
                হোমপেজের ফিচার ছবি পরিবর্তন, পেওয়ালসহ নিবন্ধ প্রকাশ, বিভাগ
                ব্যবস্থাপনা এবং বিকাশ ও রকেট পেমেন্ট যাচাই করতে আপনার
                অ্যাডমিন গুগল অ্যাকাউন্ট দিয়ে সাইন ইন করুন।
              </p>
              {authError && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 bg-[#FFF6F6] border border-[#C4121A]/30 text-xs text-[#C4121A] leading-relaxed"
                >
                  {authError}
                </div>
              )}
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signInWithGoogle()}
                className="w-full py-3 px-5 bg-[#143D1B] text-white text-sm font-medium hover:bg-[#C4121A] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {signingIn ? 'সাইন ইন হচ্ছে...' : 'গুগল দিয়ে সাইন ইন করুন'}
              </button>
            </>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-[#4A594B] leading-relaxed">
                আপনি বর্তমানে{' '}
                <strong className="text-[#143D1B]">{user.email}</strong> হিসেবে
                সাইন ইন করেছেন, যা অ্যাডমিন অনুমোদিত নয়। সাইট পরিচালনা করতে{' '}
                <span className="font-mono text-xs text-[#143D1B]">
                  {BOOTSTRAPPED_ADMIN_EMAIL}
                </span>{' '}
                অ্যাকাউন্ট দিয়ে সাইন ইন করুন।
              </p>
              {authError && (
                <div
                  role="alert"
                  className="p-3.5 bg-[#FFF6F6] border border-[#C4121A]/30 text-xs text-[#C4121A] leading-relaxed"
                >
                  {authError}
                </div>
              )}
              <div className="p-3 bg-[#FAFBF9] border border-[#D9E2D7] flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-[#4A594B] truncate">
                  UID: {user.uid}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(user.uid);
                    setCopiedUid(true);
                    window.setTimeout(() => setCopiedUid(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 text-[#C4121A] font-medium cursor-pointer shrink-0"
                >
                  {copiedUid ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>কপি হয়েছে</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>UID কপি করুন</span>
                    </>
                  )}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void switchAccount()}
                  className="px-5 py-2.5 bg-[#143D1B] text-white text-sm font-medium hover:bg-[#C4121A] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {signingIn
                    ? 'সাইন ইন হচ্ছে...'
                    : 'অন্য গুগল অ্যাকাউন্ট দিয়ে সাইন ইন করুন'}
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="px-4 py-2.5 border border-[#C4121A]/40 text-sm font-medium text-[#C4121A] hover:bg-[#FFF6F6] transition-colors cursor-pointer"
                >
                  সাইন আউট
                </button>
                <button
                  type="button"
                  onClick={onBackToBlog}
                  className="px-5 py-2.5 border border-[#143D1B] text-sm font-medium text-[#143D1B] hover:bg-[#143D1B] hover:text-white transition-colors cursor-pointer"
                >
                  জার্নালে ফিরে যান
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 min-h-screen">
      {/* Studio Top Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#D9E2D7]">
        <div>
          <button
            type="button"
            onClick={onBackToBlog}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A594B] hover:text-[#143D1B] mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>লাইভ ব্লগে ফিরুন</span>
          </button>
          <h1 className="font-display text-3xl font-semibold text-[#143D1B]">
            অ্যাডমিন এডিটোরিয়াল স্টুডিও
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeed()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#C4121A] text-white text-sm font-medium hover:bg-[#7C2D12] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${seeding ? 'animate-spin' : ''}`} />
            <span>
              {seeding
                ? 'সংযুক্ত হচ্ছে...'
                : isLiveFirestore
                ? '৯টি বাংলা ডিজিটাল ব্যবসা নিবন্ধ রিসেট/লোড করুন'
                : '৯টি বাংলা নিবন্ধ ডাটাবেসে প্রকাশ করুন'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('posts');
              openNewPostForm();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#143D1B] text-white text-sm font-medium hover:bg-[#C4121A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন নিবন্ধ</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {statusNotice && (
        <div className="mt-5 p-3.5 bg-[#143D1B]/10 border border-[#143D1B]/30 text-sm text-[#143D1B]">
          {statusNotice}
        </div>
      )}
      {errorNotice && (
        <div className="mt-5 p-3.5 bg-[#C4121A]/10 border border-[#C4121A]/30 text-sm text-[#C4121A]">
          {errorNotice}
        </div>
      )}

      {/* Workspace Tabs */}
      <div
        role="tablist"
        aria-label="অ্যাডমিন বিভাগসমূহ"
        className="flex flex-wrap items-center gap-2 py-6 border-b border-[#D9E2D7]"
      >
        {(
          [
            { id: 'feature', label: 'ফিচার ছবি ও ওয়ালেট' },
            { id: 'posts', label: `নিবন্ধ ও পেওয়াল (${posts.length})` },
            { id: 'categories', label: `বিভাগসমূহ (${categories.length})` },
            {
              id: 'payments',
              label:
                revenueStats.pendingCount > 0
                  ? `বিকাশ ও রকেট লেনদেন (${revenueStats.pendingCount} অপেক্ষমাণ)`
                  : 'বিকাশ ও রকেট লেনদেন',
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#143D1B] text-white border-[#143D1B]'
                : 'bg-white text-[#4A594B] border-[#D9E2D7] hover:border-[#143D1B] hover:text-[#143D1B]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: FEATURE IMAGE & PAYMENT WALLETS */}
      {activeTab === 'feature' && (
        <div className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveFeature}
            className="lg:col-span-7 bg-white border border-[#D9E2D7] p-6 space-y-6"
          >
            <div>
              <h2 className="font-display text-xl font-semibold text-[#143D1B] mb-1">
                হোমপেজের ফিচার ছবি নিয়ন্ত্রণ
              </h2>
              <p className="text-xs text-[#647465]">
                বাছাইকৃত ছবি থেকে একটি নির্বাচন করুন অথবা যেকোনো ছবির URL বসিয়ে
                হোমপেজের প্রধান ব্যানার তাৎক্ষণিক পরিবর্তন করুন।
              </p>
            </div>

            {/* Preset Gallery Picker */}
            <div>
              <p className="text-xs font-medium text-[#143D1B] mb-2">
                বাছাইকৃত সম্পাদকীয় ছবি
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {EDITORIAL_IMAGE_PRESETS.map((preset) => {
                  const selected = featureForm.featureImageUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setFeatureForm((prev) => ({
                          ...prev,
                          featureImageUrl: preset.url,
                        }))
                      }
                      className={`text-left border p-1 transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#C4121A] ring-1 ring-[#C4121A]'
                          : 'border-[#D9E2D7] hover:border-[#143D1B]'
                      }`}
                    >
                      <div className="aspect-[4/3] overflow-hidden bg-[#E6ECE4] mb-1">
                        <ResilientImage
                          src={preset.url}
                          alt={preset.label}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="text-[11px] text-[#4A594B] truncate px-0.5">
                        {preset.label}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="feature-url"
                className="block text-xs font-medium text-[#143D1B] mb-1.5"
              >
                ফিচার ছবির URL বা পাথ
              </label>
              <input
                id="feature-url"
                type="text"
                required
                value={featureForm.featureImageUrl}
                onChange={(e) =>
                  setFeatureForm((prev) => ({
                    ...prev,
                    featureImageUrl: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm text-[#143D1B] focus:outline-none focus:border-[#143D1B]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="feature-kicker"
                  className="block text-xs font-medium text-[#143D1B] mb-1.5"
                >
                  শীর্ষ পরিচিতি (Kicker)
                </label>
                <input
                  id="feature-kicker"
                  type="text"
                  required
                  value={featureForm.featureKicker}
                  onChange={(e) =>
                    setFeatureForm((prev) => ({
                      ...prev,
                      featureKicker: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm text-[#143D1B]"
                />
              </div>

              <div>
                <label
                  htmlFor="feature-post-link"
                  className="block text-xs font-medium text-[#143D1B] mb-1.5"
                >
                  সংযুক্ত প্রধান নিবন্ধ
                </label>
                <select
                  id="feature-post-link"
                  value={featureForm.featurePostId}
                  onChange={(e) =>
                    setFeatureForm((prev) => ({
                      ...prev,
                      featurePostId: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm text-[#143D1B]"
                >
                  <option value="">কোনোটিই নয় (নিবন্ধ সংগ্রহে যাবে)</option>
                  {posts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="feature-title"
                className="block text-xs font-medium text-[#143D1B] mb-1.5"
              >
                প্রধান শিরোনাম
              </label>
              <input
                id="feature-title"
                type="text"
                required
                value={featureForm.featureTitle}
                onChange={(e) =>
                  setFeatureForm((prev) => ({
                    ...prev,
                    featureTitle: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm text-[#143D1B]"
              />
            </div>

            <div>
              <label
                htmlFor="feature-subtitle"
                className="block text-xs font-medium text-[#143D1B] mb-1.5"
              >
                উপ-শিরোনাম / বিবরণ
              </label>
              <textarea
                id="feature-subtitle"
                rows={3}
                required
                value={featureForm.featureSubtitle}
                onChange={(e) =>
                  setFeatureForm((prev) => ({
                    ...prev,
                    featureSubtitle: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm text-[#143D1B]"
              />
            </div>

            <div className="pt-4 border-t border-[#E6ECE4] grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="bkash-number"
                  className="block text-xs font-medium text-[#E2136E] mb-1.5"
                >
                  বিকাশ গ্রহণকারী নম্বর
                </label>
                <input
                  id="bkash-number"
                  type="tel"
                  required
                  value={featureForm.bkashNumber}
                  onChange={(e) =>
                    setFeatureForm((prev) => ({
                      ...prev,
                      bkashNumber: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] font-mono text-sm text-[#143D1B]"
                />
              </div>
              <div>
                <label
                  htmlFor="rocket-number"
                  className="block text-xs font-medium text-[#8C3494] mb-1.5"
                >
                  রকেট গ্রহণকারী নম্বর
                </label>
                <input
                  id="rocket-number"
                  type="tel"
                  required
                  value={featureForm.rocketNumber}
                  onChange={(e) =>
                    setFeatureForm((prev) => ({
                      ...prev,
                      rocketNumber: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] font-mono text-sm text-[#143D1B]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingFeature}
              className="px-6 py-2.5 bg-[#143D1B] text-white text-sm font-medium hover:bg-[#C4121A] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {savingFeature ? 'সংরক্ষণ হচ্ছে...' : 'ফিচার ছবি ও ওয়ালেট সংরক্ষণ করুন'}
            </button>
          </form>

          {/* Live Feature Image Preview */}
          <div className="lg:col-span-5 bg-white border border-[#D9E2D7] p-6">
            <div className="flex items-center gap-2 text-xs tracking-wide text-[#647465] mb-4">
              <ImageIcon className="w-4 h-4" />
              <span>লাইভ ফিচার প্রিভিউ</span>
            </div>
            <div className="aspect-[16/9] bg-[#E6ECE4] border border-[#D9E2D7] overflow-hidden mb-4">
              <ResilientImage
                src={featureForm.featureImageUrl}
                alt={featureForm.featureTitle}
                fallbackTitle={featureForm.featureTitle}
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs tracking-wide text-[#647465] mb-1">
              {featureForm.featureKicker}
            </p>
            <h3 className="font-display text-2xl font-semibold text-[#143D1B] mb-2">
              {featureForm.featureTitle}
            </h3>
            <p className="text-sm text-[#4A594B] leading-relaxed">
              {featureForm.featureSubtitle}
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: POSTS & PAYWALL EDITOR */}
      {activeTab === 'posts' && (
        <div className="py-8 space-y-6">
          {showPostForm && (
            <form
              onSubmit={handleSavePost}
              className="bg-white border border-[#143D1B] p-6 sm:p-8 space-y-6"
            >
              <div className="flex items-center justify-between border-b border-[#D9E2D7] pb-4">
                <h2 className="font-display text-2xl font-semibold text-[#143D1B]">
                  {editingPostId ? 'নিবন্ধ সম্পাদনা করুন' : 'নতুন নিবন্ধ লিখুন'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowPostForm(false)}
                  className="text-sm text-[#4A594B] hover:text-[#143D1B] cursor-pointer"
                >
                  বাতিল
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#143D1B] mb-1.5">
                    শিরোনাম
                  </label>
                  <input
                    type="text"
                    required
                    value={postTitle}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPostTitle(val);
                      if (!editingPostId) {
                        const s = slugify(val);
                        if (s) setPostSlug(s);
                      }
                    }}
                    className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#143D1B] mb-1.5">
                    URL স্লাগ (ইংরেজি অক্ষরে, খালি রাখলে স্বয়ংক্রিয়ভাবে তৈরি হবে)
                  </label>
                  <input
                    type="text"
                    value={postSlug}
                    placeholder="যেমন: smart-investment-guide"
                    onChange={(e) => setPostSlug(slugify(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] font-mono text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#143D1B] mb-1.5">
                    বিভাগ
                  </label>
                  <select
                    value={postCategoryId}
                    onChange={(e) => setPostCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#143D1B] mb-1.5">
                    লেখকের নাম
                  </label>
                  <input
                    type="text"
                    required
                    value={postAuthorName}
                    onChange={(e) => setPostAuthorName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#143D1B] mb-1.5">
                    পাঠের সময় (মিনিট)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    required
                    value={postReadTime}
                    onChange={(e) => setPostReadTime(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#143D1B] mb-1.5">
                    প্রকাশের তারিখ
                  </label>
                  <input
                    type="text"
                    required
                    value={postPublishedAt}
                    onChange={(e) => setPostPublishedAt(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#143D1B] mb-1.5">
                  কভার ছবির URL (অথবা নিচের ছবি থেকে বাছুন)
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {EDITORIAL_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setPostCoverImage(preset.url)}
                      className={`px-2.5 py-1 text-xs border cursor-pointer ${
                        postCoverImage === preset.url
                          ? 'bg-[#143D1B] text-white border-[#143D1B]'
                          : 'bg-[#FAFBF9] text-[#4A594B] border-[#C2CFC0]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  value={postCoverImage}
                  onChange={(e) => setPostCoverImage(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#143D1B] mb-1.5">
                  সারসংক্ষেপ
                </label>
                <textarea
                  rows={2}
                  required
                  value={postExcerpt}
                  onChange={(e) => setPostExcerpt(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-medium text-[#143D1B] mb-1.5">
                    বিনামূল্যে পাঠযোগ্য অংশ (সবার জন্য উন্মুক্ত)
                  </label>
                  <textarea
                    rows={9}
                    required
                    value={postFreeContent}
                    onChange={(e) => setPostFreeContent(e.target.value)}
                    placeholder="পেওয়ালের আগে সবাই যে অংশটি পড়তে পারবেন..."
                    className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm leading-relaxed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#C4121A] mb-1.5">
                    পেওয়াল লকড অংশ (বিকাশ / রকেট পেমেন্টের পর খুলবে)
                  </label>
                  <textarea
                    rows={9}
                    value={postLockedContent}
                    onChange={(e) => setPostLockedContent(e.target.value)}
                    placeholder="বিকাশ বা রকেট পেমেন্ট যাচাইয়ের পর যে অংশটি আনলক হবে..."
                    className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm leading-relaxed"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#D9E2D7] flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-6">
                  <label className="inline-flex items-center gap-2 text-sm text-[#143D1B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={postIsPaywalled}
                      onChange={(e) => setPostIsPaywalled(e.target.checked)}
                      className="w-4 h-4 accent-[#C4121A]"
                    />
                    <span>পেওয়াল চালু রাখুন</span>
                  </label>

                  {postIsPaywalled && (
                    <label className="inline-flex items-center gap-2 text-sm text-[#143D1B]">
                      <span>মূল্য (৳ টাকা):</span>
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        value={postPriceBdt}
                        onChange={(e) => setPostPriceBdt(Number(e.target.value))}
                        className="w-24 px-2.5 py-1.5 bg-[#FAFBF9] border border-[#C2CFC0] font-mono text-sm"
                      />
                    </label>
                  )}

                  <label className="inline-flex items-center gap-2 text-sm text-[#143D1B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={postIsPopular}
                      onChange={(e) => setPostIsPopular(e.target.checked)}
                      className="w-4 h-4 accent-[#C4121A]"
                    />
                    <span>জনপ্রিয় ক্যারোসেলে দেখান</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-sm text-[#143D1B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={postIsPublished}
                      onChange={(e) => setPostIsPublished(e.target.checked)}
                      className="w-4 h-4 accent-[#C4121A]"
                    />
                    <span>প্রকাশিত</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={savingPost}
                  className="px-6 py-2.5 bg-[#143D1B] text-white text-sm font-medium hover:bg-[#C4121A] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {savingPost
                    ? 'সংরক্ষণ হচ্ছে...'
                    : editingPostId
                    ? 'নিবন্ধ আপডেট করুন'
                    : 'নিবন্ধ প্রকাশ করুন'}
                </button>
              </div>
            </form>
          )}

          {/* Posts Table */}
          <div className="bg-white border border-[#D9E2D7] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#D9E2D7] text-xs tracking-wide text-[#647465] bg-[#FAFBF9]">
                  <th className="py-3.5 px-4 font-medium">নিবন্ধ</th>
                  <th className="py-3.5 px-4 font-medium">বিভাগ</th>
                  <th className="py-3.5 px-4 font-medium">পেওয়াল</th>
                  <th className="py-3.5 px-4 font-medium">ক্যারোসেল</th>
                  <th className="py-3.5 px-4 font-medium">অবস্থা</th>
                  <th className="py-3.5 px-4 font-medium text-right">ব্যবস্থাপনা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6ECE4] text-sm">
                {posts.map((post) => (
                  <tr key={post.id} className="hover:bg-[#FAFBF9]/70">
                    <td className="py-4 px-4">
                      <p className="font-medium text-[#143D1B]">{post.title}</p>
                      <p className="text-xs text-[#647465]">
                        {post.authorName} · {post.publishedAt}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-[#4A594B]">
                      {post.categoryName}
                    </td>
                    <td className="py-4 px-4 font-mono tabular-nums text-xs">
                      {post.isPaywalled ? (
                        <span className="inline-flex items-center gap-1 text-[#C4121A] font-medium">
                          <Lock className="w-3 h-3" />
                          ৳{post.priceBdt}
                        </span>
                      ) : (
                        <span className="text-[#4A594B]">বিনামূল্যে</span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <button
                        type="button"
                        disabled={!isLiveFirestore}
                        onClick={() => void handleTogglePostField(post, 'isPopular')}
                        className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer disabled:opacity-40 ${
                          post.isPopular ? 'text-[#C4121A]' : 'text-[#647465]'
                        }`}
                      >
                        <Star
                          className="w-3.5 h-3.5"
                          fill={post.isPopular ? 'currentColor' : 'none'}
                        />
                        <span>{post.isPopular ? 'জনপ্রিয়' : 'সাধারণ'}</span>
                      </button>
                    </td>
                    <td className="py-4 px-4">
                      <button
                        type="button"
                        disabled={!isLiveFirestore}
                        onClick={() =>
                          void handleTogglePostField(post, 'isPublished')
                        }
                        className={`text-xs font-medium cursor-pointer disabled:opacity-40 ${
                          post.isPublished ? 'text-[#143D1B]' : 'text-[#647465]'
                        }`}
                      >
                        {post.isPublished ? 'প্রকাশিত' : 'খসড়া'}
                      </button>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void openEditPostForm(post)}
                          aria-label={`${post.title} সম্পাদনা করুন`}
                          className="p-2 border border-[#C2CFC0] text-[#143D1B] hover:border-[#143D1B] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {isLiveFirestore && (
                          <button
                            type="button"
                            onClick={() => void handleDeletePost(post)}
                            aria-label={`${post.title} মুছে ফেলুন`}
                            className="p-2 border border-[#C2CFC0] text-[#C4121A] hover:border-[#C4121A] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORIES MANAGER */}
      {activeTab === 'categories' && (
        <div className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveCategory}
            className="lg:col-span-5 bg-white border border-[#D9E2D7] p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-semibold text-[#143D1B]">
              {editingCatId ? 'বিভাগ সম্পাদনা করুন' : 'নতুন বিভাগ যোগ করুন'}
            </h2>
            <div>
              <label className="block text-xs font-medium text-[#143D1B] mb-1.5">
                বিভাগের নাম
              </label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => {
                  const val = e.target.value;
                  setCatName(val);
                  if (!editingCatId) {
                    const s = slugify(val);
                    if (s) setCatSlug(s);
                  }
                }}
                placeholder="যেমন: কর্পোরেট ফাইন্যান্স"
                className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#143D1B] mb-1.5">
                  স্লাগ (ইংরেজিতে)
                </label>
                <input
                  type="text"
                  value={catSlug}
                  placeholder="corporate-finance"
                  onChange={(e) => setCatSlug(slugify(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#143D1B] mb-1.5">
                  ক্রম (Sort Order)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={catOrder}
                  onChange={(e) => setCatOrder(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] font-mono text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#143D1B] mb-1.5">
                বিবরণ
              </label>
              <textarea
                rows={2}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-[#C2CFC0] text-sm"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={savingCat}
                className="px-5 py-2.5 bg-[#143D1B] text-white text-sm font-medium hover:bg-[#C4121A] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {savingCat
                  ? 'সংরক্ষণ হচ্ছে...'
                  : editingCatId
                  ? 'বিভাগ আপডেট করুন'
                  : 'বিভাগ তৈরি করুন'}
              </button>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatName('');
                    setCatSlug('');
                    setCatDesc('');
                  }}
                  className="text-sm text-[#4A594B] hover:text-[#143D1B] cursor-pointer"
                >
                  বাতিল
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#D9E2D7] divide-y divide-[#E6ECE4]">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="p-5 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#647465] mb-1">
                    <span className="font-mono tabular-nums">
                      #{cat.orderIndex}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{cat.slug}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#143D1B]">
                    {cat.name}
                  </h3>
                  {cat.description && (
                    <p className="text-xs text-[#4A594B] mt-1">
                      {cat.description}
                    </p>
                  )}
                </div>

                {isLiveFirestore && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(cat.id);
                        setCatName(cat.name);
                        setCatSlug(cat.slug);
                        setCatDesc(cat.description);
                        setCatOrder(cat.orderIndex);
                      }}
                      className="p-2 border border-[#C2CFC0] text-[#143D1B] hover:border-[#143D1B] cursor-pointer"
                      aria-label={`${cat.name} সম্পাদনা করুন`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCategory(cat)}
                      className="p-2 border border-[#C2CFC0] text-[#C4121A] hover:border-[#C4121A] cursor-pointer"
                      aria-label={`${cat.name} মুছে ফেলুন`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: BKASH & ROCKET TRANSACTIONS */}
      {activeTab === 'payments' && (
        <div className="py-8 space-y-6">
          {/* Revenue & Verification Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#D9E2D7] p-5">
              <p className="text-xs text-[#C4121A] font-medium mb-1">
                অপেক্ষমাণ যাচাই (Pending)
              </p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#C4121A]">
                {revenueStats.pendingCount}
              </p>
            </div>
            <div className="bg-white border border-[#D9E2D7] p-5">
              <p className="text-xs text-[#647465] mb-1">
                মোট যাচাইকৃত আয় ({revenueStats.count}টি)
              </p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#143D1B]">
                ৳{revenueStats.total}
              </p>
            </div>
            <div className="bg-white border border-[#D9E2D7] p-5">
              <p className="text-xs text-[#E2136E] font-medium mb-1">
                বিকাশ থেকে আয়
              </p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#143D1B]">
                ৳{revenueStats.bkash}
              </p>
            </div>
            <div className="bg-white border border-[#D9E2D7] p-5">
              <p className="text-xs text-[#8C3494] font-medium mb-1">
                রকেট থেকে আয়
              </p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#143D1B]">
                ৳{revenueStats.rocket}
              </p>
            </div>
          </div>

          {/* Filter & Refresh Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `সব (${allPurchases.length})` },
                  { id: 'pending', label: `অপেক্ষমাণ (${revenueStats.pendingCount})` },
                  { id: 'completed', label: `অনুমোদিত (${revenueStats.count})` },
                  { id: 'refunded', label: 'বাতিল / রিফান্ডেড' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPurchaseFilter(item.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    purchaseFilter === item.id
                      ? 'bg-[#143D1B] text-white border-[#143D1B]'
                      : 'bg-white text-[#4A594B] border-[#D9E2D7] hover:border-[#143D1B]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={loadingPurchases}
              onClick={() => void loadAllPurchases()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#C2CFC0] bg-white text-xs font-medium text-[#143D1B] hover:border-[#143D1B] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingPurchases ? 'animate-spin' : ''}`}
              />
              <span>তালিকা রিফ্রেশ করুন</span>
            </button>
          </div>

          <div className="bg-white border border-[#D9E2D7] overflow-x-auto">
            {loadingPurchases ? (
              <div className="p-10 text-center text-sm text-[#647465]">
                বিকাশ ও রকেট লেনদেন লোড হচ্ছে...
              </div>
            ) : filteredPurchases.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#647465]">
                {allPurchases.length === 0
                  ? 'এখনো কোনো বিকাশ বা রকেট পেমেন্ট রেকর্ড হয়নি।'
                  : 'এই ফিল্টারে কোনো লেনদেন পাওয়া যায়নি।'}
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#D9E2D7] text-xs tracking-wide text-[#647465] bg-[#FAFBF9]">
                    <th className="py-3.5 px-4 font-medium">পাঠক</th>
                    <th className="py-3.5 px-4 font-medium">নিবন্ধ</th>
                    <th className="py-3.5 px-4 font-medium">মাধ্যম</th>
                    <th className="py-3.5 px-4 font-medium">প্রেরক নম্বর</th>
                    <th className="py-3.5 px-4 font-medium">TrxID</th>
                    <th className="py-3.5 px-4 font-medium">পরিমাণ</th>
                    <th className="py-3.5 px-4 font-medium">অবস্থা</th>
                    <th className="py-3.5 px-4 font-medium text-right">
                      যাচাই ও ব্যবস্থা
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6ECE4] text-sm">
                  {filteredPurchases.map((p) => {
                    const isUpdating = updatingPurchaseId === p.id;
                    return (
                      <tr key={p.id}>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-[#143D1B]">
                            {p.userName}
                          </p>
                          <p className="text-xs text-[#647465]">{p.userEmail}</p>
                        </td>
                        <td className="py-3.5 px-4 text-[#143D1B] max-w-xs truncate">
                          {p.postTitle}
                        </td>
                        <td className="py-3.5 px-4 font-semibold">
                          <span
                            className={
                              p.method === 'bkash'
                                ? 'text-[#E2136E]'
                                : 'text-[#8C3494]'
                            }
                          >
                            {p.method === 'bkash' ? 'বিকাশ' : 'রকেট'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-[#4A594B]">
                          {p.senderPhone}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-[#143D1B]">
                          {p.trxId}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums font-medium text-[#143D1B]">
                          ৳{p.amountBdt}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                          <span
                            className={
                              p.status === 'completed'
                                ? 'text-[#143D1B]'
                                : p.status === 'pending'
                                ? 'text-[#C4121A] font-semibold'
                                : 'text-[#647465]'
                            }
                          >
                            {p.status === 'completed'
                              ? 'অনুমোদিত ও আনলকড'
                              : p.status === 'pending'
                              ? 'যাচাই অপেক্ষমাণ'
                              : 'বাতিল / রিফান্ডেড'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {p.status !== 'completed' && (
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() =>
                                  void handleUpdatePurchaseStatus(p, 'completed')
                                }
                                className="px-3 py-1.5 bg-[#143D1B] text-white text-xs font-medium hover:bg-[#C4121A] disabled:opacity-50 transition-colors cursor-pointer"
                              >
                                যাচাই ও আনলক করুন
                              </button>
                            )}
                            {p.status !== 'refunded' && (
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() =>
                                  void handleUpdatePurchaseStatus(p, 'refunded')
                                }
                                className="px-3 py-1.5 border border-[#C2CFC0] text-xs font-medium text-[#C4121A] hover:border-[#C4121A] disabled:opacity-50 transition-colors cursor-pointer"
                              >
                                বাতিল করুন
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
