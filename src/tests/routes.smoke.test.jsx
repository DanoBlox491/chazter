import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

/**
 * Route coverage.
 *
 * Every route is mounted with deliberately minimal data (no conversations, no
 * messages, a profile with the fewest fields a real document can have). The
 * goal is to catch render-time crashes that richer fixtures hide — a screen
 * that only works when data happens to be complete is a bug.
 */

const { fixture, authState } = vi.hoisted(() => ({
  fixture: { profile: null, conversations: [], conversationsError: null, messages: [], typing: [], receipts: {}, serverList: [] },
  authState: { user: null },
}));

vi.mock('../lib/firebase/firebase.js', () => ({ auth: { currentUser: null }, db: {}, storage: {}, firebaseApp: {} }));

const noopUnsub = () => {};

vi.mock('../lib/services/userService.js', () => ({
  subscribeUserProfile: (_uid, onData) => {
    onData(fixture.profile);
    return noopUnsub;
  },
  startPresenceHeartbeat: () => noopUnsub,
  stopPresenceHeartbeat: () => {},
  setPresence: () => Promise.resolve(),
  createUserProfile: vi.fn(),
  isUsernameAvailable: vi.fn(() => Promise.resolve({ available: true, reason: '' })),
  updateUserProfile: vi.fn(),
  searchUsers: vi.fn(() => Promise.resolve([])),
  getUserProfile: vi.fn(() => Promise.resolve(null)),
}));

vi.mock('../lib/services/conversationService.js', () => {
  const ok = () => Promise.resolve();
  return {
    subscribeConversations: (_uid, onData, onError) => {
      if (fixture.conversationsError && onError) {
        onError(fixture.conversationsError);
        return noopUnsub;
      }
      onData(fixture.conversations, { fromCache: false });
      return noopUnsub;
    },
    subscribeConversation: (_id, _uid, onData) => {
      onData(fixture.conversations[0] || null);
      return noopUnsub;
    },
    subscribeReadCursors: (_id, onData) => {
      onData(fixture.receipts);
      return noopUnsub;
    },
    subscribeTyping: (_id, _uid, onData) => {
      onData(fixture.typing);
      return noopUnsub;
    },
    normaliseConversation: (conversation) => conversation,
    updateReadCursor: ok,
    setTyping: ok,
    clearTyping: ok,
    markConversationRead: ok,
    startPrivateConversation: ok,
    getFriendshipState: () => Promise.resolve({ status: 'none' }),
    sendFriendRequest: ok,
    cancelFriendRequest: ok,
    acceptFriendRequest: ok,
    declineFriendRequest: ok,
    removeFriend: ok,
    createGroupConversation: ok,
    addGroupMembers: ok,
    removeMember: ok,
    leaveConversation: ok,
    updateGroupInfo: ok,
    setMuted: ok,
    setArchived: ok,
    promoteToAdmin: ok,
    getConversation: () => Promise.resolve(null),
    searchMessages: () => Promise.resolve([]),
    searchAllMessages: () => Promise.resolve([]),
    findUserByUsername: () => Promise.resolve(null),
  };
});

vi.mock('../lib/services/serverService.js', () => ({
  subscribeServers: (_uid, onData) => {
    onData(fixture.serverList);
    return noopUnsub;
  },
  subscribeChannels: (_serverId, _uid, onData) => {
    onData([]);
    return noopUnsub;
  },
  subscribeServer: (_id, onData) => {
    onData(null);
    return noopUnsub;
  },
  getServer: () => Promise.resolve(null),
  getServerMembership: () => Promise.resolve(null),
  getInvite: () => Promise.resolve(null),
  joinViaInvite: vi.fn(),
  canManage: () => false,
  deleteServer: vi.fn(),
  deleteChannel: vi.fn(),
  createServer: vi.fn(),
  createChannel: vi.fn(),
  createInvite: vi.fn(),
  listInvites: () => Promise.resolve([]),
  revokeInvite: vi.fn(),
  inviteUrl: (code) => `https://example.test/join/${code}`,
  validateServerName: () => '',
  validateChannelName: () => '',
  normaliseChannelName: (name) => String(name).toLowerCase(),
}));

vi.mock('../lib/services/messageService.js', () => ({
  subscribeMessages: (_id, handlers) => {
    handlers.onData(fixture.messages, { hasMore: false });
    return noopUnsub;
  },
  fetchOlderMessages: vi.fn(() => Promise.resolve([])),
  sendMessage: vi.fn(),
  deleteMessage: vi.fn(),
}));

vi.mock('../lib/services/storageService.js', () => ({
  MAX_IMAGE_BYTES: 5 * 1024 * 1024,
  ACCEPTED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'],
  validateImageFile: vi.fn(() => null),
  readImageDimensions: vi.fn(() => Promise.resolve({ width: 1, height: 1 })),
  uploadChatImage: vi.fn(() => Promise.resolve({ url: '', storagePath: '' })),
  uploadAvatar: vi.fn(() => Promise.resolve({ url: '' })),
  removeStoredImage: vi.fn(() => Promise.resolve()),
}));

vi.mock('../lib/hooks/useTyping', () => ({}));

