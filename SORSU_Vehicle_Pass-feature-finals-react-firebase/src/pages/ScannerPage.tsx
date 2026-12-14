import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import type { Permit, Vehicle } from "../types";
import { getPermits, validatePermitStatus } from "../services/permitService";
import { getVehicles } from "../services/vehicleService";
import { recordEntry, recordExit } from "../services/accessLogService";

type Result = { vehicle: Vehicle; permit?: Permit; status: string };
type Toast = { text: string; error: boolean };

const normalize = (plate: string) => plate.toUpperCase().replace(/[^A-Z0-9]/g, "");

export function ScannerPage() {
  const { profile } = useAuth();
  const [plate, setPlate] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const verify = async (event: FormEvent) => {
    event.preventDefault();
    const target = normalize(plate);
    setResult(null);
    setToast(null);
    setBusy(true);
    try {
      const [vehicles, permits] = await Promise.all([getVehicles(), getPermits()]);
      const matches = vehicles.filter((vehicle) => target && normalize(vehicle.plateNumber) === target);
      if (matches.length === 0) {
        setToast({ text: "Plate number not found, please try again.", error: true });
        return;
      }
      const records: Result[] = matches.flatMap((vehicle): Result[] => {
        const issued = permits.filter((permit) => permit.vehicleId === vehicle.vehicleId);
        return issued.length
          ? issued.map((permit) => ({ vehicle, permit, status: validatePermitStatus(permit) }))
          : [{ vehicle, status: "NO PERMIT ISSUED" }];
      });
      const best = records.find((r) => r.status === "VALID PERMIT") ?? records.find((r) => r.permit) ?? records[0];
      setResult(best);
      setToast({ text: `Plate number match: ${best.status}`, error: best.status !== "VALID PERMIT" });
    } catch (error) {
      setToast({ text: error instanceof Error ? error.message : "Unable to verify the plate number.", error: true });
    } finally {
      setBusy(false);
    }
  };

  const record = async (type: "ENTRY" | "EXIT") => {
    if (!result?.permit || !profile) return;
    try {
      if (type === "ENTRY") await recordEntry(result.permit, profile.uid);
      else await recordExit(result.permit, profile.uid);
      setResult({ ...result, vehicle: { ...result.vehicle, insideCampus: type === "ENTRY" } });
      setToast({ text: `${type} recorded successfully.`, error: false });
    } catch (error) {
      setToast({ text: error instanceof Error ? error.message : "Unable to record transaction.", error: true });
    }
  };

  const valid = result?.status === "VALID PERMIT";

  return (
    <>
      <div className="heading"><div><h2>Plate number verification</h2><p>Check a vehicle's permit at the gate.</p></div></div>
      <section className="card">
        <form onSubmit={verify} className="form-grid">
          <div className="field" style={{ gridColumn: "1/-1" }}><label>Plate number</label><input value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="e.g. ABC 1234" required autoFocus /></div>
          <div className="form-actions" style={{ gridColumn: "1/-1" }}><button className="btn primary" disabled={busy}>{busy ? "Verifying..." : "Verify plate"}</button></div>
        </form>
      </section>
      {result && <section className={`notice verification-result ${valid ? "valid" : "invalid"}`}>
        <h3>{result.status}</h3>
        <div className="details-grid">
          <div><small>Plate number</small><strong>{result.vehicle.plateNumber}</strong></div>
          <div><small>Owner</small><strong>{result.vehicle.ownerName}</strong></div>
          <div><small>Vehicle</small><strong>{result.vehicle.brand} {result.vehicle.model} ({result.vehicle.color})</strong></div>
          <div><small>Campus</small><strong>{result.vehicle.insideCampus ? "Inside" : "Outside"}</strong></div>
          {result.permit && <>
            <div><small>Permit</small><strong>{result.permit.permitId}</strong></div>
            <div><small>Expires</small><strong>{result.permit.expirationDate}</strong></div>
          </>}
        </div>
        {valid && <div className="btn-row" style={{ marginTop: 14 }}>
          <button className="btn primary" onClick={() => record("ENTRY")}>Record ENTRY</button>
          <button className="btn secondary" onClick={() => record("EXIT")}>Record EXIT</button>
        </div>}
      </section>}
      {toast && <div className={`toast show ${toast.error ? "error" : ""}`} role="status">{toast.text}</div>}
    </>
  );
}