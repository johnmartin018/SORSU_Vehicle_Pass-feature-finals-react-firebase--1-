import { collection, doc, getDocs, query, runTransaction, serverTimestamp, where } from "firebase/firestore";
import { db } from "../firebase";
import type { AccessLog, Permit } from "../types";
import { findPermitByQrToken, validatePermitStatus } from "./permitService";

const ACCESS_LOG_COLLECTION = "access_logs";

export async function verifyQrToken(qrToken: string): Promise<Permit | null> {
  const permit = await findPermitByQrToken(qrToken);
  if (!permit) return null;
  if (validatePermitStatus(permit) !== "VALID PERMIT") return permit;
  return permit;
}

export async function recordEntry(permit: Permit, securityPersonnelId: string): Promise<void> {
  await recordTransaction(permit, securityPersonnelId, "ENTRY");
}

export async function recordExit(permit: Permit, securityPersonnelId: string): Promise<void> {
  await recordTransaction(permit, securityPersonnelId, "EXIT");
}

async function recordTransaction(permit: Permit, securityPersonnelId: string, transactionType: "ENTRY" | "EXIT"): Promise<void> {
  await runTransaction(db, async (transaction) => {
    const vehicleRef = doc(db, "vehicles", permit.vehicleId);
    const permitRef = doc(db, "permits", permit.permitId);
    const vehicleSnap = await transaction.get(vehicleRef);
    const permitSnap = await transaction.get(permitRef);
    if (!vehicleSnap.exists() || !permitSnap.exists()) throw new Error("Vehicle or permit no longer exists.");

    const livePermit = permitSnap.data() as Permit;
    if (validatePermitStatus(livePermit) !== "VALID PERMIT") throw new Error(validatePermitStatus(livePermit));

    const insideCampus = vehicleSnap.data().insideCampus === true;
    if (transactionType === "ENTRY" && insideCampus) throw new Error("VEHICLE ALREADY INSIDE");
    if (transactionType === "EXIT" && !insideCampus) throw new Error("VEHICLE IS NOT CURRENTLY INSIDE");

    const logRef = doc(collection(db, ACCESS_LOG_COLLECTION));
    const log = {
      logId: logRef.id,
      permitId: permit.permitId,
      vehicleId: permit.vehicleId,
      plateNumber: permit.plateNumber,
      ownerId: permit.ownerId,
      ownerName: permit.ownerName,
      transactionType,
      timestamp: serverTimestamp(),
      securityPersonnelId,
      verificationResult: "VALID PERMIT",
    };
    transaction.set(logRef, log);
    transaction.update(vehicleRef, { insideCampus: transactionType === "ENTRY", updatedAt: serverTimestamp() });
  });

}

export async function getAccessHistory(ownerId?: string): Promise<AccessLog[]> {
  const base = ownerId
    ? query(collection(db, ACCESS_LOG_COLLECTION), where("ownerId", "==", ownerId))
    : collection(db, ACCESS_LOG_COLLECTION);
  const snap = await getDocs(base);
  return snap.docs.map((item) => ({ logId: item.id, ...item.data() } as AccessLog));
}
