import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import type { AccessLog } from "../types";

export function AccessLogsPage() {
  const { profile } = useAuth();
  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!profile) return;
    const logQuery = profile.role === "applicant" ? query(collection(db, "access_logs"), where("ownerId", "==", profile.uid)) : collection(db, "access_logs");
    return onSnapshot(
      logQuery,
      (snap) => setLogs(snap.docs.map((d) => d.data() as AccessLog)),
      (error) => setMessage(error.code === "permission-denied"
        ? "Database access is blocked. Firebase rules must be published."
        : "Unable to load access history."),
    );
  }, [profile]);

  return (
    <>
      <div className="heading"><div><h2>{profile?.role === "applicant" ? "My access history" : "Vehicle access logs"}</h2><p>Complete campus entry and exit history.</p></div></div>
      {message && <div className="auth-error" style={{ marginBottom: 12 }}>{message}</div>}
      <section className="card">
        {logs.length === 0 ? <div className="empty-state">No access transactions recorded.</div> : <div className="table-wrap"><table className="table"><thead><tr><th>Time</th><th>Plate</th><th>Owner</th><th>Permit</th><th>Transaction</th><th>Security ID</th></tr></thead><tbody>{[...logs].sort((a, b) => (b.timestamp?.seconds ?? 0) - (a.timestamp?.seconds ?? 0)).map((log) => <tr key={log.logId}><td>{log.timestamp?.toDate().toLocaleString() ?? "—"}</td><td>{log.plateNumber}</td><td>{log.ownerName}</td><td>{log.permitId}</td><td>{log.transactionType}</td><td>{log.securityPersonnelId}</td></tr>)}</tbody></table></div>}
      </section>
    </>
  );
}
