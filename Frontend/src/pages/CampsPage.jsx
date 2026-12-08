import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Check, Clock3, MapPin, Plus, Users, X } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { EmptyState, ErrorMessage, Loading, SuccessMessage } from "../components/Feedback";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";
import { formatDate } from "../utils/format";

const initialForm = { title: "", description: "", organizer: "", location: "", city: "", state: "", startsAt: "", endsAt: "", capacity: 100 };

export default function CampsPage() {
  const { user } = useAuth();
  const [camps, setCamps] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadCamps = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/camps");
      setCamps(data.camps);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadCamps(); }, [loadCamps]);

  async function createCamp(event) {
    event.preventDefault();
    setBusy("create");
    setError("");
    try {
      await api.post("/camps", { ...form, capacity: Number(form.capacity) });
      setForm(initialForm);
      setShowForm(false);
      setSuccess("Your donation camp has been published.");
      await loadCamps();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  async function joinCamp(camp) {
    setBusy(camp._id);
    setError("");
    setSuccess("");
    try {
      const { data } = await api.post(`/camps/${camp._id}/join`);
      setSuccess(data.message);
      await loadCamps();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  async function cancelCamp(camp) {
    setBusy(camp._id);
    setError("");
    try {
      await api.patch(`/camps/${camp._id}/cancel`);
      setSuccess("The camp has been cancelled.");
      await loadCamps();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  const isRegistered = (camp) => camp.attendees?.some((attendee) => String(attendee) === String(user.id || user._id));

  return (
    <>
      <PageHeader eyebrow="GIVE TOGETHER" title="Donation camps" description="Meet fellow donors, give blood, and help build a healthier community." action={user.role === "admin" && <button className="button button-primary" onClick={() => { setShowForm(!showForm); setError(""); }}><Plus size={17} />{showForm ? "Close form" : "Create a camp"}</button>} />
      <ErrorMessage>{error}</ErrorMessage>
      <SuccessMessage>{success}</SuccessMessage>
      {showForm && user.role === "admin" && <section className="panel form-panel">
        <div className="panel-heading"><div><span className="eyebrow">COMMUNITY EVENT</span><h2>Publish a donation camp</h2></div><button className="icon-button" onClick={() => setShowForm(false)} aria-label="Close form"><X size={18} /></button></div>
        <form className="data-form" onSubmit={createCamp}>
          <label>Camp name<input required maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Give the event a name" /></label>
          <label>Organizer<input required maxLength={120} value={form.organizer} onChange={(e) => setForm({ ...form, organizer: e.target.value })} placeholder="Organization or host" /></label>
          <label>Location<input required maxLength={160} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Venue address" /></label>
          <label>City<input required maxLength={80} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" /></label>
          <label>State<input maxLength={80} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="State (optional)" /></label>
          <label>Capacity<input type="number" min="1" max="10000" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></label>
          <label>Starts<input type="datetime-local" required value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /></label>
          <label>Ends<input type="datetime-local" required value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} /></label>
          <label className="form-span">About this camp<textarea rows="3" maxLength={1500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Tell people what to expect" /></label>
          <div className="form-span form-actions"><button className="button button-primary" type="submit" disabled={busy === "create"}>{busy === "create" ? "Publishing…" : "Publish camp"}</button><button type="button" className="button button-quiet" onClick={() => setShowForm(false)}>Cancel</button></div>
        </form>
      </section>}
      {loading ? <Loading label="Finding upcoming camps…" /> : camps.length === 0
        ? <EmptyState icon={CalendarDays} title="No upcoming camps yet" description="There are no camps scheduled right now. Check back soon or share the word with your community." />
        : <div className="camps-grid">{camps.map((camp) => {
          const registered = isRegistered(camp);
          const atCapacity = camp.attendees?.length >= camp.capacity;
          return <article className="camp-card" key={camp._id}>
            <div className="camp-card-banner"><span className="camp-calendar"><strong>{new Date(camp.startsAt).getDate()}</strong><small>{new Date(camp.startsAt).toLocaleString(undefined, { month: "short" })}</small></span><span className="camp-tag"><CalendarDays size={13} /> Blood drive</span></div>
            <div className="camp-card-content">
              <p className="eyebrow">{camp.organizer}</p><h2>{camp.title}</h2>
              <p className="camp-description">{camp.description || "Join your local community for a blood donation event. Every donor makes a difference."}</p>
              <div className="camp-info"><MapPin size={15} /><span>{camp.location}, {camp.city}{camp.state ? `, ${camp.state}` : ""}</span></div>
              <div className="camp-info"><Clock3 size={15} /><span>{formatDate(camp.startsAt)} · {new Date(camp.startsAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span></div>
              <div className="camp-info"><Users size={15} /><span>{camp.attendees?.length || 0} / {camp.capacity} registered</span></div>
              <div className="camp-card-footer">
                {registered ? <span className="registration-confirmed"><Check size={15} /> You're registered</span>
                  : <button className="button button-primary" disabled={busy === camp._id || atCapacity} onClick={() => joinCamp(camp)}>{busy === camp._id ? "Joining…" : atCapacity ? "Camp full" : "Register to attend"}</button>}
                {user.role === "admin" && <button className="small-action action-danger" title="Cancel camp" aria-label="Cancel camp" disabled={busy === camp._id} onClick={() => cancelCamp(camp)}><X size={15} /></button>}
              </div>
            </div>
          </article>;
        })}</div>}
    </>
  );
}
