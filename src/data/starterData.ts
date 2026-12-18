import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { BlogPost, Category, SiteSettings } from '../types/blog';

export interface ImagePreset {
  id: string;
  label: string;
  url: string;
  aspect: string;
}

export const EDITORIAL_IMAGE_PRESETS: ImagePreset[] = [
  {
    id: 'digital-commerce-studio',
    label: 'ডিজিটাল কমার্স স্টুডিও',
    url: '/src/assets/images/hero_digital_commerce_1797488800962.jpg',
    aspect: '16:9',
  },
  {
    id: 'saas-product-founders',
    label: 'সাস পণ্য ও সফটওয়্যার টিম',
    url: '/src/assets/images/post_saas_product_1797488801939.jpg',
    aspect: '4:3',
  },
  {
    id: 'ecommerce-fulfillment',
    label: 'অনলাইন অর্ডার ও পার্সেল',
    url: '/src/assets/images/post_ecommerce_fulfillment_1797488801996.jpg',
    aspect: '4:3',
  },
  {
    id: 'digital-marketing-desk',
    label: 'ডিজিটাল মার্কেটিং ও অ্যানালিটিক্স',
    url: '/src/assets/images/post_digital_marketing_1797488801913.jpg',
    aspect: '4:3',
  },
  {
    id: 'creator-course-studio',
    label: 'অনলাইন কোর্স ও ক্রিয়েটর স্টুডিও',
    url: '/src/assets/images/post_creator_courses_1797488799812.jpg',
    aspect: '4:3',
  },
  {
    id: 'mobile-checkout-fintech',
    label: 'মোবাইল পেমেন্ট ও চেকআউট',
    url: '/src/assets/images/post_fintech_checkout_1797488802968.jpg',
    aspect: '4:3',
  },
  {
    id: 'remote-agency-meeting',
    label: 'রিমোট এজেন্সি ও কৌশল',
    url: '/src/assets/images/post_startup_strategy_1797480438228.jpg',
    aspect: '4:3',
  },
  {
    id: 'automated-warehouse',
    label: 'অটোমেটেড মজুত ও ডেলিভারি',
    url: '/src/assets/images/post_supply_commerce_1797480440457.jpg',
    aspect: '4:3',
  },
  {
    id: 'cross-border-billing',
    label: 'গ্লোবাল বিলিং ও রপ্তানি আয়',
    url: '/src/assets/images/post_remittance_banking_1797480642228.jpg',
    aspect: '4:3',
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  featureImageUrl: '/src/assets/images/hero_digital_commerce_1797488800962.jpg',
  featureKicker: 'সংখ্যা ১৫ · ডিজিটাল ও অনলাইন ব্যবসা',
  featureTitle: 'বাংলাদেশে লাভজনক ডি-টু-সি ই-কমার্স ও ডিজিটাল ব্র্যান্ড গড়ার কৌশল',
  featureSubtitle:
    'ফেসবুক বুস্টিং নির্ভরতা কমিয়ে নিজস্ব ওয়েবসাইট, স্বয়ংক্রিয় চেকআউট, পুনরাবৃত্ত গ্রাহক ও সঠিক ইউনিট ইকোনমিক্স দিয়ে কীভাবে স্থায়ী অনলাইন ব্যবসা গড়া যায়।',
  featurePostId: 'post-d2c-ecommerce-unit-economics',
  bkashNumber: '01711000000',
  rocketNumber: '01711000009',
};

export const STARTER_CATEGORIES: Omit<Category, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'cat-ecommerce-d2c',
    name: 'ই-কমার্স ও ডি-টু-সি',
    slug: 'ecommerce-d2c',
    description: 'অনলাইন স্টোর, ডেলিভারি লজিস্টিকস, রিটার্ন নিয়ন্ত্রণ ও মোবাইল চেকআউট।',
    orderIndex: 1,
  },
  {
    id: 'cat-saas-digital-products',
    name: 'সাস ও ডিজিটাল পণ্য',
    slug: 'saas-digital-products',
    description: 'সাবস্ক্রিপশন সফটওয়্যার, মাইক্রো-সাস, এআই টুল ও ডিজিটাল অ্যাসেট।',
    orderIndex: 2,
  },
  {
    id: 'cat-digital-marketing-seo',
    name: 'ডিজিটাল মার্কেটিং ও এসইও',
    slug: 'digital-marketing-seo',
    description: 'অর্গানিক সার্চ ট্রাফিক, কনভার্সন ফানেল ও ইমেইল অটোমেশন।',
    orderIndex: 3,
  },
  {
    id: 'cat-creator-remote-agency',
    name: 'ক্রিয়েটর ও রিমোট এজেন্সি',
    slug: 'creator-remote-agency',
    description: 'অনলাইন কোর্স, পেইড কনটেন্ট, ডিজিটাল এজেন্সি ও গ্লোবাল সার্ভিস।',
    orderIndex: 4,
  },
];

export interface StarterPostBundle {
  post: Omit<BlogPost, 'createdAt' | 'updatedAt'>;
  lockedContent: string;
}

