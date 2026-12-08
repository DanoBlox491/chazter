import { useEffect, useState } from 'react';
import { Hash, Volume2 } from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { Field } from '../ui/Field.jsx';
import { Modal } from '../ui/Modal.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { createChannel, getServerMembers, normaliseChannelName, validateChannelName } from '../../lib/services/serverService.js';
import { errorMessage } from '../../lib/utils/errors.js';
import { CHANNEL_TOPIC_MAX } from '../../lib/services/models.js';

export function CreateChannelDialog({ open, onClose, serverId, onCreated }) {
  const toast = useToast(); const { user } = useAuth();
  const [name, setName] = useState(''); const [topic, setTopic] = useState('');
  const [kind, setKind] = useState('text'); const [readOnlyIds, setReadOnlyIds] = useState([]);
  const [members, setMembers] = useState([]); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (open && serverId) getServerMembers(serverId).then(setMembers).catch((e) => toast.error('Could not load members', errorMessage(e))); }, [open, serverId, toast]);
  const submit = async (event) => { event.preventDefault(); const message = validateChannelName(name); setError(message); if (message) return; setBusy(true);
    try { const id = await createChannel(serverId, user, { name, topic, kind, readOnlyIds }); toast.success(kind === 'voice' ? 'Voice room created' : 'Text channel created'); setName(''); setTopic(''); setKind('text'); setReadOnlyIds([]); onClose(); onCreated?.(id); }
    catch (e) { toast.error('Could not create channel', errorMessage(e)); } finally { setBusy(false); }
  };
  return <Modal open={open} onClose={onClose} title="Create a channel" description="Choose a text or voice room and set who can send messages." size="sm"
    footer={<><Button variant="quiet" onClick={onClose} disabled={busy}>Cancel</Button><Button variant="solid" onClick={submit} loading={busy} disabled={!normaliseChannelName(name)}>Create channel</Button></>}>
    <form className="stack" style={{ gap: '1rem' }} onSubmit={submit}>
      <div className="stack" style={{ gap: '.45rem' }}><strong>Channel type</strong><div style={{ display: 'flex', gap: '.5rem' }}>
        <Button type="button" variant={kind === 'text' ? 'solid' : 'outline'} icon={Hash} onClick={() => setKind('text')}>Text chat</Button>
        <Button type="button" variant={kind === 'voice' ? 'solid' : 'outline'} icon={Volume2} onClick={() => setKind('voice')}>Voice room</Button></div>
        {kind === 'voice' ? <p className="field__hint">Voice rooms are listed as voice channels; live microphone audio is not enabled yet.</p> : null}</div>
      <Field label="Channel name" leading={<Hash size={15} aria-hidden="true" />} value={name} onChange={(e) => { setName(e.target.value); setError(''); }} error={error} hint="e.g. design, product-updates" maxLength={32} data-autofocus required />
      <Field label="Topic (optional)" value={topic} onChange={(e) => setTopic(e.target.value)} hint="Shown at the top of the channel." maxLength={CHANNEL_TOPIC_MAX} />
      {kind === 'text' ? <div className="stack" style={{ gap: '.5rem' }}><strong>View-only members</strong><p className="field__hint">Selected members can read but cannot send messages.</p>
        {members.filter((m) => m.uid !== user?.uid).map((m) => <label key={m.uid} style={{ display: 'flex', gap: '.6rem', alignItems: 'center' }}><input type="checkbox" checked={readOnlyIds.includes(m.uid)} onChange={(e) => setReadOnlyIds((ids) => e.target.checked ? [...ids, m.uid] : ids.filter((id) => id !== m.uid))} /><span>{m.displayName || m.username || 'Member'}</span><span className="field__hint">{m.username ? '@' + m.username : ''}</span></label>)}</div> : null}
    </form></Modal>;
}