import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/hrmsApi';

const send = (path, method, body) => apiRequest(path, { method, body: JSON.stringify(body) });

/** Tickets sent to the Super Admin. The server returns all of them to the Super Admin, and only their own to others. */
export function useTickets(enabled, userId) {
  const [tickets, setTickets] = useState([]);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      setTickets((await apiRequest('/tickets')).tickets);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    setTickets([]);
    if (!enabled) return undefined;
    refresh();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [enabled, userId, refresh]);

  const raise = async (values) => {
    const { ticket } = await send('/tickets', 'POST', values);
    setTickets((prev) => [ticket, ...prev]);
  };

  const update = async (id, values) => {
    const { ticket } = await send(`/tickets/${id}`, 'PATCH', values);
    setTickets((prev) => prev.map((t) => (t.id === id ? ticket : t)));
  };

  const loadScreenshot = async (id) => (await apiRequest(`/tickets/${id}/screenshot`)).screenshot;

  return { tickets, error, refresh, raise, update, loadScreenshot };
}
