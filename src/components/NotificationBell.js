"use client";
import { useEffect, useState, useRef } from "react";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef();

  useEffect(() => {
    fetchList();
    function onClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    window.addEventListener('click', onClick);
    return () => window.removeEventListener('click', onClick);
  }, []);

  async function fetchList() {
    setLoading(true);
    try {
      const res = await fetch('/api/notifications', { credentials: 'include' });
      if (res.ok) setNotes(await res.json());
    } catch (e) {
      console.error('Error loading notifications', e);
    } finally {
      setLoading(false);
    }
  }

  const unread = notes.filter(n => n.read === 0).length;

  async function markRead(id) {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, read: true })
      });
      if (res.ok) fetchList();
    } catch (e) { console.error(e); }
  }

  // mark all unread as read (optimistic locally, persist in background)
  async function markAllRead() {
    const unread = notes.filter(n => n.read === 0).map(n => n.id);
    if (unread.length === 0) return;
    // Optimistically update UI
    setNotes(prev => prev.map(n => ({ ...n, read: 1 })));
    // Persist in background
    for (const id of unread) {
      try {
        await fetch('/api/notifications', {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, read: true })
        });
      } catch (e) {
        console.error('Failed to mark notification read', id, e);
      }
    }
  }

  async function remove(id) {
    try {
      const res = await fetch(`/api/notifications?id=${id}`, { method: 'DELETE', credentials: 'include' });
      if (res.ok) fetchList();
    } catch (e) { console.error(e); }
  }

  function getNotificationMessage(notification) {
    const { type, data } = notification;
    
    if (type === 'task_turned_in' && data) {
      return `${data.user_name} has turned in ${data.task_name}`;
    }
    
    if (data?.message) {
      return data.message;
    }
    
    if (data) {
      return JSON.stringify(data);
    }
    
    return type;
  }

  return (
    <div ref={ref} className="relative">
      <button onClick={async () => {
        const willOpen = !open;
        setOpen(willOpen);
        if (willOpen) {
          // ensure we have the latest list first
          if (notes.length === 0) await fetchList();
          markAllRead();
        }
      }} className="relative p-2 rounded-full hover:bg-gray-100">
        🔔
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs px-1 rounded-full">{unread}</span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border p-3 z-50">
          <div className="flex items-center justify-between mb-2">
            <strong>Notifications</strong>
            <button onClick={() => { fetchList(); }} className="text-xs text-gray-500">Refresh</button>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {loading ? <div className="text-sm text-gray-500">Loading...</div> : (
              notes.length === 0 ? <div className="text-sm text-gray-500">No notifications</div> : (
                notes.map(n => (
                  <div key={n.id} className={`p-2 rounded mb-2 ${n.read ? 'bg-gray-50' : 'bg-gray-100'}`}>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="text-sm font-medium capitalize">{n.type.replace(/_/g, ' ')}</div>
                        <div className="text-xs text-gray-600">{getNotificationMessage(n)}</div>
                        <div className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</div>
                      </div>
                      <div className="ml-2 flex flex-col items-end gap-1">
                        {!n.read && <button onClick={() => markRead(n.id)} className="text-xs text-blue-600">Mark</button>}
                        <button onClick={() => remove(n.id)} className="text-xs text-red-600">Remove</button>
                      </div>
                    </div>
                  </div>
                ))
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
