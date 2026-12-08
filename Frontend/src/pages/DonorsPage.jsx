import { useEffect, useState } from "react";
import { Droplet, MapPin, Phone, Search, Users } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { EmptyState, ErrorMessage, Loading } from "../components/Feedback";
import api, { getErrorMessage } from "../services/api";
import { formatDate, initials } from "../utils/format";

const groups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function DonorsPage() {
  const [filters, setFilters] = useState({ city: "", bloodGroup: "" });
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api.get("/donors", { params: { ...filters, limit: 50 } })
      .then(({ data }) => { if (active) { setDonors(data.donors); setTotal(data.total); } })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters]);

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <>
      <PageHeader eyebrow="PEOPLE HELPING PEOPLE" title="Find a blood donor" description="Search available donors in your community. Reach out when someone needs a helping hand." />
      <section className="filter-bar">
        <label className="search-field"><Search size={17} /><input value={filters.city} onChange={(e) => updateFilter("city", e.target.value)} placeholder="Search by city" aria-label="Search donors by city" /></label>
        <label className="select-field"><Droplet size={16} /><select value={filters.bloodGroup} onChange={(e) => updateFilter("bloodGroup", e.target.value)} aria-label="Filter by blood group"><option value="">All blood groups</option>{groups.map((group) => <option key={group}>{group}</option>)}</select></label>
        <span className="filter-result"><strong>{total}</strong> available {total === 1 ? "donor" : "donors"}</span>
      </section>
      <ErrorMessage>{error}</ErrorMessage>
      {loading ? <Loading label="Finding available donors…" /> : donors.length === 0
        ? <EmptyState icon={Users} title="No donors found" description="Try a different city or blood group, or check back later." />
        : <div className="donor-grid">{donors.map((donor) => <article className="donor-card" key={donor._id}>
            <div className="donor-card-top"><span className="donor-avatar">{initials(donor.name)}</span><span className="blood-badge">{donor.bloodGroup || "—"}</span></div>
            <h3>{donor.name}</h3><p className="donor-location"><MapPin size={14} />{donor.city || "Location not shared"}{donor.state ? `, ${donor.state}` : ""}</p>
            <div className="donor-meta"><span><Droplet size={14} /> Ready to donate</span><small>Last donation: {formatDate(donor.lastDonationDate, { month: "short", year: "numeric" })}</small></div>
            {donor.phone ? <a className="button button-outline button-wide contact-button" href={`tel:${donor.phone}`}><Phone size={15} /> Contact donor</a> : <span className="contact-unavailable">Phone number not shared</span>}
          </article>)}</div>}
    </>
  );
}