export const STARTER_POSTS: StarterPostBundle[] = [
  {
    post: {
      id: 'post-d2c-ecommerce-unit-economics',
      title: 'বাংলাদেশে লাভজনক ডি-টু-সি ই-কমার্স ব্র্যান্ড গড়ার কার্যকর কৌশল',
      slug: 'd2c-ecommerce-unit-economics-bangladesh',
      categoryId: 'cat-ecommerce-d2c',
      categoryName: 'ই-কমার্স ও ডি-টু-সি',
      excerpt:
        'কেবল ফেসবুক পেজে ইনবক্স অর্ডার নয়—নিজস্ব ওয়েব স্টোর, কাস্টমার অ্যাকুইজিশন ব্যয় এবং রিপিট অর্ডারের মাধ্যমে কীভাবে টেকসই অনলাইন ব্র্যান্ড তৈরি হয়।',
      coverImage: '/src/assets/images/hero_digital_commerce_1797488800962.jpg',
      freeContent: `বাংলাদেশের অনলাইন ব্যবসায় অধিকাংশ নতুন উদ্যোক্তা প্রথম বছরেই একটি অদৃশ্য দেয়ালে আটকে যান: বিজ্ঞাপন খরচ বাড়লে বিক্রি বাড়ে, কিন্তু মাস শেষে হিসাব মেলালে নিট মুনাফা প্রায় শূন্য থাকে। এর মূল কারণ হলো ডিজিটাল স্টোরগুলোকে ব্র্যান্ড হিসেবে নয়, বরং কেবল অস্থায়ী ফেসবুক বুস্টিং ক্যাম্পেইন হিসেবে পরিচালনা করা।

একটি প্রকৃত ডিরেক্ট-টু-কনজিউমার বা ডি-টু-সি ই-কমার্স ব্যবসার শক্তি নির্ভর করে প্রথম বিক্রয়ের ওপর নয়, বরং দ্বিতীয় ও তৃতীয় বারের পুনরাবৃত্ত অর্ডারের ওপর।

## পিক্সেল ডেটা ও নিজস্ব ওয়েবসাইটের মালিকানা

সামাজিক মাধ্যমের অ্যালগরিদম এবং বিজ্ঞাপনের খরচ প্রতিনিয়ত পরিবর্তিত হয়। যেসব অনলাইন ব্যবসা কেবল ইনবক্স মেসেজের ওপর নির্ভরশীল, তারা গ্রাহকের ক্রয়-আচরণের কোনো নির্ভরযোগ্য ডেটা ধরে রাখতে পারে না। একটি দ্রুতগতির মোবাইল-বান্ধব ওয়েবসাইট থাকলে প্রতিটি ভিজিটর, কার্ট ত্যাগ করা ক্রেতা এবং সফল ডেলিভারির তথ্য আপনার নিজস্ব সম্পদে পরিণত হয়।

> "প্রথম অর্ডার আসে বিজ্ঞাপন থেকে, কিন্তু অনলাইন ব্যবসার প্রকৃত মুনাফা তৈরি হয় দ্বিতীয় ও তৃতীয় অর্ডারের শূন্য-বিজ্ঞাপন খরচে।"`,
      isPaywalled: true,
      priceBdt: 120,
      isPopular: true,
      isPublished: true,
      authorName: 'M Shahid Islam',
      readTimeMinutes: 9,
      publishedAt: '১৬ ডিসেম্বর, ২০২৬',
    },
    lockedContent: `## প্রতি অর্ডারে প্রকৃত মুনাফার হিসাব (Unit Economics)

একটি ১,২০০ টাকার পণ্যে ৪৫০ টাকা উৎপাদন খরচ, ১৮০ টাকা বিজ্ঞাপন খরচ, ১২০ টাকা প্যাকেজিং ও রিটার্ন ঝুঁকি বাদ দেওয়ার পর অন্তত ৩৫০ টাকার বেশি কন্ট্রিবিউশন মার্জিন থাকা প্রয়োজন। যদি প্রথম অর্ডারেই বিজ্ঞাপন খরচ মোট লাভের ৬০ শতাংশ খেয়ে ফেলে, তবে ব্যবসা বড় হওয়ার সাথে সাথে নগদ সংকট অনিবার্য।

## পুনরাবৃত্ত গ্রাহক বাড়ানোর তিনটি ডিজিটাল ধাপ

প্রথমত, ডেলিভারির সাত দিন পর অটোমেটেড এসএমএস বা হোয়াটসঅ্যাপে ব্যবহার-নির্দেশিকা ও ছোট একটি রি-অর্ডার কুপন পাঠান। দ্বিতীয়ত, একক পণ্যের বদলে বান্ডেল অফার তৈরি করে গড় অর্ডার ভ্যালু (AOV) অন্তত ৩০ শতাংশ বাড়িয়ে নিন। তৃতীয়ত, বিকাশ ও রকেট প্রি-পেমেন্টে ৫ শতাংশ তাৎক্ষণিক ছাড় বা ফ্রি ডেলিভারি চালু করুন—এতে নগদ অর্থ দ্রুত হাতে আসে এবং ভুয়া অর্ডার কমে যায়।`,
  },
  {
    post: {
      id: 'post-micro-saas-subscription-playbook',
      title: 'ক্ষুদ্র দল নিয়ে লাভজনক মাইক্রো-সাস (Micro-SaaS) পণ্য তৈরির গাইড',
      slug: 'micro-saas-subscription-product-playbook',
      categoryId: 'cat-saas-digital-products',
      categoryName: 'সাস ও ডিজিটাল পণ্য',
      excerpt:
        'বড় বিনিয়োগ ছাড়াই মাত্র ২ থেকে ৩ জন ডেভেলপার নিয়ে নির্দিষ্ট পেশাদার সমস্যার সমাধান করে কীভাবে মাসিক সাবস্ক্রিপশন আয় তৈরি করা যায়।',
      coverImage: '/src/assets/images/post_saas_product_1797488801939.jpg',
      freeContent: `সফটওয়্যার ব্যবসা গড়তে হলেই বিশাল অফিস বা কোটি টাকার বিনিয়োগ লাগে—এই ধারণা এখন পুরোনো। বিশ্বজুড়ে হাজার হাজার ক্ষুদ্র দল এখন নির্দিষ্ট একটি ইন্ডাস্ট্রির ছোট কিন্তু ব্যয়বহুল সমস্যার সমাধান করে প্রতি মাসে স্থায়ী সাবস্ক্রিপশন আয় (MRR) অর্জন করছে।

মাইক্রো-সাস মডেলের মূলমন্ত্র হলো: সবার জন্য সব কিছু বানানোর বদলে নির্দিষ্ট এক শ্রেণির ব্যবহারকারীর জন্য একটি অপরিহার্য ডিজিটাল টুল তৈরি করা।

## সঠিক সমস্যা খুঁজে পাওয়ার কৌশল

নতুন সফটওয়্যার আইডিয়া নিয়ে ছয় মাস গোপনে কোড লেখার আগে খুঁজে দেখুন—ডিজিটাল মার্কেটার, ই-কমার্স মালিক, ক্লিনিক বা অ্যাকাউন্টিং ফার্মগুলো এখনো কোন কাজগুলো ম্যানুয়াল স্প্রেডশিট বা একাধিক ভাঙা টুল দিয়ে জোড়াতালি দিয়ে করছে। যেখানে মানুষ সময় বাঁচাতে নিয়মিত হাতে কাজ করছে, সেখানেই একটি সাস পণ্যের চাহিদা লুকিয়ে থাকে।`,
      isPaywalled: true,
      priceBdt: 150,
      isPopular: true,
      isPublished: true,
      authorName: 'M Shahid Islam',
      readTimeMinutes: 8,
      publishedAt: '১৫ ডিসেম্বর, ২০২৬',
    },
    lockedContent: `## ১৪ দিনে এমভিপি (MVP) ও প্রথম ৫ জন পেইড গ্রাহক

প্রথম সংস্করণে জটিল ড্যাশবোর্ড বা অ্যাডভান্সড অটোমেশনের দরকার নেই। মূল ওয়ার্কফ্লো চালু করে সরাসরি লক্ষ্যভিত্তিক ২০টি প্রতিষ্ঠানের সাথে কথা বলুন এবং তাদের প্রথম ৯০ দিনের ফিডব্যাক নিয়ে পণ্যটি নিখুঁত করুন।

> "একজন ব্যবহারকারী আপনার সফটওয়্যারের জন্য মাসিক বিল পরিশোধ করলেই কেবল আপনার আইডিয়াটি বাস্তব ব্যবসা হিসেবে স্বীকৃতি পায়।"

## চার্ণ (Churn) কমানো ও মূল্য নির্ধারণ

মাইক্রো-সাসে প্রতি মাসে ৫ শতাংশের বেশি গ্রাহক চলে গেলে গ্রোথ থমকে যায়। তাই সাইন-আপের প্রথম ১০ মিনিটের মধ্যেই যেন ব্যবহারকারী প্রথম ফলাফল পান, সেভাবে অনবোর্ডিং সাজান। পাশাপাশি এককালীন লাইসেন্সের বদলে সীমিত আসন ও ফিচারভিত্তিক মাসিক ও বার্ষিক প্ল্যান চালু রাখুন।`,
  },
  {
    post: {
      id: 'post-ecommerce-fulfillment-cod-reduction',
      title: 'অনলাইন স্টোরে রিটার্ন ও ক্যাশ-অন-ডেলিভারি ক্ষতি কমানোর আধুনিক পদ্ধতি',
      slug: 'ecommerce-fulfillment-cod-return-reduction',
      categoryId: 'cat-ecommerce-d2c',
      categoryName: 'ই-কমার্স ও ডি-টু-সি',
      excerpt:
        'ভুয়া অর্ডার ফিল্টারিং, ডেলিভারি চার্জ প্রি-কালেকশন এবং ডিজিটাল ইনভেন্টরি ট্র্যাকিং দিয়ে অনলাইন স্টোরের রিটার্ন হার ১৫ শতাংশ থেকে ৪ শতাংশে নামানোর উপায়।',
      coverImage: '/src/assets/images/post_ecommerce_fulfillment_1797488801996.jpg',
      freeContent: `দক্ষিণ এশিয়ার ই-কমার্স ব্যবসার সবচেয়ে বড় নীরব ঘাতক হলো আনডেলিভারড পার্সেল ও রিটার্ন ব্যয়। একজন ক্রেতা অর্ডার করার পর কুরিয়ার যখন পণ্য ফেরত আনে, তখন শুধু বিক্রিই নষ্ট হয় না—আসা-যাওয়ার ডেলিভারি চার্জ, প্যাকেজিং খরচ ও পণ্যের ক্ষতির পুরো চাপ উদ্যোক্তার ঘাড়ে পড়ে।

সফল অনলাইন স্টোরগুলো কুরিয়ারের ওপর দোষ চাপানোর বদলে নিজেদের চেকআউট ও কনফার্মেশন প্রক্রিয়াতেই এই ঝুঁকি নিয়ন্ত্রণ করে।

## অর্ডার কনফার্মেশন ও ঝুঁকি যাচাই

সব অর্ডার চোখ বন্ধ করে প্যাক না করে কাস্টমারের পূর্ববর্তী ডেলিভারি ইতিহাস, ঠিকানার স্পষ্টতা এবং ফোন নম্বর যাচাইয়ের একটি হালকা অটোমেশন যুক্ত করুন। সন্দেহজনক বা উচ্চ-মূল্যের অর্ডারে স্বয়ংক্রিয় এসএমএস বা ছোট অগ্রিম পেমেন্ট নিশ্চিত করলে অপ্রয়োজনীয় রিটার্ন অর্ধেকে নেমে আসে।`,
      isPaywalled: true,
      priceBdt: 100,
      isPopular: true,
      isPublished: true,
      authorName: 'M Shahid Islam',
      readTimeMinutes: 7,
      publishedAt: '১৩ ডিসেম্বর, ২০২৬',
    },
    lockedContent: `## বারকোড স্ক্যানিং ও শূন্য-ভুল প্যাকিং

গ্রাহক এক সাইজ অর্ডার করে অন্য সাইজ পেলে প্রায় সব ক্ষেত্রেই পার্সেল ফেরত আসে এবং ব্র্যান্ডের সুনাম নষ্ট হয়। প্রতিটি পণ্যে সাধারণ বারকোড লেবেল ও ইনভয়েস স্ক্যানিং যুক্ত করলে ভুল ডেলিভারি প্রায় শূন্যে নেমে আসে—যা বড় গুদাম ছাড়াও ছোট ঘরে বসেই চালু করা সম্ভব।

## বিকাশ ও রকেটে আংশিক অগ্রিমের মনস্তত্ত্ব

পুরো দাম অগ্রিম চাইতে না পারলেও ঢাকার বাইরে অর্ডারের ক্ষেত্রে কেবল কুরিয়ার চার্জটুকু বিকাশ বা রকেটে অগ্রিম নিলে ক্রেতার দায়বদ্ধতা অনেক বেড়ে যায়। পাশাপাশি অনলাইন পেমেন্টে ছোট উপহার বা প্রায়োরিটি ডেলিভারি দিলে প্রি-পেইড অর্ডারের অনুপাত দ্রুত বাড়তে থাকে।`,
  },
  {
    post: {
      id: 'post-organic-seo-content-funnel',
      title: 'বিজ্ঞাপন খরচ কমিয়ে অর্গানিক এসইও ও কনটেন্ট ফানেলে স্থায়ী বিক্রি বৃদ্ধি',
      slug: 'organic-seo-content-funnel-digital-growth',
      categoryId: 'cat-digital-marketing-seo',
      categoryName: 'ডিজিটাল মার্কেটিং ও এসইও',
      excerpt:
        'গুগল সার্চ, বাংলা ও ইংরেজি ব্লগ গাইড এবং লিড-ম্যাগনেটের মাধ্যমে কীভাবে পেইড অ্যাড ছাড়াই প্রতিদিন টার্গেটেড ক্রেতা ওয়েবসাইটে আনা যায়।',
      coverImage: '/src/assets/images/post_digital_marketing_1797488801913.jpg',
      freeContent: `পেইড বিজ্ঞাপন অনেকটা ভাড়া বাসার মতো: যেদিন বাজেট দেওয়া বন্ধ করবেন, সেদিনই ভিজিটর আসা থেমে যাবে। বিপরীতে সার্চ ইঞ্জিন অপ্টিমাইজেশন (SEO) ও সমাধানমূলক কনটেন্ট হলো নিজস্ব সম্পদ—একবার সঠিক নিবন্ধ বা প্রোডাক্ট গাইড র‍্যাঙ্ক করলে মাসের পর মাস বিনামূল্যে ক্রেতা আসতে থাকে।

## ক্রেতার অনুসন্ধানের ভাষা বোঝা

বেশিরভাগ ওয়েবসাইট কেবল মূল কীওয়ার্ড নিয়ে লড়াই করে, যেখানে প্রতিযোগিতা প্রচণ্ড। অথচ প্রকৃত ক্রেতারা অনেক সুনির্দিষ্ট প্রশ্ন সার্চ করেন—যেমন পণ্যের তুলনা, দাম যাচাই, ব্যবহার পদ্ধতি বা নির্দিষ্ট সমস্যার সমাধান। এই হাই-ইনটেন্ট প্রশ্নগুলোর ওপর স্পষ্ট, তথ্যবহুল গাইড প্রকাশ করলে সরাসরি কিনতে আগ্রহী পাঠক পাওয়া যায়।

> "সঠিক সার্চ ইনটেন্ট বুঝে লেখা একটি গভীর বিশ্লেষণধর্মী আর্টিকেল দশটি সাধারণ সোশ্যাল মিডিয়া পোস্টের চেয়ে বেশি বিক্রি এনে দেয়।"`,
      isPaywalled: true,
      priceBdt: 110,
      isPopular: true,
      isPublished: true,
      authorName: 'M Shahid Islam',
      readTimeMinutes: 8,
      publishedAt: '১১ ডিসেম্বর, ২০২৬',
    },
    lockedContent: `## কনটেন্ট থেকে ক্রেতায় রূপান্তরের ৩-ধাপের ফানেল

প্রথম ধাপে তথ্যবহুল আর্টিকেলের মাধ্যমে পাঠকের আস্থা অর্জন করুন। দ্বিতীয় ধাপে আর্টিকেলের মাঝখানে প্রাসঙ্গিক চেকলিস্ট, ক্যালকুলেটর বা সংক্ষিপ্ত গাইডের বিনিময়ে ইমেইল বা ফোন নম্বর সংগ্রহ করুন। তৃতীয় ধাপে সেই সমস্যার সাথে সরাসরি যুক্ত আপনার প্রোডাক্ট, কোর্স বা সার্ভিসের স্পষ্ট প্রস্তাব দিন।

## টেকনিক্যাল এসইও ও কোর ওয়েব ভাইটালস

মোবাইল ইন্টারনেটে আপনার ওয়েবসাইট ২.৫ সেকেন্ডের বেশি সময় নিলে অর্ধেকের বেশি ভিজিটর আগেই ফিরে যান। ছবির সাইজ কমানো, পরিষ্কার হেডিং কাঠামো এবং স্কিমা মার্কআপ নিশ্চিত করলে গুগল র‍্যাঙ্কিং এবং পেজ কনভার্সন—দুটিই একসাথে বাড়ে।`,
  },
  {
    post: {
      id: 'post-online-course-creator-revenue',
      title: 'ভিডিও কোর্স, ডিজিটাল টেমপ্লেট ও পেইড নিউজলেটার থেকে নিয়মিত আয়',
      slug: 'online-courses-templates-creator-monetization',
      categoryId: 'cat-creator-remote-agency',
      categoryName: 'ক্রিয়েটর ও রিমোট এজেন্সি',
      excerpt:
        'একবার তৈরি করে হাজার বার বিক্রির উপযোগী ডিজিটাল পণ্য—যেমন প্রফেশনাল কোর্স, নোশন টেমপ্লেট, কোড ও প্রিমিয়াম কনটেন্টের ব্যবসা মডেল।',
      coverImage: '/src/assets/images/post_creator_courses_1797488799812.jpg',
      freeContent: `ডিজিটাল পণ্যের সবচেয়ে বড় জাদু হলো শূন্য মার্জিনাল কস্ট: একটি ভালো অনলাইন কোর্স, সফটওয়্যার টেমপ্লেট বা গভীর গবেষণা প্রতিবেদন তৈরি করতে আপনার সময় একবারই লাগে, কিন্তু সেটি শত বা হাজার জন পাঠকের কাছে আলাদা গুদাম বা কুরিয়ার খরচ ছাড়াই বিক্রি করা যায়।

তবে কেবল ভিডিও রেকর্ড করে আপলোড করলেই বিক্রি হয় না। সফল ডিজিটাল ক্রিয়েটররা সাধারণ তথ্যের বদলে নির্দিষ্ট একটি দক্ষতা অর্জন বা সময়ের অপচয় বাঁচানোর নিশ্চিত ফলাফল বিক্রি করেন।

## সাধারণ ভিডিও নয়, ফলাফলভিত্তিক ডিজাইন

বিনামূল্যে ইউটিউবে হাজারো টিউটোরিয়াল থাকার যুগে মানুষ টাকার বিনিময়ে কেবল তথ্য কেনে না—তারা কেনে সুশৃঙ্খল কাঠামো, সময়ের সাশ্রয়, বাস্তব প্রজেক্ট ফাইল এবং স্পষ্ট রোডম্যাপ।`,
      isPaywalled: true,
      priceBdt: 90,
      isPopular: true,
      isPublished: true,
      authorName: 'M Shahid Islam',
      readTimeMinutes: 7,
      publishedAt: '৯ ডিসেম্বর, ২০২৬',
    },
    lockedContent: `## প্রি-সেল পদ্ধতিতে ঝুঁকিমুক্ত লঞ্চ

পুরো কোর্স বা টেমপ্লেট প্যাক তিন মাস ধরে বানানোর আগে একটি ল্যান্ডিং পেজ ও সিলেবাস তৈরি করে ৫০ শতাংশ ছাড়ে প্রি-অর্ডার ছাড়ুন। অন্তত ১০ থেকে ১৫ জন আগাম ক্রেতা পেলে বুঝবেন বাজার চাহিদা আছে—এবং তাদের সরাসরি প্রশ্নের উত্তর দিয়েই মূল লেসনগুলো আরও কার্যকরভাবে তৈরি করতে পারবেন।

## মাইক্রো-পেমেন্ট ও বাংলা-বান্ধব পেওয়াল

ক্রেডিট কার্ড সবার না থাকায় দেশে ডিজিটাল পণ্য বিক্রিতে বিকাশ ও রকেট পেওয়াল অপরিহার্য। ৮০ থেকে ৩০০ টাকার ছোট প্রিমিয়াম আর্টিকেল বা টেমপ্লেট দিয়ে পাঠকের আস্থা জিতলে পরবর্তীতে ২,০০০ টাকার পূর্ণাঙ্গ কোর্স বা ওয়ার্কশপ বিক্রি করা অনেক সহজ হয়।`,
  },
  {
    post: {
      id: 'post-mobile-checkout-conversion-bkash',
      title: 'মোবাইল চেকআউট সহজ করে অনলাইন স্টোরের কনভার্সন রেট দ্বিগুণ করার উপায়',
      slug: 'mobile-checkout-optimization-bkash-rocket',
      categoryId: 'cat-ecommerce-d2c',
      categoryName: 'ই-কমার্স ও ডি-টু-সি',
      excerpt:
        'অপ্রয়োজনীয় ফর্ম ফিল্ড কমানো, ১-ক্লিক মোবাইল পেমেন্ট এবং স্বচ্ছ ডেলিভারি খরচের মাধ্যমে কীভাবে কার্ট পরিত্যাগ কমানো যায়।',
      coverImage: '/src/assets/images/post_fintech_checkout_1797488802968.jpg',
      freeContent: `বাংলাদেশের অনলাইন ক্রেতাদের ৮৫ শতাংশের বেশি স্মার্টফোন থেকে ব্রাউজ করেন। অথচ অনেক ওয়েবসাইটের চেকআউট পেজে ১২টি বাধ্যতামূলক ফর্ম ফিল্ড, পাসওয়ার্ড দিয়ে অ্যাকাউন্ট খোলার ঝামেলা এবং শেষ ধাপে এসে অপ্রত্যাশিত ডেলিভারি চার্জ যোগ হয়—ফলে ৭০ শতাংশ ক্রেতাই পেমেন্ট না করে বেরিয়ে যান।

## গেস্ট চেকআউট ও ৩-ফিল্ড ফর্ম

ক্রেতা যখন 'এখনই কিনুন' বাটনে চাপ দেন, তখন তার একমাত্র লক্ষ্য দ্রুত অর্ডার সম্পন্ন করা। নাম, মোবাইল নম্বর এবং পূর্ণ ঠিকানা—এই তিনটি তথ্য নিয়েই অর্ডার নিয়ে নিন; অ্যাকাউন্ট তৈরি ও পাসওয়ার্ড সেট করার অপশন অর্ডার নিশ্চিত হওয়ার পরের পাতায় রাখুন।

## বিকাশ ও রকেট পেমেন্টকে সামনে রাখা

মোবাইল স্ক্রিনে পেমেন্ট বাটন স্পষ্ট ও দৃশ্যমান রাখুন এবং ডেলিভারি চার্জ ও মোট প্রদেয় টাকা শুরু থেকেই খোলাখুলি দেখান। স্বচ্ছ, দ্রুত ও সহজ মোবাইল চেকআউট একই বিজ্ঞাপন বাজেটে আপনার বিক্রয় অনায়াসেই ৩০ থেকে ৫০ শতাংশ বাড়িয়ে দিতে পারে।`,
      isPaywalled: false,
      priceBdt: 0,
      isPopular: true,
      isPublished: true,
      authorName: 'M Shahid Islam',
      readTimeMinutes: 5,
      publishedAt: '৭ ডিসেম্বর, ২০২৬',
    },
    lockedContent: '',
  },
  {
    post: {
      id: 'post-remote-digital-agency-retainer',
      title: 'রিমোট ডিজিটাল এজেন্সি মডেল: প্রজেক্টের বদলে মাসিক রিটেইনার চুক্তি',
      slug: 'remote-digital-agency-monthly-retainer',
      categoryId: 'cat-creator-remote-agency',
      categoryName: 'ক্রিয়েটর ও রিমোট এজেন্সি',
      excerpt:
        'ওয়েব ডেভেলপমেন্ট, ডিজাইন বা মার্কেটিং ফ্রিল্যান্সিংকে কীভাবে অনুমানযোগ্য মাসিক আয়ের রিমোট ডিজিটাল এজেন্সিতে রূপান্তর করবেন।',
      coverImage: '/src/assets/images/post_startup_strategy_1797480438228.jpg',
      freeContent: `এককালীন প্রজেক্টভিত্তিক ফ্রিল্যান্সিংয়ের সবচেয়ে বড় মানসিক চাপ হলো প্রতি মাসে শূন্য থেকে নতুন ক্লায়েন্ট খোঁজা। একটি ওয়েবসাইট বা ক্যাম্পেইন শেষ হলেই আয় বন্ধ হয়ে যায়। এই চক্র ভাঙার সবচেয়ে পরীক্ষিত উপায় হলো প্রজেক্টের বদলে প্রোডাক্টাইজড সার্ভিস ও মাসিক রিটেইনার মডেল।

## এককালীন কাজকে চলমান সেবায় রূপান্তর

একটি কোম্পানি ওয়েবসাইট বানানোর পর তাদের নিয়মিত প্রয়োজন হয় স্পিড অপ্টিমাইজেশন, নতুন ল্যান্ডিং পেজ, এসইও আপডেট, নিরাপত্তা রক্ষণাবেক্ষণ ও অ্যানালিটিক্স রিপোর্ট। প্রজেক্ট হ্যান্ডওভারের সময়ই এই সব মিলিয়ে একটি স্পষ্ট মাসিক কেয়ার প্ল্যান প্রস্তাব করুন।`,
      isPaywalled: true,
      priceBdt: 140,
      isPopular: false,
      isPublished: true,
      authorName: 'M Shahid Islam',
      readTimeMinutes: 8,
      publishedAt: '৫ ডিসেম্বর, ২০২৬',
    },
    lockedContent: `## প্রোডাক্টাইজড সার্ভিস প্যাকেজের কাঠামো

প্রতিটি ক্লায়েন্টের জন্য আলাদা আলাদা কোটেশন বানানোর বদলে নির্দিষ্ট ডেলিভারেবল ও নির্দিষ্ট মূল্যের ২ থেকে ৩টি প্যাকেজ তৈরি করুন। এতে ক্লায়েন্ট দ্রুত সিদ্ধান্ত নিতে পারেন এবং আপনার রিমোট টিম একই প্রক্রিয়ায় বারবার উচ্চমানের কাজ সরবরাহ করতে পারে।

## আন্তর্জাতিক ক্লায়েন্ট ধরে রাখার নিয়ম

প্রতি সপ্তাহের নির্দিষ্ট দিনে একটি ২-মিনিটের ভিডিও আপডেট (Loom বা স্ক্রিন রেকর্ডিং) ও স্পষ্ট মেট্রিক্স পাঠান। সময়মতো স্বচ্ছ যোগাযোগই রিমোট এজেন্সিতে ১২ থেকে ২৪ মাস ক্লায়েন্ট ধরে রাখার সবচেয়ে শক্তিশালী হাতিয়ার।`,
  },
  {
    post: {
      id: 'post-email-automation-retention',
      title: 'সোশ্যাল মিডিয়া অ্যালগরিদম নির্ভরতা কমিয়ে নিজস্ব ইমেইল ও গ্রাহক তালিকা গঠন',
      slug: 'email-automation-customer-list-ownership',
      categoryId: 'cat-digital-marketing-seo',
      categoryName: 'ডিজিটাল মার্কেটিং ও এসইও',
      excerpt:
        'যেকোনো প্ল্যাটফর্মের অর্গানিক রিচ কমে গেলেও কীভাবে নিজস্ব সাবস্ক্রাইবার লিস্ট, সিকোয়েন্স এবং হোয়াটসঅ্যাপ ব্রডকাস্টের মাধ্যমে স্থায়ী বিক্রি বজায় রাখা যায়।',
      coverImage: '/src/assets/images/post_supply_commerce_1797480440457.jpg',
      freeContent: `আপনার ফেসবুক পেজে এক লক্ষ ফলোয়ার থাকলেও একটি পোস্ট করার পর প্ল্যাটফর্মটি সেটি মাত্র ২ থেকে ৩ শতাংশ মানুষের কাছে পৌঁছায়—বাকিদের কাছে যেতে প্রতিবার নতুন করে টাকা খরচ করতে হয়। অর্থাৎ সোশ্যাল মিডিয়া ফলোয়ার আপনার নিজস্ব সম্পদ নয়।

অন্যদিকে একজন আগ্রহী পাঠকের ইমেইল বা সম্মতিভিত্তিক যোগাযোগের তালিকা সম্পূর্ণ আপনার নিয়ন্ত্রণে থাকে।

## সাপ্তাহিক নিউজলেটার ও অটোমেটেড ওয়েলকাম সিরিজ

নতুন কোনো ভিজিটর যখন আপনার সাইট থেকে ফ্রি রিসোর্স ডাউনলোড করেন বা কোনো নিবন্ধে সাইন আপ করেন, তখন থেকেই স্বয়ংক্রিয়ভাবে ৩ থেকে ৫টি মূল্যবান ও বিশ্বাসযোগ্য বার্তা পাঠানোর ব্যবস্থা রাখুন।`,
      isPaywalled: true,
      priceBdt: 80,
      isPopular: false,
      isPublished: true,
      authorName: 'M Shahid Islam',
      readTimeMinutes: 6,
      publishedAt: '৩ ডিসেম্বর, ২০২৬',
    },
    lockedContent: `## কার্ট অ্যাবান্ডনমেন্ট পুনরুদ্ধার

ই-কমার্স ও ডিজিটাল পণ্য ব্যবসায় যারা প্রোডাক্ট কার্টে যোগ করেও পেমেন্ট সম্পন্ন করেননি, তাদের জন্য প্রথম ২ ঘণ্টা ও ২৪ ঘণ্টার মধ্যে একটি ভদ্র রিমাইন্ডার ইমেইল বা মেসেজ চালু রাখলে হারানো অর্ডারের ১২ থেকে ১৮ শতাংশ সহজেই ফিরে আসে।

## স্প্যাম নয়, উপকারী বার্তা

প্রতিটি বার্তায় শুধু বিক্রির বিজ্ঞাপন না দিয়ে পণ্যের বাস্তব ব্যবহার, কেস স্টাডি ও টিপস শেয়ার করুন। এতে গ্রাহক আপনার বার্তা খুলতে আগ্রহী থাকেন এবং লঞ্চের সময় বিক্রি কয়েকগুণ বেড়ে যায়।`,
  },
  {
    post: {
      id: 'post-cross-border-saas-freelance-billing',
      title: 'আন্তর্জাতিক ডিজিটাল সার্ভিস ও সফটওয়্যার রপ্তানিতে পেমেন্ট ও কর ব্যবস্থাপনা',
      slug: 'cross-border-digital-service-billing-export',
      categoryId: 'cat-saas-digital-products',
      categoryName: 'সাস ও ডিজিটাল পণ্য',
      excerpt:
        'বিদেশি ক্লায়েন্ট ও গ্লোবাল মার্কেটপ্লেস থেকে ইনভয়েস তৈরি, বৈধ ব্যাংকিং চ্যানেলে বৈদেশিক মুদ্রা গ্রহণ এবং সফটওয়্যার রপ্তানি নথি সংরক্ষণের ব্যবহারিক নিয়ম।',
      coverImage: '/src/assets/images/post_remittance_banking_1797480642228.jpg',
      freeContent: `বাংলাদেশ থেকে ডিজিটাল পণ্য, সফটওয়্যার ডেভেলপমেন্ট, ডিজাইন ও রিমোট কনসাল্টিং রপ্তানি করে হাজারো উদ্যোক্তা ও ছোট দল বৈদেশিক মুদ্রা অর্জন করছেন। তবে পেমেন্ট গ্রহণ ও আনুষ্ঠানিক নথিপত্র ঠিক না রাখলে পরবর্তীতে ব্যাংক লেনদেন ও আয়কর বিবরণীতে জটিলতা তৈরি হয়।

## পেশাদার ইনভয়েসিং ও চুক্তিপত্র

প্রজেক্ট বা সাবস্ক্রিপশনের শুরুতেই স্পষ্ট স্কোপ অব ওয়ার্ক, পেমেন্ট মাইলস্টোন এবং বিলিং ইনভয়েস সংরক্ষণ করুন। বিদেশি ক্লায়েন্টের জন্য Payoneer, Wise অথবা আন্তর্জাতিক পেমেন্ট গেটওয়ে থেকে সরাসরি আপনার দেশীয় ব্যবসায়িক ব্যাংক হিসাবে অর্থ আনলে প্রতিটি লেনদেনের স্বচ্ছ ট্রেইল থাকে।

## ইআরকিউ ও বৈদেশিক মুদ্রা আয় সনদ (PRC)

ব্যাংক থেকে আসা প্রতিটি বৈদেশিক মুদ্রা লেনদেনের বিপরীতে প্রসিডস রিয়েলাইজেশন সার্টিফিকেট (PRC) সংগ্রহ করে রাখুন। আইটি বা সফটওয়্যার রপ্তানির সঠিক রেকর্ড থাকলে ব্যাংকিং সুবিধা, ক্রেডিট কার্ড সীমা এবং প্রাতিষ্ঠানিক ঋণ পাওয়া অনেক সহজ হয়।`,
      isPaywalled: false,
      priceBdt: 0,
      isPopular: false,
      isPublished: true,
      authorName: 'M Shahid Islam',
      readTimeMinutes: 6,
      publishedAt: '১ ডিসেম্বর, ২০২৬',
    },
    lockedContent: '',
  },
];

