import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, Droplet, Heart, HeartHandshake, MapPin, Sparkles, Users } from "lucide-react";
import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import { EmptyState, ErrorMessage, Loading } from "../components/Feedback";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";
import { formatDate, greeting } from "../utils/format";

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = user.role === "admin"
      ? api.get("/admin/stats").then(({ data: result }) => ({
          stats: result.stats,
          requests: result.recentRequests,
          camps: [],
        }))
      : Promise.all([
          api.get("/donors?limit=1"),
          api.get("/requests?limit=4"),
          api.get("/donations"),
          api.get("/camps"),
        ]).then(([donors, requests, donations, camps]) => ({
          stats: {
            donors: donors.data.total,
            activeRequests: requests.data.total,
            completedDonations: donations.data.donations.filter((item) => item.status === "completed").length,
            upcomingCamps: camps.data.camps.length,
          },
          requests: requests.data.requests.slice(0, 4),
          camps: camps.data.camps.slice(0, 3),
        }));
    load.then((result) => { if (active) setData(result); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); });
    return () => { active = false; };
  }, [user.role]);

  const firstName = user.name?.split(" ")[0] || "there";

  return (
    <>
      <PageHeader eyebrow="YOUR COMMUNITY, AT A GLANCE" title={`${greeting()}, ${firstName}.`} description="Here’s what’s happening in your LifeLink community today." />
      <ErrorMessage>{error}</ErrorMessage>
      {!data ? <Loading label="Loading your community…" /> : (
        <>
          <section className="welcome-banner">
            <div className="welcome-copy">
              <span className="welcome-kicker"><Sparkles size={14} /> YOUR NEXT GOOD THING STARTS HERE</span>
              <h2>One donation can save<br className="desktop-break" /> up to three lives.</h2>
              <p>Someone nearby may need your help. See where you can make a difference.</p>
              <Link to="/requests" className="button button-light">Explore blood requests <ArrowRight size={16} /></Link>
            </div>
            <div className="welcome-art" aria-hidden="true"><div className="art-ring ring-one" /><div className="art-ring ring-two" /><span><Heart size={55} fill="currentColor" /></span><i className="art-spark spark-a">✦</i><i className="art-spark spark-b">✦</i></div>
          </section>
          <section className="stat-grid">
            <StatCard icon={Users} label="Available donors" value={data.stats.donors ?? 0} note="Ready to help" tone="rose" />
            <StatCard icon={HeartHandshake} label="Open requests" value={data.stats.activeRequests ?? 0} note="Needs near you" tone="amber" />
            <StatCard icon={Droplet} label="Donations completed" value={data.stats.completedDonations ?? 0} note="Community impact" tone="green" />
            <StatCard icon={CalendarDays} label="Upcoming camps" value={data.stats.upcomingCamps ?? 0} note="Join an event" tone="blue" />
          </section>
          <div className="dashboard-columns">
            <section className="panel">
              <div className="panel-heading"><div><span className="eyebrow">NEEDS YOUR ATTENTION</span><h2>Recent blood requests</h2></div><Link to="/requests" className="text-link">View all <ArrowRight size={15} /></Link></div>
              {data.requests?.length ? <div className="request-list compact-list">
                {data.requests.slice(0, 4).map((request) => <div className="request-row" key={request._id}>
                  <div className="blood-mark">{request.bloodGroup}</div><div className="request-row-main"><strong>{request.patientName}</strong><span><MapPin size={13} /> {request.hospital}, {request.city}</span></div>
                  <div className="request-row-side"><span className={`status-pill status-${request.urgency}`}>{request.urgency}</span><small>By {formatDate(request.neededBy, { month: "short", day: "numeric" })}</small></div>
                </div>)}
              </div> : <EmptyState icon={HeartHandshake} title="No open requests" description="There are no blood requests to show right now." />}
            </section>
            <section className="panel camp-panel">
              <div className="panel-heading"><div><span className="eyebrow">SHOW UP FOR YOUR COMMUNITY</span><h2>Upcoming camps</h2></div><Link to="/camps" className="text-link">Explore <ArrowRight size={15} /></Link></div>
              {data.camps?.length ? <div className="camp-mini-list">
                {data.camps.map((camp) => <div className="camp-mini" key={camp._id}><span className="camp-date"><strong>{new Date(camp.startsAt).getDate()}</strong><small>{new Date(camp.startsAt).toLocaleString(undefined, { month: "short" })}</small></span><span className="camp-mini-copy"><strong>{camp.title}</strong><small><MapPin size={12} /> {camp.city} · {camp.location}</small></span></div>)}
              </div> : <EmptyState icon={CalendarDays} title="No upcoming camps" description="Check back soon for local events." />}
              <Link to="/camps" className="camp-discover"><span><CalendarDays size={16} /></span>Find a camp near you<ArrowRight size={15} /></Link>
            </section>
          </div>
          <section className="encouragement"><span className="encouragement-icon"><Heart size={17} fill="currentColor" /></span><span><strong>It starts with showing up.</strong><small>Update your profile so the right people can find you when it matters.</small></span><Link to="/profile" className="text-link">Update profile <ArrowRight size={14} /></Link></section>
        </>
      )}
    </>
  );
}
