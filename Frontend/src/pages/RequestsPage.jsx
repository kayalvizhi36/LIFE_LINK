import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CalendarDays, Check, Clock3, Droplet, HeartHandshake, MapPin, Plus, X } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { EmptyState, ErrorMessage, Loading, SuccessMessage } from "../components/Feedback";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";
import { formatDate, titleCase } from "../utils/format";

const initialForm = {
  patientName: "", bloodGroup: "", units: 1, hospital: "", city: "", state: "",
  urgency: "normal", neededBy: "", notes: "", isEmergency: false, contactNumber: "", emergencyDescription: "",
};
const groups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function RequestsPage() {
  const { user, socket } = useAuth();
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/requests");
      setRequests(data.requests);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
    if (!socket) return undefined;
    const refreshRequests = () => loadRequests();
    socket.on("newEmergencyRequest", refreshRequests);
    socket.on("emergencyRequestUpdated", refreshRequests);
    return () => {
      socket.off("newEmergencyRequest", refreshRequests);
      socket.off("emergencyRequestUpdated", refreshRequests);
    };
  }, [loadRequests, socket]);

  async function createRequest(event) {
    event.preventDefault();
    setBusy("create");
    setError("");
    setSuccess("");
    try {
      await api.post("/requests", { ...form, units: Number(form.units) });
      setForm(initialForm);
      setShowForm(false);
      setSuccess(form.isEmergency
        ? "Your emergency request is live. Eligible opted-in donors have been notified."
        : "Your request is live. Nearby matching donors have been notified.");
      await loadRequests();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  async function respond(id) {
    setBusy(id);
    setError("");
    setSuccess("");
    try {
      const request = requests.find((item) => item._id === id);
      if (request?.isEmergency) {
        if (!socket?.connected) throw new Error("Real-time connection is unavailable. Reconnect and try again.");
        const result = await new Promise((resolve, reject) => {
          socket.emit("requestAccepted", { requestId: id }, (response) => {
            if (response?.ok) resolve(response);
            else reject(new Error(response?.message || "Could not accept this emergency request."));
          });
        });
        setSuccess(`You accepted the request. ${result.acceptedDonors} of ${result.units} donor places filled.`);
      } else {
        const { data } = await api.post(`/requests/${id}/respond`);
        setSuccess(data.message);
      }
      await loadRequests();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  async function closeRequest(id, status = "cancelled") {
    setBusy(id);
    setError("");
    try {
      await api.patch(`/requests/${id}/close`, { status });
      setSuccess(status === "fulfilled" ? "The request has been marked as fulfilled." : "Your request has been closed.");
      await loadRequests();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  const isOwner = (request) => request.requester?._id === user.id || request.requester?._id === user._id;

  return (
    <>
      <PageHeader eyebrow="COMMUNITY NEEDS" title="Blood requests" description="Find requests nearby or post a request for someone who needs support." action={<button className="button button-primary" onClick={() => { setShowForm(!showForm); setError(""); setSuccess(""); }}><Plus size={17} />{showForm ? "Close form" : "Create request"}</button>} />
      <ErrorMessage>{error}</ErrorMessage>
      <SuccessMessage>{success}</SuccessMessage>
      {showForm && <section className="panel form-panel">
        <div className="panel-heading"><div><span className="eyebrow">REQUEST HELP</span><h2>Share the details</h2></div><button className="icon-button" onClick={() => setShowForm(false)} aria-label="Close form"><X size={18} /></button></div>
        <form className="data-form" onSubmit={createRequest}>
          <label>Patient name<input required maxLength={100} value={form.patientName} onChange={(e) => setForm({ ...form, patientName: e.target.value })} placeholder="Name of the person receiving care" /></label>
          <label>Blood group<select required value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}><option value="">Select group</option>{groups.map((group) => <option key={group}>{group}</option>)}</select></label>
          <label>Units needed<input type="number" min="1" max="20" required value={form.units} onChange={(e) => setForm({ ...form, units: e.target.value })} /></label>
          <label>Urgency<select value={form.urgency} onChange={(e) => setForm({ ...form, urgency: e.target.value })}><option value="normal">Normal</option><option value="high">High</option><option value="critical">Critical</option></select></label>
          <label>Hospital / clinic<input required maxLength={120} value={form.hospital} onChange={(e) => setForm({ ...form, hospital: e.target.value })} placeholder="Where the donation is needed" /></label>
          <label>City<input required maxLength={80} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" /></label>
          <label>State<input maxLength={80} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="State (optional)" /></label>
          <label>Needed by<input type="date" min={new Date().toISOString().slice(0, 10)} required value={form.neededBy} onChange={(e) => setForm({ ...form, neededBy: e.target.value })} /></label>
          {user.role === "recipient" && <label className="form-span emergency-toggle"><input type="checkbox" checked={form.isEmergency} onChange={(e) => setForm({ ...form, isEmergency: e.target.checked })} /><span><strong>Emergency request</strong><small>Instantly alert opted-in, available donors with the matching blood group.</small></span></label>}
          {form.isEmergency && <>
            <label>Contact number<input type="tel" required maxLength={24} value={form.contactNumber} onChange={(e) => setForm({ ...form, contactNumber: e.target.value })} placeholder="Number donors can call" /></label>
            <label className="form-span">Emergency description<textarea rows="3" required maxLength={1000} value={form.emergencyDescription} onChange={(e) => setForm({ ...form, emergencyDescription: e.target.value })} placeholder="Briefly explain the urgent need" /></label>
          </>}
          {!form.isEmergency && <label className="form-span">Additional details<textarea rows="3" maxLength={1000} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Anything donors should know (optional)" /></label>}
          <div className="form-span form-actions"><button className="button button-primary" type="submit" disabled={busy === "create"}>{busy === "create" ? "Publishing…" : "Publish request"}</button><button type="button" className="button button-quiet" onClick={() => setShowForm(false)}>Cancel</button></div>
        </form>
      </section>}
      {loading ? <Loading label="Loading blood requests…" /> : requests.length === 0
        ? <EmptyState icon={HeartHandshake} title="No open requests right now" description="When a neighbor needs blood, their request will appear here. You can also create a request." />
        : <div className="requests-grid">{requests.map((request) => <article className={`request-card urgency-${request.urgency}`} key={request._id}>
            <div className="request-card-top"><span className="blood-mark blood-mark-large">{request.bloodGroup}</span><span className={`status-pill status-${request.urgency}`}><i />{titleCase(request.urgency)} priority</span></div>
            <h3>{request.patientName}</h3>
            <div className="request-detail"><MapPin size={15} /><span>{request.hospital}, {request.city}{request.state ? `, ${request.state}` : ""}</span></div>
            <div className="request-detail"><Droplet size={15} /><span>{request.units} {request.units === 1 ? "unit" : "units"} of {request.bloodGroup} blood</span></div>
            <div className="request-detail"><CalendarDays size={15} /><span>Needed by {formatDate(request.neededBy)}</span></div>
            {request.isEmergency && <span className="emergency-request-label"><AlertCircle size={13} /> Emergency request</span>}
            {(request.isEmergency ? request.emergencyDescription : request.notes) && <p className="request-notes">{request.isEmergency ? request.emergencyDescription : request.notes}</p>}
            {request.isEmergency && <div className="request-detail"><span>Contact: {request.contactNumber}</span></div>}
            <div className="request-card-footer"><span className={`request-state state-${request.status}`}><i />{titleCase(request.status)}</span><span className="donor-responses"><HeartHandshake size={14} />{request.acceptedDonorCount ?? request.matchedDonors?.length ?? 0} responded</span></div>
            <div className="request-card-actions">
              {user.role === "donor" && !isOwner(request)
                && (!request.isEmergency || (
                  user.bloodGroup === request.bloodGroup
                  && user.availableToDonate
                  && user.emergencyNotificationsEnabled
                ))
                && request.status !== "cancelled" && request.status !== "fulfilled"
                && (!request.isEmergency || (!request.acceptedByCurrentDonor && !request.rejectedByCurrentDonor && (request.acceptedDonorCount || 0) < request.units))
                && (
                <button className="button button-primary button-wide" onClick={() => respond(request._id)} disabled={busy === request._id}>{busy === request._id ? "Sending…" : <><HeartHandshake size={15} /> I can help</>}</button>
              )}
              {isOwner(request) && !["cancelled", "fulfilled"].includes(request.status) && (
                <button className="button button-outline button-wide" onClick={() => closeRequest(request._id)} disabled={busy === request._id}>{busy === request._id ? "Closing…" : <><X size={15} /> Close request</>}</button>
              )}
              {user.role === "admin" && !["cancelled", "fulfilled"].includes(request.status) && (
                <button className="button button-outline button-wide" onClick={() => closeRequest(request._id, "fulfilled")} disabled={busy === request._id}>{busy === request._id ? "Updating…" : <><Check size={15} /> Mark fulfilled</>}</button>
              )}
              {request.status === "fulfilled" && <span className="fulfilled-note"><Check size={15} /> Request fulfilled</span>}
            </div>
          </article>)}</div>}
      {!loading && requests.length > 0 && <p className="list-footnote"><Clock3 size={14} /> Requests are shown in order of urgency and date needed.</p>}
    </>
  );
}
