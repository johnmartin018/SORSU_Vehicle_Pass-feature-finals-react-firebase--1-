import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import type { Vehicle, Application, Permit, AccessLog } from "../types";

export function DashboardPage() {
  const { profile } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [permits, setPermits] = useState<Permit[]>([]);
  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [databaseError, setDatabaseError] = useState("");

  const handleSnapshotError = (error: { code?: string }) => {
    setDatabaseError(error.code === "permission-denied"
      ? "Database access is blocked. Firebase rules must be published before dashboard data can load."
      : "Unable to load dashboard records.");
  };

  useEffect(() => {
    if (!profile) return;
    const vehicleQuery = profile.role === "applicant" ? query(collection(db, "vehicles"), where("ownerId", "==", profile.uid)) : collection(db, "vehicles");
    const applicationQuery = profile.role === "applicant" ? query(collection(db, "applications"), where("applicantId", "==", profile.uid)) : collection(db, "applications");
    const permitQuery = profile.role === "applicant" ? query(collection(db, "permits"), where("ownerId", "==", profile.uid)) : collection(db, "permits");
    const logQuery = profile.role === "applicant"
      ? query(collection(db, "access_logs"), where("ownerId", "==", profile.uid))
      : collection(db, "access_logs");
    const unsubs = [
      onSnapshot(vehicleQuery, (snap) => setVehicles(snap.docs.map((d) => d.data() as Vehicle)), handleSnapshotError),
      onSnapshot(applicationQuery, (snap) => setApplications(snap.docs.map((d) => d.data() as Application)), handleSnapshotError),
      onSnapshot(permitQuery, (snap) => setPermits(snap.docs.map((d) => d.data() as Permit)), handleSnapshotError),
      onSnapshot(logQuery, (snap) => setLogs(snap.docs.map((d) => d.data() as AccessLog)), handleSnapshotError),
    ];
    return () => unsubs.forEach((unsubscribe) => unsubscribe());
  }, [profile]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayEntries = logs.filter((log) => log.timestamp?.toDate() && log.timestamp.toDate() >= today && log.transactionType === "ENTRY").length;
  const todayExits = logs.filter((log) => log.timestamp?.toDate() && log.timestamp.toDate() >= today && log.transactionType === "EXIT").length;
  const inside = vehicles.filter((vehicle) => vehicle.insideCampus).length;
  const pending = applications.filter((application) => application.applicationStatus === "Pending" || application.applicationStatus === "Under Review").length;
  const rejected = applications.filter((application) => application.applicationStatus === "Rejected").length;
  const approved = permits.filter((permit) => permit.permitStatus === "Active").length;

  return (
    <>
      <div className="heading"><div><h2>Welcome, {profile?.fullName}</h2><p>{profile?.role === "admin" ? "Campus permit administration" : profile?.role === "security" ? "Gate operations and access verification" : "Your vehicles and permit status"}</p></div></div>
      {databaseError && <div className="auth-error" style={{ marginBottom: 12 }}>{databaseError}</div>}
      <div className="grid stats">
        {[
          ["Registered vehicles", vehicles.length],
          ["Approved permits", approved],
          ["Pending applications", pending],
          ["Rejected applications", rejected],
          ["Vehicles inside", inside],
          ["Today's entries", todayEntries],
          ["Today's exits", todayExits],
        ].map(([label, value]) => <article className="stat" key={String(label)}><div className="stat-top"><span>{label}</span></div><div className="stat-value">{value}</div></article>)}
      </div>
      <section className="card"><div className="card-head"><h3>Recent access activity</h3></div>
        {logs.length === 0 ? <div className="empty-state">No access activity recorded yet.</div> :
          <div className="activity">{[...logs].sort((a, b) => (b.timestamp?.seconds ?? 0) - (a.timestamp?.seconds ?? 0)).slice(0, 8).map((log) => (
            <div className="activity-row" key={log.logId}><span className="dot"></span><div><strong>{log.transactionType} - {log.plateNumber}</strong><small>{log.ownerName}</small></div></div>
          ))}</div>}
      </section>
    </>
  );
}
