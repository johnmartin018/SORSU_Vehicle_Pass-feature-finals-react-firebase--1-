import { useEffect, useState, type FormEvent } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../firebase";
import { useAuth } from "../context/AuthContext";
import type { Vehicle } from "../types";
import { deletePendingVehicle, registerVehicleWithApplication } from "../services/vehicleService";

export function VehiclesPage() {
  const { profile } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [plateNumber, setPlateNumber] = useState("");
  const [vehicleType, setVehicleType] = useState("Car");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [color, setColor] = useState("");
  const [document, setDocument] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!profile) return;
    const vehicleQuery = profile.role === "applicant" ? query(collection(db, "vehicles"), where("ownerId", "==", profile.uid)) : collection(db, "vehicles");
    return onSnapshot(
      vehicleQuery,
      (snap) => setVehicles(snap.docs.map((d) => d.data() as Vehicle)),
      (error) => setMessage(error.code === "permission-denied"
        ? "Database access is blocked. Firebase rules must be published before vehicle data can load."
        : "Unable to load vehicle records."),
    );
  }, [profile]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!profile) return;
    setMessage("");
    setIsSubmitting(true);
    try {
      const normalizedPlate = plateNumber.trim().toUpperCase();
      let documentUrls: string[] = [];
      if (document) {
        const fileRef = ref(storage, `vehicle-documents/${profile.uid}/${Date.now()}-${document.name}`);
        await uploadBytes(fileRef, document);
        documentUrls = [await getDownloadURL(fileRef)];
      }
      await registerVehicleWithApplication({
        ownerId: profile.uid,
        ownerName: profile.fullName,
        plateNumber: normalizedPlate,
        vehicleType,
        brand,
        model,
        color,
        documentUrls,
      });
      setPlateNumber("");
      setBrand("");
      setModel("");
      setColor("");
      setDocument(null);
      setShowForm(false);
      setMessage("Vehicle and application submitted successfully.");
    } catch (error) {
      const firebaseError = error as { code?: string; message?: string };
      if (firebaseError.code === "permission-denied") {
        setMessage("Submission blocked by Firestore permissions. Check the active rules for vehicles and applications.");
      } else if (firebaseError.code === "storage/unauthorized") {
        setMessage("Submission blocked: Firebase Storage is not enabled or document access is denied.");
      } else {
        setMessage(error instanceof Error ? error.message : "Unable to submit the vehicle application.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const remove = async (vehicle: Vehicle) => {
    if (!profile || !window.confirm(`Delete ${vehicle.plateNumber} and its application?`)) return;
    setMessage("");
    try {
      await deletePendingVehicle(vehicle.vehicleId, profile.uid);
      setMessage("Vehicle and application deleted.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to delete the vehicle.");
    }
  };

  return (
    <>
      <div className="heading"><div><h2>Vehicle registration</h2><p>Register and maintain vehicle records.</p></div>{profile?.role === "applicant" && <button className="btn primary" onClick={() => setShowForm((value) => !value)}>Register vehicle</button>}</div>
      {message && <div className="auth-error" style={{ marginBottom: 12 }}>{message}</div>}
      {showForm && <section className="card"><form onSubmit={submit} className="form-grid">
        <div className="field"><label>Plate number *</label><input value={plateNumber} onChange={(e) => setPlateNumber(e.target.value)} required /></div>
        <div className="field"><label>Vehicle type *</label><select value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}><option>Car</option><option>Motorcycle</option><option>Van</option><option>Truck</option></select></div>
        <div className="field"><label>Brand *</label><input value={brand} onChange={(e) => setBrand(e.target.value)} required /></div>
        <div className="field"><label>Model *</label><input value={model} onChange={(e) => setModel(e.target.value)} required /></div>
        <div className="field"><label>Color *</label><input value={color} onChange={(e) => setColor(e.target.value)} required /></div>
        <div className="field"><label>OR/CR or document</label><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setDocument(e.target.files?.[0] ?? null)} /></div>
        <div className="form-actions" style={{ gridColumn: "1/-1" }}><button type="button" className="btn quiet" onClick={() => setShowForm(false)} disabled={isSubmitting}>Cancel</button><button className="btn primary" disabled={isSubmitting}>{isSubmitting ? "Submitting..." : "Submit application"}</button></div>
      </form></section>}
      <section className="card" style={{ marginTop: showForm ? 16 : 0 }}>
        {vehicles.length === 0 ? <div className="empty-state">No registered vehicles.</div> : <div className="table-wrap"><table className="table"><thead><tr><th>Plate</th><th>Owner</th><th>Vehicle</th><th>Color</th><th>Status</th><th>Campus</th>{profile?.role === "applicant" && <th>Actions</th>}</tr></thead><tbody>{vehicles.map((vehicle) => <tr key={vehicle.vehicleId || vehicle.plateNumber}><td>{vehicle.plateNumber}</td><td>{vehicle.ownerName}</td><td>{vehicle.brand} {vehicle.model}</td><td>{vehicle.color}</td><td>{vehicle.status}</td><td>{vehicle.insideCampus ? "Inside" : "Outside"}</td>{profile?.role === "applicant" && <td>{vehicle.status === "Pending" && <button className="btn danger small" onClick={() => remove(vehicle)}>Delete</button>}</td>}</tr>)}</tbody></table></div>}
      </section>
    </>
  );
}