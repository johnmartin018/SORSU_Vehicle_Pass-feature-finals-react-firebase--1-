import { useEffect, useRef, useState, type FormEvent } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { useAuth } from "../context/AuthContext";
import type { Permit } from "../types";
import { findPermitByQrToken, validatePermitStatus } from "../services/permitService";
import { recordEntry, recordExit } from "../services/accessLogService";

type Verification = { label: string; valid: boolean; permit?: Permit };

export function ScannerPage() {
  const { profile } = useAuth();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [externalCode, setExternalCode] = useState("");
  const [verification, setVerification] = useState<Verification | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => () => { if (scannerRef.current?.isScanning) void scannerRef.current.stop(); }, []);

  const verify = async (token: string) => {
    setMessage("");
    setVerification(null);
    try {
      const permit = await findPermitByQrToken(token.trim());
      if (!permit) {
        setVerification({ label: "NOT FOUND / INVALID QR CODE", valid: false });
        return;
      }
      const result = validatePermitStatus(permit);
      setVerification({ label: result, valid: result === "VALID PERMIT", permit });
    } catch (error) {
      setVerification({ label: "INVALID QR CODE", valid: false });
      setMessage(error instanceof Error ? error.message : "Unable to verify QR token.");
    }
  };

  const externalSubmit = (event: FormEvent) => {
    event.preventDefault();
    void verify(externalCode);
    setExternalCode("");
  };

  const startCamera = async () => {
    if (!scannerRef.current) scannerRef.current = new Html5Qrcode("qr-reader");
    await scannerRef.current.start({ facingMode: "environment" }, { fps: 10, qrbox: 250 }, (decodedText) => {
      void verify(decodedText);
      if (scannerRef.current?.isScanning) void scannerRef.current.stop();
      setCameraActive(false);
    }, () => undefined);
    setCameraActive(true);
  };

  const recordTransaction = async (type: "ENTRY" | "EXIT") => {
    if (!verification?.valid || !verification.permit || !profile) return;
    const permit = verification.permit;
    try {
      if (profile.role !== "security" && profile.role !== "admin") throw new Error("Only security personnel or administrators can record access.");
      if (type === "ENTRY") await recordEntry(permit, profile.uid);
      else await recordExit(permit, profile.uid);
      setMessage(`${type} recorded successfully.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to record transaction.");
    }
  };

  return (
    <>
      <div className="heading"><div><h2>QR permit scanner</h2><p>Camera or external scanner verification.</p></div></div>
      <section className="card">
        <div className="scanner-frame"><div id="qr-reader"></div></div>
        <div className="btn-row" style={{ justifyContent: "center", marginTop: 12 }}>
          <button className="btn primary" onClick={startCamera} disabled={cameraActive}>Activate camera</button>
        </div>
      </section>
      <section className="card" style={{ marginTop: 16 }}>
        <form onSubmit={externalSubmit} className="form-grid">
          <div className="field" style={{ gridColumn: "1/-1" }}><label>External scanner / verification token</label><input value={externalCode} onChange={(e) => setExternalCode(e.target.value)} placeholder="Scan or type QR token" autoFocus /></div>
        </form>
      </section>
      {verification && <section className={`notice verification-result ${verification.valid ? "valid" : "invalid"}`}>
        <h3>{verification.label}</h3>
        {verification.permit && <div className="details-grid">
          <div><small>Permit</small><strong>{verification.permit.permitId}</strong></div>
          <div><small>Owner</small><strong>{verification.permit.ownerName}</strong></div>
          <div><small>Plate number</small><strong>{verification.permit.plateNumber}</strong></div>
          <div><small>Expires</small><strong>{verification.permit.expirationDate}</strong></div>
        </div>}
        {verification.valid && <div className="btn-row" style={{ marginTop: 14 }}>
          <button className="btn primary" onClick={() => recordTransaction("ENTRY")}>Record ENTRY</button>
          <button className="btn secondary" onClick={() => recordTransaction("EXIT")}>Record EXIT</button>
        </div>}
      </section>}
      {message && <div className="notice verification-result">{message}</div>}
    </>
  );
}
