/**
 * Friend requests and accepted friendships.
 *
 * Requests are directional and deterministic; accepted friendships are
 * stored once under a stable, sorted pair id.
 */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase/firebase.js';
import { getUserProfile } from './userService.js';

const requests = () => collection(db, 'friendRequests');
const friendships = () => collection(db, 'friendships');
const requestRef = (senderId, receiverId) => doc(db, 'friendRequests', friendRequestId(senderId, receiverId));
const friendshipRef = (uidA, uidB) => doc(db, 'friendships', friendshipId(uidA, uidB));

export function friendRequestId(senderId, receiverId) {
  return `${senderId}__${receiverId}`;
}

export function friendshipId(uidA, uidB) {
  return [uidA, uidB].sort().join('__');
}

/** Resolve the relationship from the three authoritative documents. */
export async function getFriendRelationship(uid, otherUid) {
  if (!uid || !otherUid || uid === otherUid) return { status: 'none' };
  const [friendSnap, outgoingSnap, incomingSnap] = await Promise.all([
    getDoc(friendshipRef(uid, otherUid)),
    getDoc(requestRef(uid, otherUid)),
    getDoc(requestRef(otherUid, uid)),
  ]);
  if (friendSnap.exists()) return { status: 'friends' };
  if (incomingSnap.exists()) return { status: 'incoming', request: { id: incomingSnap.id, ...incomingSnap.data() } };
  if (outgoingSnap.exists()) return { status: 'outgoing', request: { id: outgoingSnap.id, ...outgoingSnap.data() } };
  return { status: 'none' };
}

/** Send a request, or return the existing relationship without duplicating it. */
export async function sendFriendRequest(senderProfile, receiverProfile) {
  const senderId = senderProfile?.uid;
  const receiverId = receiverProfile?.uid;
  if (!senderId || !receiverId || senderId === receiverId) {
    throw new Error('You cannot send a friend request to this account.');
  }
  const relationship = await getFriendRelationship(senderId, receiverId);
  if (relationship.status !== 'none') return relationship;
  const ref = requestRef(senderId, receiverId);
  await setDoc(ref, {
    senderId,
    receiverId,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { status: 'outgoing' };
}

/** Accepting is atomic: create the friendship and consume the pending request. */
export async function acceptFriendRequest(request, uid) {
  if (!request?.id || request.receiverId !== uid || !request.senderId) {
    throw new Error('That friend request is no longer available.');
  }
  const batch = writeBatch(db);
  batch.set(friendshipRef(uid, request.senderId), {
    memberIds: [uid, request.senderId].sort(),
    createdBy: uid,
    requestId: request.id,
    createdAt: serverTimestamp(),
  });
  batch.delete(doc(db, 'friendRequests', request.id));
  await batch.commit();
}

/** Decline an incoming request or cancel your own outgoing request. */
export async function declineFriendRequest(requestId) {
  if (!requestId) return;
  await deleteDoc(doc(db, 'friendRequests', requestId));
}

export async function cancelFriendRequest(uid, otherUid) {
  await deleteDoc(requestRef(uid, otherUid));
}

export async function removeFriend(uid, otherUid) {
  await deleteDoc(friendshipRef(uid, otherUid));
}

/** Live incoming requests for the People screen. */
export function subscribeIncomingFriendRequests(uid, onData, onError) {
  if (!uid) return () => {};
  const q = query(requests(), where('receiverId', '==', uid), where('status', '==', 'pending'));
  let generation = 0;
  return onSnapshot(
    q,
    (snap) => {
      const current = ++generation;
      Promise.all(snap.docs.map(async (item) => {
        const request = { id: item.id, ...item.data() };
        const sender = await getUserProfile(request.senderId).catch(() => null);
        return { ...request, sender };
      })).then((items) => {
        if (current === generation) onData(items);
      }).catch(onError);
    },
    onError,
  );
}
