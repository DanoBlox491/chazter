import { Suspense, lazy, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { MessageCirclePlus, Search, Sparkles, Plus } from 'lucide-react';
import { ConversationList } from '../components/chat/ConversationList.jsx';
import { NewChatModal } from '../components/chat/NewChatModal.jsx';
import { EmptyState, ListSkeleton, ErrorState } from '../components/ui/States.jsx';
import { Button } from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useWorkspace } from '../context/NewChatContext.jsx';
import { cx } from '../lib/utils/general.js';
import { conversationErrorCopy } from '../lib/utils/conversationError.js';
import { useServers } from '../hooks/useServers.js';
import { CreateServerDialog } from '../components/servers/CreateServerDialog.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';

const ChatWindow = lazy(() => import('../components/chat/ChatWindow.jsx'));
const PeopleDirectory = lazy(() => import('../components/people/PeopleDirectory.jsx'));

/**
 * ChatWorkspace — inbox + right-hand pane.
 *
 *   /app              inbox, with a welcome pane on the right (desktop)
 *   /app/c/:id        inbox + selected conversation
 *   /app/people       inbox + people directory
 *
 * Desktop shows both panes; mobile shows exactly one, chosen by the URL.
 */
export function ChatWorkspace() {
  const { uid } = useAuth();
  const { servers, loading: serversLoading } = useServers();
  const { conversations, loading, error, openComposer, composerOpen, newChatMode, closeComposer, openPalette } =
    useWorkspace();
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [createServerOpen, setCreateServerOpen] = useState(false);

  const isPeopleRoute = location.pathname.endsWith('/people');
  const isPaneOpen = Boolean(conversationId) || isPeopleRoute;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return conversations.filter((conversation) => {
      if (filter === 'unread' && !(conversation.unreadCount > 0)) return false;
      if (filter === 'groups' && conversation.type !== 'group') return false;
      if (!needle) return true;
      const haystack = [
        conversation.name,
        conversation.lastMessage?.text,
        ...Object.values(conversation.members || {}).flatMap((member) => [
          member.displayName,
          member.username,
        ]),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [conversations, filter, query]);

  const selected = conversations.find((conversation) => conversation.id === conversationId) || null;

  return (
    <>
      <div className={cx('workspace', isPaneOpen && 'workspace--split')}>
        <div className={cx('workspace__inbox', isPaneOpen && 'is-hidden-mobile')}>
          <section className="inbox" aria-label="Conversations">
            <header className="inbox__header">
              <div className="inbox__title-row">
                <h1 className="inbox__title">Chats</h1>
                <div className="inbox__title-actions">
                  <kbd
                    className="inbox__kbd"
                    role="button"
                    tabIndex={0}
                    onClick={openPalette}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        openPalette();
                      }
                    }}
                    aria-label="Open quick search"
                    title="Quick search (Ctrl/⌘ K)"
                  >
                    ⌘K
                  </kbd>
                  <Button
                    variant="solid"
                    size="sm"
                    icon={MessageCirclePlus}
                    onClick={() => openComposer('direct')}
                  >
                    New chat
                  </Button>
                </div>
              </div>

              <div className="inbox__search">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Search conversations"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Search conversations"
                />
              </div>

              <div className="inbox__filters" role="tablist" aria-label="Filter conversations">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'unread', label: 'Unread' },
                  { id: 'groups', label: 'Groups' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={filter === tab.id}
                    className={filter === tab.id ? 'is-active' : ''}
                    onClick={() => setFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </header>

            <div className="inbox__scroll">
              {loading ? (
                <ListSkeleton rows={7} />
              ) : error ? (
                /*
                 * A denied read and a network failure need different words and
                 * different actions. `permission-denied` means the server
                 * rejected the query (rules not deployed, or a stale session) —
                 * telling the user to "check your connection" is misleading and
                 * retrying can never work. Everything else is treated as
                 * transient, which the live listener genuinely recovers from.
                 */
                <ErrorState
                  {...conversationErrorCopy(error)}
                  detail={error?.code || undefined}
                  onRetry={() => window.location.reload()}
                  retryLabel={error?.code === 'permission-denied' ? 'Reload Chazter' : 'Try again'}
                />
              ) : conversations.length === 0 && servers.length === 0 && !serversLoading ? (
                <EmptyState
                  icon={Sparkles}
                  title="Your inbox is a fresh page"
                  description="Start a conversation with a friend, or create a small group for the people you talk to most."
                  action={
                    <div className="inbox__empty-actions">
                      <Button
                        variant="solid"
                        size="sm"
                        icon={MessageCirclePlus}
                        onClick={() => openComposer('direct')}
                      >
                        New conversation
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => openComposer('group')}>
                        Create a group
                      </Button>
                    </div>
                  }
                />
              ) : filtered.length === 0 ? (
                <EmptyState
                  compact
                  icon={Search}
                  title={filter === 'unread' ? 'All caught up' : 'No matches'}
                  description={
                    filter === 'unread'
                      ? 'You’ve read everything. Enjoy the quiet.'
                      : 'Try a different name or keyword.'
                  }
                />
              ) : (
                <div className="unified-inbox">
                  <section className="unified-inbox__section" aria-label="Direct messages">
                    <div className="unified-inbox__section-head"><span>Direct Messages</span></div>
                    {filtered.some((item) => item.type !== 'group') ? (
                      <ConversationList
                        conversations={filtered.filter((item) => item.type !== 'group')}
                        uid={uid}
                        activeId={conversationId}
                        onSelect={(id) => navigate(`/app/c/${id}`)}
                      />
                    ) : <p className="unified-inbox__empty">No direct messages</p>}
                  </section>
                  <section className="unified-inbox__section" aria-label="Groups">
                    <div className="unified-inbox__section-head"><span>Groups</span></div>
                    {filtered.some((item) => item.type === 'group') ? (
                      <ConversationList
                        conversations={filtered.filter((item) => item.type === 'group')}
                        uid={uid}
                        activeId={conversationId}
                        onSelect={(id) => navigate(`/app/c/${id}`)}
                      />
                    ) : <p className="unified-inbox__empty">No groups yet</p>}
                  </section>
                  <section className="unified-inbox__section" aria-label="Your servers">
                    <div className="unified-inbox__section-head">
                      <span>Servers</span>
                      <button
                        type="button"
                        className="unified-inbox__add"
                        onClick={() => setCreateServerOpen(true)}
                        aria-label="Create a server"
                        title="Create a server"
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                    {serversLoading ? (
                      <p className="unified-inbox__empty">Loading servers…</p>
                    ) : servers.length ? (
                      <ul className="unified-inbox__servers">
                        {servers.map((server) => (
                          <li key={server.id}>
                            <button
                              type="button"
                              aria-label={server.name}
                              className={cx('unified-inbox__server', location.pathname.startsWith(`/app/s/${server.id}`) && 'is-active')}
                              onClick={() => navigate(`/app/s/${server.id}`)}
                              aria-current={location.pathname.startsWith(`/app/s/${server.id}`) ? 'page' : undefined}
                            >
                              <Avatar name={server.name} size={34} square />
                              <span className="truncate">{server.name}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <button type="button" className="unified-inbox__create" onClick={() => setCreateServerOpen(true)}>
                        <Plus size={15} /> Create your first server
                      </button>
                    )}
                  </section>
                </div>
              )}
            </div>
          </section>
        </div>

        {/*
          * Only mounted when there is something to show. An always-present pane
          * would sit beside the inbox as an empty half-screen column; not
          * rendering it lets the inbox simply fill the workspace instead.
          */}
        {isPaneOpen && (
          <div className="workspace__pane">
            {isPeopleRoute ? (
              <Suspense fallback={<div className="pane-loading" />}>
                <PeopleDirectory onStartChat={(id) => navigate(`/app/c/${id}`)} />
              </Suspense>
            ) : (
              <Suspense fallback={<div className="pane-loading" />}>
                <ChatWindow
                  key={conversationId}
                  conversationId={conversationId}
                  conversation={selected}
                  onBack={() => navigate('/app')}
                />
              </Suspense>
            )}
          </div>
        )}
      </div>

      <NewChatModal open={composerOpen} onClose={closeComposer} initialMode={newChatMode} />
      <CreateServerDialog open={createServerOpen} onClose={() => setCreateServerOpen(false)} />
    </>
  );
}
