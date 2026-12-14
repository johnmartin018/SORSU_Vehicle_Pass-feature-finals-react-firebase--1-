import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import type { Permit } from "../types";
import { revokePermit } from "../services/permitService";

export function PermitsPage() {
  const { profile } = useAuth();
  const [permits, setPermits] = useState<Permit[]>([]);
  const [qrImages, setQrImages] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!profile) return;
    const permitQuery = profile.role === "applicant" ? query(collection(db, "permits"), where("ownerId", "==", profile.uid)) : collection(db, "permits");
    return onSnapshot(permitQuery, async (snap) => {
      const records = snap.docs.map((d) => d.data() as Permit);
      setPermits(records);
      const images: Record<string, string> = {};
      await Promise.all(records.map(async (permit) => {
        if (permit.permitStatus === "Active") images[permit.permitId] = await QRCode.toDataURL(permit.qrToken, { width: 300, margin: 2 });
      }));
      setQrImages(images);
    }, (error) => setMessage(error.code === "permission-denied"
      ? "Database access is blocked. Firebase rules must be published."
      : "Unable to load permit records."));
  }, [profile]);

  const revoke = async (permit: Permit) => {
    if (!profile) return;
    try {
      if (profile.role !== "admin") throw new Error("Only administrators can revoke permits.");
      const reason = window.prompt("Revocation reason") || "Permit revoked";
      await revokePermit(permit.permitId, profile.uid, reason);
      setMessage("Permit revoked successfully.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to revoke permit.");
    }
  };

  const download = (permit: Permit) => {
    const link = document.createElement("a");
    link.href = qrImages[permit.permitId];
    link.download = `${permit.permitId}.png`;
    link.click();
  };

  return (
    <>
      <div className="heading"><div><h2>Vehicle permits</h2><p>Approved permits and QR codes.</p></div></div>
      {message && <div className="auth-error" style={{ marginBottom: 12 }}>{message}</div>}
      {permits.length === 0 ? <div className="empty-state">No permits issued.</div> : <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))" }}>
        {permits.map((permit) => <section className="card" key={permit.permitId}>
          <div className="card-head"><h3>{permit.permitId}</h3><span className="badge">{permit.permitStatus}</span></div>
          <p><strong>{permit.ownerName}</strong><br />{permit.plateNumber}</p>
          {permit.permitStatus === "Active" && qrImages[permit.permitId] ? <img className="qr-image" src={qrImages[permit.permitId]} alt={`QR permit ${permit.permitId}`} /> : <div className="empty-state">QR unavailable</div>}
          <p className="subtle">Expires: {permit.expirationDate}</p>
          <div className="btn-row">
            {permit.permitStatus === "Active" && <><button className="btn secondary small" onClick={() => download(permit)}>Download QR</button><button className="btn quiet small" onClick={() => window.print()}>Print</button></>}
            {profile?.role === "admin" && permit.permitStatus === "Active" && <button className="btn danger small" onClick={() => revoke(permit)}>Revoke</button>}
          </div>
        </section>)}
      </div>}
    </>
  );
}
