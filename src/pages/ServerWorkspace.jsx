import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Plus, X } from 'lucide-react';
import { AppLoading, ErrorState } from '../components/ui/States.jsx';
import { ServerSidebar } from '../components/servers/ServerSidebar.jsx';
import { ChannelView } from '../components/servers/ChannelView.jsx';
import { ServerSettings } from '../components/servers/ServerSettings.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { ConversationList } from '../components/chat/ConversationList.jsx';
import { CreateServerDialog } from '../components/servers/CreateServerDialog.jsx';
import { useWorkspace } from '../context/NewChatContext.jsx';
import { useServers } from '../hooks/useServers.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMediaQuery } from '../hooks/useMisc.js';
import { getServer, getServerMembership, subscribeChannels } from '../lib/services/serverService.js';
import { conversationErrorCopy, DEPLOY_RULES_COMMAND } from '../lib/utils/conversationError.js';
import { cx } from '../lib/utils/general.js';

/**
 * ServerWorkspace — the shell for /app/s/*.
 *
 * Layout: server rail (all servers) → channel sidebar → channel content.
 * On mobile the sidebars become sheets that slide in from the left.
 */
export default function ServerWorkspace() {
  const { serverId, channelId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  // `/app/s/:id/settings` has no channel segment; it renders the management
  // panel instead of a conversation.
  const isSettings = location.pathname.endsWith('/settings');
  const { user } = useAuth();
  const { conversations } = useWorkspace();
  const isDesktop = useMediaQuery('(min-width: 900px)');
  const { servers, loading: serversLoading, error: serversError } = useServers();
  const [server, setServer] = useState(null);
  const [role, setRole] = useState(null);
  const [serverLoading, setServerLoading] = useState(Boolean(serverId));
  const [serverError, setServerError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [channels, setChannels] = useState([]);

  // Load the server + the caller's membership record.
  useEffect(() => {
    let cancelled = false;
    if (!serverId || !user) {
      setServerLoading(false);
      return undefined;
    }
    setServerLoading(true);
    setServerError(null);
    Promise.all([getServer(serverId), getServerMembership(serverId, user.uid)])
      .then(([foundServer, membership]) => {
        if (cancelled) return;
        if (!foundServer) {
          setServerError({ code: 'not-found' });
          return;
        }
        if (!membership) {
          setServerError({ code: 'not-a-member' });
          return;
        }
        setServer(foundServer);
        setRole(membership.role);
      })
      .catch((loadError) => {
        if (!cancelled) setServerError(loadError);
      })
      .finally(() => {
        if (!cancelled) setServerLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [serverId, user]);

  // Live channel list: the header needs the channel's name and topic, and
  // "open the first channel" needs a real id rather than a guess.
  useEffect(() => {
    if (!serverId) {
      setChannels([]);
      return undefined;
    }
    return subscribeChannels(
      serverId,
      user?.uid,
      setChannels,
      (listenerError) => {
        if (!import.meta.env.PROD) console.warn('[chazter] channels', listenerError?.code);
      },
    );
  }, [serverId, user?.uid]);

  // If a server route is opened without a channel, go to its first channel.
  useEffect(() => {
    if (!server || channelId || isSettings || !channels.length) return;
    navigate(`/app/s/${server.id}/c/${channels[0].id}`, { replace: true });
  }, [server, channelId, channels, navigate, isSettings]);

  const activeChannel = channels.find((entry) => entry.id === channelId) || null;

  if (serversLoading && !server) return <AppLoading />;

  if (serversError) {
    // Name the subject accurately: this screen is about servers, not chats.
    const copy = conversationErrorCopy(serversError, { subject: 'servers' });
    return (
      <ErrorState
        title={copy.title}
        description={
          copy.action === 'deploy-rules'
            ? `${copy.description} Run ${DEPLOY_RULES_COMMAND} from the project folder, then reload.`
            : copy.description
        }
        detail={serversError?.code}
        onRetry={() => window.location.reload()}
        retryLabel={copy.action === 'deploy-rules' ? 'Reload Chazter' : 'Try again'}
      />
    );
  }

  if (serverLoading) return <AppLoading />;

  if (serverError) {
    const notMember = serverError.code === 'not-a-member';
    return (
      <ErrorState
        title={notMember ? 'You’re not in this server' : 'This server isn’t available'}
        description={
          notMember
            ? 'Ask an admin for an invite link and you’ll be added to every channel.'
            : 'It may have been deleted. Try another server from the rail.'
        }
        detail={serverError.code}
        onRetry={() => navigate('/app/servers')}
        retryLabel="Back to servers"
      />
    );
  }

  // Route changes render once before the loading effect runs. Never pass a
  // missing server into children that read server.id/name during that frame.
  if (!server) return <AppLoading />;

  return (
    <div className={cx('server-workspace', sidebarOpen && 'is-sidebar-open')}>
      <aside className="server-workspace__directory" aria-label="Chats, groups, and servers">
        <div className="server-workspace__directory-head">Direct Messages</div>
        {conversations.filter((item) => item.type !== 'group').length ? (
          <ConversationList conversations={conversations.filter((item) => item.type !== 'group')} uid={user?.uid} onSelect={(id) => navigate(`/app/c/${id}`)} />
        ) : <p className="server-workspace__directory-empty">No direct messages</p>}
        <div className="server-workspace__directory-head">Groups</div>
        {conversations.filter((item) => item.type === 'group').length ? (
          <ConversationList conversations={conversations.filter((item) => item.type === 'group')} uid={user?.uid} onSelect={(id) => navigate(`/app/c/${id}`)} />
        ) : <p className="server-workspace__directory-empty">No groups yet</p>}
        <div className="server-workspace__directory-head">
          <span>Servers</span>
          <button type="button" className="unified-inbox__add" onClick={() => setCreateOpen(true)} aria-label="Create a server"><Plus size={15} /></button>
        </div>
        {serversLoading ? <p className="server-workspace__directory-empty">Loading servers…</p> : null}
        {servers.map((entry) => (
          <button key={entry.id} type="button" aria-label={entry.name} className={cx('unified-inbox__server', entry.id === serverId && 'is-active')} onClick={() => navigate(`/app/s/${entry.id}`)} aria-current={entry.id === serverId ? 'page' : undefined}>
            <Avatar name={entry.name} size={32} square />
            <span className="truncate">{entry.name}</span>
          </button>
        ))}
      </aside>

      <div className={cx('server-workspace__sidebar', sidebarOpen && 'is-open')}>
        <button
          type="button"
          className="server-workspace__sidebar-close"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close channel list"
        >
          <X size={16} />
        </button>
        <ServerSidebar server={server} role={role} onClose={() => setSidebarOpen(false)} />
      </div>

      {sidebarOpen && !isDesktop ? (
        <button
          type="button"
          className="server-workspace__scrim"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close channel list"
        />
      ) : null}

      <div className="server-workspace__body">
        {isSettings ? (
          <ServerSettings
            server={server}
            role={role}
            channels={channels}
            onClose={() => navigate(server.channelIds?.[0] ? `/app/s/${server.id}/c/${server.channelIds[0]}` : '/app/servers')}
          />
        ) : null}
        {!isSettings && channelId ? (
          <ChannelView
            channelId={channelId}
            channel={activeChannel}
            server={server}
            onOpenSidebar={() => setSidebarOpen(true)}
          />
        ) : null}
      </div>
      <CreateServerDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}

