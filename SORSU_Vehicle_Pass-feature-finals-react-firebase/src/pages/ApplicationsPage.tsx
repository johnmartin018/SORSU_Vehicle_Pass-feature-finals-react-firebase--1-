import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import type { Application } from "../types";
import { approveApplication, rejectApplication } from "../services/applicationService";

export function ApplicationsPage() {
  const { profile } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!profile) return;
    const applicationQuery = profile.role === "applicant" ? query(collection(db, "applications"), where("applicantId", "==", profile.uid)) : collection(db, "applications");
    return onSnapshot(
      applicationQuery,
      (snap) => setApplications(snap.docs.map((d) => d.data() as Application)),
      (error) => setMessage(error.code === "permission-denied"
        ? "Database access is blocked. Firebase rules must be published."
        : "Unable to load applications."),
    );
  }, [profile]);

  const updateStatus = async (application: Application, status: Application["applicationStatus"], reason = "") => {
    if (!profile) return;
    setMessage("");
    try {
      if (profile.role !== "admin") throw new Error("Only administrators can review applications.");
      if (status === "Approved") {
        await approveApplication(application, profile.uid);
        setMessage("Application approved and permit issued.");
      } else if (status === "Rejected") {
        await rejectApplication(application.applicationId, profile.uid, reason || "Application rejected");
        setMessage("Application rejected.");
      } else {
        await updateDoc(doc(db, "applications", application.applicationId), {
          applicationStatus: status,
          reviewedBy: profile.uid,
          reviewedAt: serverTimestamp(),
        });
        setMessage("Application moved to Under Review.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to update the application.");
    }
  };

  const cancel = async (application: Application) => {
    setMessage("");
    try {
      const reason = window.prompt("Cancellation reason") || "Cancelled by applicant";
      await updateDoc(doc(db, "applications", application.applicationId), { applicationStatus: "Cancelled", cancelReason: reason });
      setMessage("Application cancelled.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to cancel the application.");
    }
  };

  const filtered = applications.filter((application) => `${application.applicantName} ${application.vehiclePlate} ${application.applicationStatus}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <div className="heading"><div><h2>Permit applications</h2><p>Review and manage vehicle permit requests.</p></div></div>
      <section className="card">
        {message && <div className="auth-error" style={{ marginBottom: 12 }}>{message}</div>}
        <div className="toolbar"><input className="search" placeholder="Search applicant or plate" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        {filtered.length === 0 ? <div className="empty-state">No applications found.</div> : <div className="table-wrap"><table className="table"><thead><tr><th>Applicant</th><th>Plate</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((application) => <tr key={application.applicationId}><td>{application.applicantName}</td><td>{application.vehiclePlate}</td><td><span className={`badge ${application.applicationStatus.toLowerCase().replace(" ", "-")}`}>{application.applicationStatus}</span></td><td><div className="btn-row">
          {profile?.role === "admin" && ["Pending", "Under Review"].includes(application.applicationStatus) && <>
            <button className="btn success-btn small" onClick={() => updateStatus(application, "Approved")}>Approve</button>
            <button className="btn danger small" onClick={() => updateStatus(application, "Rejected", window.prompt("Rejection reason") || "Application rejected")}>Reject</button>
            <button className="btn secondary small" onClick={() => updateStatus(application, "Under Review")}>Review</button>
          </>}
          {profile?.role === "applicant" && application.applicationStatus === "Pending" && <button className="btn danger small" onClick={() => cancel(application)}>Cancel</button>}
        </div></td></tr>)}</tbody></table></div>}
      </section>
    </>
  );
}
