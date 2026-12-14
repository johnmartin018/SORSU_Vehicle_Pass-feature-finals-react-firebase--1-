import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import type { Vehicle, Application, Permit, AccessLog } from "../types";

export function ReportsPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [permits, setPermits] = useState<Permit[]>([]);
  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  useEffect(() => {
    const load = async () => {
      const [vehicleSnap, applicationSnap, permitSnap, logSnap] = await Promise.all([
        getDocs(collection(db, "vehicles")), getDocs(collection(db, "applications")),
        getDocs(collection(db, "permits")), getDocs(collection(db, "access_logs")),
      ]);
      setVehicles(vehicleSnap.docs.map((d) => d.data() as Vehicle));
      setApplications(applicationSnap.docs.map((d) => d.data() as Application));
      setPermits(permitSnap.docs.map((d) => d.data() as Permit));
      setLogs(logSnap.docs.map((d) => d.data() as AccessLog));
    };
    void load();
  }, []);

  const filteredLogs = logs.filter((log) => {
    if (!log.timestamp || (!from && !to)) return true;
    const date = log.timestamp.toDate();
    if (from && date < new Date(`${from}T00:00:00`)) return false;
    if (to && date > new Date(`${to}T23:59:59`)) return false;
    return true;
  });

  const exportCsv = () => {
    const rows = [["Transaction ID", "Permit ID", "Plate", "Owner", "Type", "Timestamp"], ...filteredLogs.map((log) => [
      log.logId, log.permitId, log.plateNumber, log.ownerName, log.transactionType, log.timestamp?.toDate().toISOString() ?? "",
    ])];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "vehicle-access-report.csv";
    link.click();
  };

  return (
    <>
      <div className="heading"><div><h2>Reports and analytics</h2><p>Firestore-backed campus statistics.</p></div><button className="btn secondary" onClick={() => window.print()}>Print</button></div>
      <div className="grid stats">
        {[
          ["Registered vehicles", vehicles.length],
          ["Approved permits", permits.filter((permit) => permit.permitStatus === "Active").length],
          ["Pending applications", applications.filter((application) => application.applicationStatus === "Pending").length],
          ["Rejected applications", applications.filter((application) => application.applicationStatus === "Rejected").length],
          ["Revoked permits", permits.filter((permit) => permit.permitStatus === "Revoked").length],
          ["Vehicles inside", vehicles.filter((vehicle) => vehicle.insideCampus).length],
          ["Access transactions", filteredLogs.length],
        ].map(([label, value]) => <article className="stat" key={String(label)}><div className="stat-top"><span>{label}</span></div><div className="stat-value">{value}</div></article>)}
      </div>
      <section className="card">
        <div className="card-head"><h3>Access history</h3><div className="btn-row"><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /><button className="btn secondary small" onClick={exportCsv}>Export CSV</button></div></div>
        {filteredLogs.length === 0 ? <div className="empty-state">No matching access records.</div> : <div className="table-wrap"><table className="table"><thead><tr><th>Time</th><th>Plate</th><th>Owner</th><th>Permit</th><th>Type</th></tr></thead><tbody>{filteredLogs.map((log) => <tr key={log.logId}><td>{log.timestamp?.toDate().toLocaleString() ?? "—"}</td><td>{log.plateNumber}</td><td>{log.ownerName}</td><td>{log.permitId}</td><td>{log.transactionType}</td></tr>)}</tbody></table></div>}
      </section>
    </>
  );
}
