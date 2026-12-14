import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from "firebase/firestore";
import { db } from "../firebase";
import type { Vehicle } from "../types";

export interface VehicleRegistration {
  ownerId: string;
  ownerName: string;
  plateNumber: string;
  vehicleType: string;
  brand: string;
  model: string;
  color: string;
  imageUrl?: string;
  documentUrls?: string[];
}

export async function registerVehicle(input: VehicleRegistration): Promise<string> {
  const plateNumber = input.plateNumber.trim().toUpperCase();
  const duplicate = await getDocs(query(
    collection(db, "vehicles"),
    where("ownerId", "==", input.ownerId),
    where("plateNumber", "==", plateNumber),
  ));
  if (!duplicate.empty) throw new Error("A vehicle with this plate number is already registered.");

  const ref = doc(collection(db, "vehicles"));
  await setDoc(ref, {
    vehicleId: ref.id,
    ...input,
    plateNumber,
    status: "Pending",
    insideCampus: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function registerVehicleWithApplication(
  input: VehicleRegistration,
): Promise<{ vehicleId: string; applicationId: string }> {
  const plateNumber = input.plateNumber.trim().toUpperCase();
  const duplicate = await getDocs(query(
    collection(db, "vehicles"),
    where("ownerId", "==", input.ownerId),
    where("plateNumber", "==", plateNumber),
  ));
  if (!duplicate.empty) throw new Error("A vehicle with this plate number is already registered.");

  const batch = writeBatch(db);
  const vehicleRef = doc(collection(db, "vehicles"));
  const applicationRef = doc(collection(db, "applications"));

  batch.set(vehicleRef, {
    vehicleId: vehicleRef.id,
    ...input,
    plateNumber,
    status: "Pending",
    insideCampus: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(applicationRef, {
    applicationId: applicationRef.id,
    applicantId: input.ownerId,
    applicantName: input.ownerName,
    vehicleId: vehicleRef.id,
    vehiclePlate: plateNumber,
    applicationStatus: "Pending",
    submittedAt: serverTimestamp(),
  });

  await batch.commit();
  return { vehicleId: vehicleRef.id, applicationId: applicationRef.id };
}

export async function getVehiclesByOwner(ownerId: string): Promise<Vehicle[]> {
  const snap = await getDocs(query(collection(db, "vehicles"), where("ownerId", "==", ownerId)));
  return snap.docs.map((item) => ({ vehicleId: item.id, ...item.data() } as Vehicle));
}

export async function getVehicles(): Promise<Vehicle[]> {
  const snap = await getDocs(collection(db, "vehicles"));
  return snap.docs.map((item) => ({ vehicleId: item.id, ...item.data() } as Vehicle));
}

export async function getVehicle(vehicleId: string): Promise<Vehicle | null> {
  const snap = await getDoc(doc(db, "vehicles", vehicleId));
  return snap.exists() ? ({ vehicleId: snap.id, ...snap.data() } as Vehicle) : null;
}

export async function updateVehicle(vehicleId: string, updates: Partial<Pick<Vehicle, "vehicleType" | "brand" | "model" | "color" | "imageUrl" | "documentUrls">>): Promise<void> {
  await updateDoc(doc(db, "vehicles", vehicleId), { ...updates, updatedAt: serverTimestamp() });
}

export async function deletePendingVehicle(vehicleId: string, ownerId: string): Promise<void> {
  const applications = await getDocs(query(
    collection(db, "applications"),
    where("applicantId", "==", ownerId),
    where("vehicleId", "==", vehicleId),
  ));
  const batch = writeBatch(db);
  applications.docs.forEach((item) => batch.delete(item.ref));
  batch.delete(doc(db, "vehicles", vehicleId));
  await batch.commit();
}