import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Bell, Check, CheckCheck, Droplet, HeartHandshake, MapPin, Megaphone, Phone } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { EmptyState, ErrorMessage, Loading, SuccessMessage } from "../components/Feedback";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";
import { formatDate, titleCase } from "../utils/format";

const iconByType = { request: HeartHandshake, donation: Droplet, camp: Megaphone, system: Bell };

export default function NotificationsPage() {
  const { user, socket } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [dismissedRequests, setDismissedRequests] = useState(new Set());
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const liveNotifications = useRef(new Map());
  const seenNotifications = useRef(new Set());

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/notifications");
      const serverIds = new Set(data.notifications.map((item) => item._id));
      serverIds.forEach((id) => seenNotifications.current.add(id));
      const merged = new Map(data.notifications.map((item) => [item._id, item]));
      liveNotifications.current.forEach((item, id) => {
        if (!merged.has(id)) merged.set(id, item);
      });
      setNotifications([...merged.values()].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
      const additionalUnread = [...liveNotifications.current.values()]
        .filter((item) => !serverIds.has(item._id) && !item.readAt).length;
      setUnreadCount(data.unreadCount + additionalUnread);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadNotifications(); }, [loadNotifications]);

  useEffect(() => {
    if (!socket) return undefined;
    const updateEmergencyRequest = (event) => {
      if (!event?.requestId) return;
      setNotifications((current) => current.map((item) => item.request?._id === event.requestId
        ? {
            ...item,
            request: {
              ...item.request,
              status: event.status,
              acceptedDonorCount: event.acceptedDonorCount,
            },
          }
        : item));
    };
    const addNotification = (event) => {
      if (!event?.notification?._id) return;
      const notification = { ...event.notification, request: event.request || event.notification.request };
      liveNotifications.current.set(notification._id, notification);
      if (!seenNotifications.current.has(notification._id)) {
        seenNotifications.current.add(notification._id);
        if (!notification.readAt) setUnreadCount((count) => count + 1);
      }
      setNotifications((current) => {
        if (current.some((item) => item._id === notification._id)) return current;
        return [notification, ...current];
      });
    };
    socket.on("receiveEmergencyNotification", addNotification);
    socket.on("requestAccepted", addNotification);
    socket.on("emergencyRequestUpdated", updateEmergencyRequest);
    return () => {
      socket.off("receiveEmergencyNotification", addNotification);
      socket.off("requestAccepted", addNotification);
      socket.off("emergencyRequestUpdated", updateEmergencyRequest);
    };
  }, [socket]);

  async function markRead(notification) {
    if (notification.readAt) return;
    try {
      const { data } = await api.patch(`/notifications/${notification._id}/read`);
      const updatedNotification = { ...data.notification, request: notification.request };
      setNotifications((current) => current.map((item) => item._id === notification._id ? updatedNotification : item));
      liveNotifications.current.set(notification._id, updatedNotification);
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function markAllRead() {
    try {
      await api.patch("/notifications/read-all");
      const readAt = new Date().toISOString();
      setNotifications((current) => current.map((item) => {
        const updated = { ...item, readAt: item.readAt || readAt };
        liveNotifications.current.set(item._id, updated);
        return updated;
      }));
      setUnreadCount(0);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function respondToEmergency(notification, action) {
    const requestId = notification.request?._id;
    if (!requestId || !socket?.connected) {
      setError("Real-time connection is unavailable. Reconnect and try again.");
      return;
    }
    setBusy(`${action}:${requestId}`);
    setError("");
    setSuccess("");
    try {
      const result = await new Promise((resolve, reject) => {
        const eventName = action === "accept" ? "requestAccepted" : "rejectEmergencyRequest";
        socket.emit(eventName, { requestId }, (response) => {
          if (response?.ok) resolve(response);
          else reject(new Error(response?.message || "Could not update this emergency request."));
        });
      });

      if (action === "accept") {
        setNotifications((current) => current.map((item) => item._id === notification._id
          ? {
              ...item,
              request: {
                ...item.request,
                status: result.status,
                acceptedDonorCount: result.acceptedDonors,
                acceptedByCurrentDonor: true,
              },
            }
          : item));
        setSuccess(`You accepted the request. ${result.acceptedDonors} of ${result.units} donor places filled.`);
      } else {
        setDismissedRequests((current) => new Set([...current, requestId]));
        setSuccess("Emergency request dismissed.");
      }
      await markRead(notification);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <PageHeader eyebrow="STAY IN THE LOOP" title="Notifications" description="Important updates and messages from your LifeLink community." action={unreadCount > 0 && <button className="button button-outline" onClick={markAllRead}><CheckCheck size={16} />Mark all as read</button>} />
      <ErrorMessage>{error}</ErrorMessage>
      <SuccessMessage>{success}</SuccessMessage>
      {loading ? <Loading label="Loading notifications…" /> : notifications.length === 0
        ? <EmptyState icon={Bell} title="You're all caught up" description="When something needs your attention, you'll find it here." />
        : <section className="panel notification-panel"><div className="notification-summary"><span><strong>{unreadCount}</strong> unread {unreadCount === 1 ? "update" : "updates"}</span><span>Most recent first</span></div>
          <div className="notification-list">{notifications.map((notification) => {
            const Icon = iconByType[notification.type] || Bell;
            const request = notification.request;
            const isEmergency = request?.isEmergency;
            const requestId = request?._id;
            const canRespond = isEmergency
              && user.role === "donor"
              && request.bloodGroup === user.bloodGroup
              && user.availableToDonate
              && user.emergencyNotificationsEnabled
              && !request.acceptedByCurrentDonor
              && !request.rejectedByCurrentDonor
              && ["open", "matched"].includes(request.status)
              && (request.acceptedDonorCount || 0) < request.units
              && !dismissedRequests.has(String(requestId));
            return <article className={`notification-item ${notification.readAt ? "is-read" : "is-unread"} ${isEmergency ? `emergency-alert urgency-${request.urgency}` : ""}`} key={notification._id} onClick={() => markRead(notification)}>
              <span className={`notification-icon notification-${notification.type}`}><Icon size={18} /></span>
              <div className="notification-copy">
                <div className="notification-title"><strong>{notification.title}</strong>{!notification.readAt && <span className="unread-dot" />}</div>
                <p>{notification.message}</p>
                {isEmergency && <div className="emergency-alert-details">
                  <span><strong>Patient:</strong> {request.patientName}</span>
                  <span><strong>Blood:</strong> {request.bloodGroup} · {request.units} {request.units === 1 ? "unit" : "units"}</span>
                  <span><MapPin size={13} /> {request.hospital}, {request.city}{request.state ? `, ${request.state}` : ""}</span>
                  <span><Phone size={13} /> {request.contactNumber}</span>
                  <span><AlertCircle size={13} /> {titleCase(request.urgency)} priority</span>
                  {request.emergencyDescription && <p>{request.emergencyDescription}</p>}
                  <small>{request.acceptedDonorCount || 0} of {request.units} donor places accepted</small>
                  {canRespond && <div className="emergency-alert-actions">
                    <button className="button button-primary" disabled={busy === `accept:${requestId}`} onClick={(event) => { event.stopPropagation(); respondToEmergency(notification, "accept"); }}>{busy === `accept:${requestId}` ? "Accepting…" : "Accept request"}</button>
                    <button className="button button-outline" disabled={busy === `reject:${requestId}`} onClick={(event) => { event.stopPropagation(); respondToEmergency(notification, "reject"); }}>{busy === `reject:${requestId}` ? "Dismissing…" : "Reject"}</button>
                  </div>}
                  {request.acceptedByCurrentDonor && <small className="emergency-accepted"><Check size={13} /> You accepted this request</small>}
                </div>}
                <time>{formatDate(notification.createdAt, { month: "short", day: "numeric", year: "numeric" })} · {new Date(notification.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
              </div>
              {!notification.readAt && <button className="mark-read-button" title="Mark as read" aria-label="Mark notification as read" onClick={(event) => { event.stopPropagation(); markRead(notification); }}><Check size={16} /></button>}
            </article>;
          })}</div></section>}
    </>
  );
}
