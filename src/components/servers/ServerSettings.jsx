import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Plus, Trash2, UserRoundPlus } from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { Field } from '../ui/Field.jsx';
import { Modal } from '../ui/Modal.jsx';
import { SectionHeader } from '../ui/Misc.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { InviteDialog } from './InviteDialog.jsx';
import { CreateChannelDialog } from './CreateChannelDialog.jsx';
import {
  canManage,
  deleteServer,
  deleteChannel,
  leaveServer,
} from '../../lib/services/serverService.js';
import { INVITE_TYPES, SERVER_ROLES } from '../../lib/services/models.js';
import { errorMessage } from '../../lib/utils/errors.js';

/**
 * ServerSettings — the screen behind `/app/s/:id/settings`.
 *
 * It exists because the sidebar links here: without it that link went
 * nowhere, and — more seriously — there was **no way to leave a server at
 * all**. Joining was permanent. Anything a person can join, they must be able
 * to leave, and anything they can create they must be able to delete.
 */
export function ServerSettings({ server, role, channels, onClose }) {
  const toast = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [channelOpen, setChannelOpen] = useState(false);
  const [LeaveOpen, setLeaveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(null);

  const isOwner = role === SERVER_ROLES.owner;
  const mayManage = canManage(role);
  const removable = channels.filter((channel) => channel.id !== channels[0]?.id);

  const handleLeave = async () => {
    setBusy('leave');
    try {
      await leaveServer(server.id, user.uid);
      toast.info(`Left ${server.name}`, 'You can rejoin with a new invite.');
      navigate('/app/servers', { replace: true });
    } catch (error) {
      toast.error('Could not leave', errorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    if (confirm !== server.name) return;
    setBusy('delete');
    try {
      await deleteServer(server.id, user.uid);
      toast.info('Server deleted', 'Its channels and messages are gone.');
      navigate('/app/servers', { replace: true });
    } catch (error) {
      toast.error('Could not delete server', errorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteChannel = async (channel) => {
    setBusy(channel.id);
    try {
      await deleteChannel(server.id, user.uid, channel.id);
      toast.info(`#${channel.name} deleted`);
    } catch (error) {
      toast.error('Could not delete channel', errorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="server-settings">
      <header className="server-settings__head">
        <div>
          <h1 className="server-settings__title">{server.name}</h1>
          <p className="server-settings__lede">
            {server.memberCount || 1} members · {channels.length} channels · you are the {role}
          </p>
        </div>
        <Button variant="quiet" onClick={onClose}>
          Done
        </Button>
      </header>

      {mayManage ? (
        <>
          <SectionHeader title="Channels" />
          <div className="server-settings__channels">
            {channels.map((channel, index) => (
              <div key={channel.id} className="server-settings__channel">
                <span className="server-settings__channel-name">#{channel.name}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Trash2}
                  loading={busy === channel.id}
                  // The last channel cannot be removed: a server with no
                  // rooms has nowhere to talk.
                  disabled={channels.length <= 1 || index === 0}
                  onClick={() => handleDeleteChannel(channel)}
                >
                  {index === 0 ? 'Default' : 'Delete'}
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" icon={Plus} onClick={() => setChannelOpen(true)}>
              Add a channel
            </Button>
          </div>

          <SectionHeader title="Invites" />
          <p className="server-settings__note">
            Invite links never expire. Anyone with one can join until you revoke it.
          </p>
          <Button variant="outline" size="md" icon={UserRoundPlus} onClick={() => setInviteOpen(true)}>
            Manage invite links
          </Button>
        </>
      ) : (
        <p className="server-settings__note">
          Only owners and admins can change channels or invites here.
        </p>
      )}

      <SectionHeader title={isOwner ? 'Delete this server' : 'Leave this server'} />
      {isOwner ? (
        <>
          <p className="server-settings__note">
            Deleting removes every channel, message and member. This can’t be undone.
            {removable.length ? '' : ''}
          </p>
          <Button variant="danger" size="md" icon={Trash2} onClick={() => setDeleteOpen(true)}>
            Delete server
          </Button>
        </>
      ) : (
        <>
          <p className="server-settings__note">
            You’ll be removed from every channel. Rejoining needs a new invite.
          </p>
          <Button variant="danger" size="md" icon={LogOut} onClick={() => setLeaveOpen(true)}>
            Leave server
          </Button>
        </>
      )}

      <InviteDialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        type={INVITE_TYPES.server}
        targetId={server.id}
        targetName={server.name}
        canCreate={mayManage}
      />
      <CreateChannelDialog
        open={channelOpen}
        onClose={() => setChannelOpen(false)}
        serverId={server.id}
      />

      <Modal
        open={LeaveOpen}
        onClose={() => setLeaveOpen(false)}
        title={`Leave ${server.name}?`}
        description="You can rejoin later if someone sends you a new invite."
        size="sm"
        footer={
          <>
            <Button variant="quiet" onClick={() => setLeaveOpen(false)} disabled={busy === 'leave'}>
              Stay
            </Button>
            <Button variant="danger" onClick={handleLeave} loading={busy === 'leave'}>
              Leave server
            </Button>
          </>
        }
      >
        <p className="server-settings__note">
          You’ll lose access to all {channels.length} channel{channels.length === 1 ? '' : 's'} in
          this server.
        </p>
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={`Delete ${server.name}?`}
        description="Every channel, message and membership is removed. This cannot be undone."
        size="sm"
        footer={
          <>
            <Button variant="quiet" onClick={() => setDeleteOpen(false)} disabled={busy === 'delete'}>
              Keep server
            </Button>
            <Button
              variant="danger"
              onClick={handleDelete}
              loading={busy === 'delete'}
              disabled={confirm !== server.name}
            >
              Delete permanently
            </Button>
          </>
        }
      >
        <div className="stack" style={{ gap: '0.75rem' }}>
          <p className="server-settings__note">
            Type <strong>{server.name}</strong> to confirm.
          </p>
          <Field
            label="Server name"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            placeholder={server.name}
            data-autofocus
          />
        </div>
      </Modal>
    </div>
  );
}
