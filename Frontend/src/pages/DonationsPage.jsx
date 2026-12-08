import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Check, Droplet, MapPin, Plus, X } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { EmptyState, ErrorMessage, Loading, SuccessMessage } from "../components/Feedback";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";
import { formatDate, titleCase } from "../utils/format";

const initialForm = { donationDate: new Date().toISOString().slice(0, 10), location: "", units: 1, status: "scheduled", notes: "" };

export default function DonationsPage() {
  const { user } = useAuth();
  const [donations, setDonations] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDonations = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/donations");
      setDonations(data.donations);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDonations(); }, [loadDonations]);

  async function createDonation(event) {
    event.preventDefault();
    setBusy("create");
    setError("");
    setSuccess("");
    try {
      await api.post("/donations", { ...form, units: Number(form.units) });
      setForm(initialForm);
      setShowForm(false);
      setSuccess("Your donation has been added to your history.");
      await loadDonations();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  async function updateStatus(donation, status) {
    setBusy(donation._id);
    setError("");
    setSuccess("");
    try {
      await api.patch(`/donations/${donation._id}`, { status });
      setSuccess(status === "completed" ? "Donation completed. Thank you for giving!" : "Donation status updated.");
      await loadDonations();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <PageHeader eyebrow="YOUR IMPACT" title={user.role === "admin" ? "Donation records" : "My donations"} description="Keep track of every appointment and every life your generosity touches." action={user.role === "donor" && <button className="button button-primary" onClick={() => { setShowForm(!showForm); setError(""); }}><Plus size={17} />{showForm ? "Close form" : "Add a donation"}</button>} />
      <ErrorMessage>{error}</ErrorMessage>
      <SuccessMessage>{success}</SuccessMessage>
      {showForm && user.role === "donor" && <section className="panel form-panel">
        <div className="panel-heading"><div><span className="eyebrow">RECORD YOUR GENEROSITY</span><h2>Add donation details</h2></div><button className="icon-button" onClick={() => setShowForm(false)} aria-label="Close form"><X size={18} /></button></div>
        <form className="data-form" onSubmit={createDonation}>
          <label>Donation date<input type="date" required value={form.donationDate} onChange={(e) => setForm({ ...form, donationDate: e.target.value })} /></label>
          <label>Donation location<input required maxLength={120} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Hospital, clinic, or camp" /></label>
          <label>Units donated<input type="number" min="1" max="2" value={form.units} onChange={(e) => setForm({ ...form, units: e.target.value })} /></label>
          <label>Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="scheduled">Scheduled</option><option value="completed">Completed</option></select></label>
          <label className="form-span">Notes<textarea rows="2" maxLength={500} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional notes" /></label>
          <div className="form-span form-actions"><button className="button button-primary" type="submit" disabled={busy === "create"}>{busy === "create" ? "Saving…" : "Save donation"}</button><button type="button" className="button button-quiet" onClick={() => setShowForm(false)}>Cancel</button></div>
        </form>
      </section>}
      {loading ? <Loading label="Loading donation history…" /> : donations.length === 0
        ? <EmptyState icon={Droplet} title="Your story starts with one donation" description="Add a scheduled appointment or record a completed donation to track your impact." />
        : <div className="panel table-panel">
            <div className="table-responsive"><table><thead><tr><th>Donation</th>{user.role === "admin" && <th>Donor</th>}<th>Date</th><th>Location</th><th>Units</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>{donations.map((donation) => <tr key={donation._id}>
                <td><span className="table-icon"><Droplet size={16} /></span><strong>{donation.request?.patientName || "Community donation"}</strong></td>
                {user.role === "admin" && <td>{donation.donor?.name || "—"}</td>}
                <td>{formatDate(donation.donationDate, { month: "short", day: "numeric", year: "numeric" })}</td>
                <td><span className="table-location"><MapPin size={14} />{donation.location}</span></td>
                <td>{donation.units}</td><td><span className={`table-status status-${donation.status}`}>{titleCase(donation.status)}</span></td>
                <td>{donation.status === "scheduled" && <div className="table-actions"><button title="Mark completed" aria-label="Mark donation completed" className="small-action action-success" disabled={busy === donation._id} onClick={() => updateStatus(donation, "completed")}><Check size={15} /></button><button title="Cancel donation" aria-label="Cancel donation" className="small-action action-danger" disabled={busy === donation._id} onClick={() => updateStatus(donation, "cancelled")}><X size={15} /></button></div>}</td>
              </tr>)}</tbody>
            </table></div>
            <div className="table-footnote"><CalendarDays size={14} />{donations.length} donation {donations.length === 1 ? "record" : "records"} · Thank you for giving.</div>
          </div>}
    </>
  );
}
