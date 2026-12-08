import { useCallback, useEffect, useState } from "react";
import { Bell, Check, CheckCheck, Circle, Droplet, HeartHandshake, Megaphone } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { EmptyState, ErrorMessage, Loading } from "../components/Feedback";
import api, { getErrorMessage } from "../services/api";
import { formatDate } from "../utils/format";

const iconByType = { request: HeartHandshake, donation: Droplet, camp: Megaphone, system: Bell };

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/notifications");
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadNotifications(); }, [loadNotifications]);

  async function markRead(notification) {
    if (notification.readAt) return;
    try {
      const { data } = await api.patch(`/notifications/${notification._id}/read`);
      setNotifications((current) => current.map((item) => item._id === notification._id ? data.notification : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function markAllRead() {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
      setUnreadCount(0);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  return (
    <>
      <PageHeader eyebrow="STAY IN THE LOOP" title="Notifications" description="Important updates and messages from your LifeLink community." action={unreadCount > 0 && <button className="button button-outline" onClick={markAllRead}><CheckCheck size={16} />Mark all as read</button>} />
      <ErrorMessage>{error}</ErrorMessage>
      {loading ? <Loading label="Loading notifications…" /> : notifications.length === 0
        ? <EmptyState icon={Bell} title="You're all caught up" description="When something needs your attention, you'll find it here." />
        : <section className="panel notification-panel"><div className="notification-summary"><span><strong>{unreadCount}</strong> unread {unreadCount === 1 ? "update" : "updates"}</span><span>Most recent first</span></div>
          <div className="notification-list">{notifications.map((notification) => {
            const Icon = iconByType[notification.type] || Bell;
            return <article className={`notification-item ${notification.readAt ? "is-read" : "is-unread"}`} key={notification._id} onClick={() => markRead(notification)}>
              <span className={`notification-icon notification-${notification.type}`}><Icon size={18} /></span>
              <div className="notification-copy"><div className="notification-title"><strong>{notification.title}</strong>{!notification.readAt && <span className="unread-dot" />}</div><p>{notification.message}</p><time>{formatDate(notification.createdAt, { month: "short", day: "numeric", year: "numeric" })} · {new Date(notification.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></div>
              {!notification.readAt && <button className="mark-read-button" title="Mark as read" aria-label="Mark notification as read" onClick={(event) => { event.stopPropagation(); markRead(notification); }}><Check size={16} /></button>}
            </article>;
          })}</div></section>}
    </>
  );
}