vi.mock('firebase/auth', () => ({
  getAuth: () => ({ currentUser: null }),
  onAuthStateChanged: (_auth, callback) => {
    setTimeout(() => callback(authState.user), 0);
    return noopUnsub;
  },
  GoogleAuthProvider: class {
    setCustomParameters() {}
    static credentialFromError() {
      return null;
    }
  },
  EmailAuthProvider: { credential: () => ({}) },
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  signInWithCredential: vi.fn(),
  linkWithCredential: vi.fn(),
  linkWithPopup: vi.fn(),
  fetchSignInMethodsForEmail: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  sendEmailVerification: vi.fn(),
  updateProfile: vi.fn(),
  signOut: vi.fn(),
  setPersistence: vi.fn(),
  browserLocalPersistence: {},
}));

const { App } = await import('../App.jsx');

function signedIn() {
  authState.user = { uid: 'u1', email: 'a@example.com', displayName: 'Ada', providerData: [] };
  fixture.profile = {
    id: 'u1',
    uid: 'u1',
    username: 'ada',
    usernameLower: 'ada',
    displayName: 'Ada',
    email: 'a@example.com',
    photoURL: '',
    bio: '',
    onboardingComplete: true,
    presence: { state: 'online', lastActiveAt: new Date() },
    createdAt: new Date(),
  };
}

beforeEach(() => {
  authState.user = null;
  fixture.profile = null;
  fixture.conversations = [];
  fixture.conversationsError = null;
  fixture.messages = [];
  fixture.typing = [];
  fixture.receipts = {};
  fixture.serverList = [];
});

/** A conversation shaped like the ones the inbox listener emits. */
const conversation = (id) => ({
  id,
  type: 'private',
  memberIds: ['me', 'friend'],
  members: {
    me: { displayName: 'Me' },
    friend: { displayName: 'Friend' },
  },
  lastMessageAt: null,
});

const ROUTES = [
  '/app',
  '/app/people',
  '/app/settings/profile',
  '/app/settings/appearance',
  '/app/settings/performance',
  '/app/settings/account',
  '/app/settings/about',
  '/app/settings?tab=about',
  '/app/settings?tab=performance',
  '/app/servers',
  '/app/s/does-not-exist',
  '/app/s/does-not-exist/settings',
  '/join/abcdefghjk',
  '/app/c/does-not-exist',
  '/welcome',
  '/signin',
  '/signup',
  '/forgot-password',
  '/404',
];

describe.each(ROUTES)('route %s', (route) => {
  it('mounts without hitting the error boundary', async () => {
    signedIn();
    window.history.pushState({}, '', route);
    render(<App />);

    // Wait for the auth resolution tick.
    await waitFor(() => {
      expect(screen.queryByText(/Something slipped/i)).toBeNull();
    });
    await new Promise((resolve) => setTimeout(resolve, 150));

    expect(screen.queryByText(/Something slipped/i)).toBeNull();
  });
});

describe('inbox layout', () => {
  /*
   * The inbox must own the workspace when nothing is selected. An empty pane
   * next to it used to be filled by a full-screen "Pick a chat" takeover; both
   * are gone, so the pane must not be mounted at all - otherwise the inbox is
   * squeezed into a sidebar with a blank half-screen beside it.
   */
  it('does not render a pane when no conversation is selected', async () => {
    signedIn();
    window.history.pushState({}, '', '/app');
    const { container } = render(<App />);

    expect(await screen.findByRole('heading', { name: /chats/i })).toBeInTheDocument();
    expect(container.querySelector('.workspace__pane')).toBeNull();
    expect(container.querySelector('.workspace--split')).toBeNull();
    // The old takeover must not come back either.
    expect(screen.queryByText(/Pick a chat/i)).toBeNull();
  });

  it('shows the unified Direct Messages, Groups, and Servers sections', async () => {
    signedIn();
    fixture.serverList = [{ id: 's1', name: 'Dano Server' }];
    window.history.pushState({}, '', '/app');
    render(<App />);

    expect(await screen.findByRole('region', { name: 'Direct messages' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Groups' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Your servers' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Servers' })).toBeNull();
  });

  it('renders the pane once a conversation is open', async () => {
    signedIn();
    fixture.conversations = [conversation('c1')];
    window.history.pushState({}, '', '/app/c/c1');
    const { container } = render(<App />);

    await screen.findByRole('heading', { name: /chats/i });
    expect(container.querySelector('.workspace__pane')).not.toBeNull();
    expect(container.querySelector('.workspace--split')).not.toBeNull();
  });
});

describe('inbox error states', () => {
  it('renders permission-specific copy when the read is denied', async () => {
    signedIn();
    fixture.conversationsError = Object.assign(new Error('Missing or insufficient permissions.'), {
      code: 'permission-denied',
    });
    window.history.pushState({}, '', '/app');
    render(<App />);

    // The real state must render, with copy that names the actual cause.
    // (The old "aren't available yet" wording implied the chats were gone;
    // this names the request that failed instead.)
    expect(await screen.findByText(/can’t open your chats/i)).toBeInTheDocument();
    expect(screen.getByText(/permission-denied/i)).toBeInTheDocument();

    // And the misleading network wording must be gone.
    expect(screen.queryByText(/Check your connection/i)).toBeNull();
  });

  it('renders reconnect copy for a transient network failure', async () => {
    signedIn();
    fixture.conversationsError = Object.assign(new Error('unavailable'), { code: 'unavailable' });
    window.history.pushState({}, '', '/app');
    render(<App />);

    expect(await screen.findByText(/Reconnecting/i)).toBeInTheDocument();
    expect(screen.queryByText(/Check your connection/i)).toBeNull();
  });
});
