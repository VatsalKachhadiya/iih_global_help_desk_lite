import { useEffect } from 'react';
import { io, type Socket } from 'socket.io-client';
import { toast } from 'react-hot-toast';
import { useDispatch } from 'react-redux';
import { api } from './api';
import type { User } from '../types';

export function Realtime({ user }: { user: User }) {
  const dispatch = useDispatch();
  useEffect(() => {
    const socket: Socket = io('/', { path: '/socket.io', withCredentials: true, reconnection: true });
    let connectedOnce = false;
    const events = ['ticket:created', 'ticket:updated', 'ticket:assigned', 'ticket:deleted', 'comment:added'] as const;
    const labels: Record<(typeof events)[number], string> = { 'ticket:created': 'New ticket created', 'ticket:updated': 'Ticket status updated', 'ticket:assigned': 'Ticket assigned', 'ticket:deleted': 'Ticket deleted', 'comment:added': 'New comment added' };
    const listeners = events.map(event => {
      const listener = (payload: { id: string; actorId?: string }) => {
        dispatch(api.util.invalidateTags(['Tickets', { type: 'Ticket', id: payload.id }]));
        if (payload.actorId !== user.id) toast(labels[event]);
      };
      socket.on(event, listener);
      return [event, listener] as const;
    });
    socket.on('user:role_updated', () => { dispatch(api.util.invalidateTags(['Me', 'Tickets', 'Users'])); socket.disconnect(); socket.connect(); toast('Your permissions were updated'); });
    socket.on('connect', () => {
      if (connectedOnce) dispatch(api.util.invalidateTags(['Me', 'Tickets', 'Users']));
      connectedOnce = true;
    });
    return () => { listeners.forEach(([event, listener]) => socket.off(event, listener)); socket.disconnect(); };
  }, [dispatch, user.id]);
  return null;
}
