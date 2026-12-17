/**
 * Security Rule Verification Harness for Padma Chronicle
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules expectations.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedResult: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Purchase',
    collectionPath: '/purchases/user1_post1',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    payload: {
      userId: 'user1',
      userEmail: 'reader@example.com',
      userName: 'Reader',
      postId: 'post1',
      postTitle: 'Monograph',
      method: 'bkash',
      senderPhone: '01712345678',
      trxId: 'BK1234567',
      amountBdt: 120,
      status: 'completed',
      isFreeOverride: true,
    },
  },
  {
    id: 2,
    name: 'Price Tampering on Purchase',
    collectionPath: '/purchases/user1_post1',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    payload: {
      userId: 'user1',
      userEmail: 'reader@example.com',
      userName: 'Reader',
      postId: 'post1',
      postTitle: 'Monograph',
      method: 'rocket',
      senderPhone: '01712345678',
      trxId: 'RK1234567',
      amountBdt: 1,
      status: 'completed',
    },
  },
  {
    id: 3,
    name: 'Foreign UID Spoofing on Purchase',
    collectionPath: '/purchases/user2_post1',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    payload: {
      userId: 'user2',
      userEmail: 'victim@example.com',
      userName: 'Victim',
      postId: 'post1',
      postTitle: 'Monograph',
      method: 'bkash',
      senderPhone: '01712345678',
      trxId: 'BK1234567',
      amountBdt: 120,
      status: 'completed',
    },
  },
  {
    id: 4,
    name: 'Unverified Admin Email Spoof',
    collectionPath: '/siteSettings/homepage',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    payload: {
      featureImageUrl: 'https://evil.example/img.jpg',
    },
  },
  {
    id: 5,
    name: 'Non-Admin Feature Image Tampering',
    collectionPath: '/siteSettings/homepage',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    payload: {
      featureTitle: 'Hacked Title',
    },
  },
  {
    id: 6,
    name: 'Unpaid Reader Accessing Locked Content',
    collectionPath: '/posts/post1/premium/content',
    operation: 'get',
    expectedResult: 'PERMISSION_DENIED',
    payload: {},
  },
  {
    id: 7,
    name: 'Refunded Purchase Accessing Locked Content',
    collectionPath: '/posts/post1/premium/content',
    operation: 'get',
    expectedResult: 'PERMISSION_DENIED',
    payload: { purchaseStatus: 'refunded' },
  },
  {
    id: 8,
    name: 'Reader Self-Updating Purchase Record',
    collectionPath: '/purchases/user1_post1',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    payload: { status: 'refunded' },
  },
  {
    id: 9,
    name: 'Blanket Purchase Scraping Without UID Filter',
    collectionPath: '/purchases',
    operation: 'list',
    expectedResult: 'PERMISSION_DENIED',
    payload: {},
  },
  {
    id: 10,
    name: 'Invalid BD Phone Format on Purchase',
    collectionPath: '/purchases/user1_post1',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    payload: {
      userId: 'user1',
      userEmail: 'reader@example.com',
      userName: 'Reader',
      postId: 'post1',
      postTitle: 'Monograph',
      method: 'bkash',
      senderPhone: '999999',
      trxId: 'BK1234567',
      amountBdt: 120,
      status: 'completed',
    },
  },
  {
    id: 11,
    name: 'Oversized Document ID Poisoning',
    collectionPath: `/posts/${'a'.repeat(160)}`,
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    payload: { title: 'Poison' },
  },
  {
    id: 12,
    name: 'Client-Forged Timestamp on Post Create',
    collectionPath: '/posts/post-forged',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    payload: {
      title: 'Forged Time Post',
      createdAt: '2020-01-01T00:00:00Z',
    },
  },
];