export const LEGACY_CATEGORY_IDS = [
  'cat-architecture',
  'cat-river-economy',
  'cat-typography',
  'cat-urban-culture',
  'cat-markets-banking',
  'cat-startups-venture',
  'cat-small-business',
  'cat-personal-finance',
];

export const LEGACY_POST_IDS = [
  'post-brick-monsoon-modernism',
  'post-cane-concrete-galleries',
  'post-boats-of-the-jamuna',
  'post-bengali-movable-type',
  'post-neighborhood-reading-rooms',
  'post-working-capital-dhaka',
  'post-bootstrapped-b2b-playbook',
  'post-export-margin-discipline',
  'post-treasury-bills-compound-income',
  'post-cash-reserve-checklist',
  'post-inflation-hedges-real-returns',
  'post-high-interest-debt-paydown',
  'post-dividend-stocks-dhaka-exchange',
  'post-remittance-fx-savings-rules',
];

export async function seedJournalDatabase(): Promise<void> {
  const [existingCatsSnap, existingPostsSnap] = await Promise.all([
    getDocs(
      query(
        collection(db, 'categories'),
        where('orderIndex', '>=', 0),
        limit(100)
      )
    ),
    getDocs(query(collection(db, 'posts'), limit(100))),
  ]);

  const existingCatIds = new Set<string>();
  const existingCatCreatedAt = new Map<string, unknown>();
  existingCatsSnap.docs.forEach((d) => {
    existingCatIds.add(d.id);
    const data = d.data();
    if (data?.createdAt) existingCatCreatedAt.set(d.id, data.createdAt);
  });

  const existingPostIds = new Set<string>();
  const existingPostCreatedAt = new Map<string, unknown>();
  existingPostsSnap.docs.forEach((d) => {
    existingPostIds.add(d.id);
    const data = d.data();
    if (data?.createdAt) existingPostCreatedAt.set(d.id, data.createdAt);
  });

  // Phase 1: Cleanup legacy documents (if present), publish homepage settings & categories
  const setupBatch = writeBatch(db);

  for (const oldCatId of LEGACY_CATEGORY_IDS) {
    if (existingCatIds.has(oldCatId)) {
      setupBatch.delete(doc(db, 'categories', oldCatId));
    }
  }
  for (const oldPostId of LEGACY_POST_IDS) {
    if (existingPostIds.has(oldPostId)) {
      setupBatch.delete(doc(db, 'posts', oldPostId, 'premium', 'content'));
      setupBatch.delete(doc(db, 'posts', oldPostId));
    }
  }

  setupBatch.set(doc(db, 'siteSettings', 'homepage'), {
    ...DEFAULT_SITE_SETTINGS,
    updatedAt: serverTimestamp(),
  });

  for (const cat of STARTER_CATEGORIES) {
    setupBatch.set(doc(db, 'categories', cat.id), {
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      orderIndex: cat.orderIndex,
      createdAt: existingCatCreatedAt.get(cat.id) ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await setupBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed_setup');
  }

  // Phase 2: Publish all 9 Bangla posts + premium content sub-documents
  const postsBatch = writeBatch(db);
  for (const item of STARTER_POSTS) {
    const { id, ...postFields } = item.post;
    postsBatch.set(doc(db, 'posts', id), {
      ...postFields,
      createdAt: existingPostCreatedAt.get(id) ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    postsBatch.set(doc(db, 'posts', id, 'premium', 'content'), {
      lockedContent: item.lockedContent,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await postsBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed_posts');
  }
}
