import { collection, doc, getDocs, query, serverTimestamp, type Transaction, updateDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import type { Application, Permit } from "../types";

export function generatePermitNumber(): string {
  const random = crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
  return `SORSU-${random}`;
}

export function generateQrToken(): string {
  return crypto.randomUUID();
}

export function createPermit(application: Application, reviewerId: string, transaction: Transaction): string {
  const permitId = generatePermitNumber();
  const expiration = new Date();
  expiration.setFullYear(expiration.getFullYear() + 1);

  transaction.set(doc(db, "permits", permitId), {
    permitId,
    applicationId: application.applicationId,
    vehicleId: application.vehicleId,
    ownerId: application.applicantId,
    ownerName: application.applicantName,
    plateNumber: application.vehiclePlate,
    qrToken: generateQrToken(),
    permitStatus: "Active",
    issuedAt: serverTimestamp(),
    expirationDate: expiration.toISOString().slice(0, 10),
    issuedBy: reviewerId,
  });
  return permitId;
}

export async function getPermitsByOwner(ownerId: string): Promise<Permit[]> {
  const snap = await getDocs(query(collection(db, "permits"), where("ownerId", "==", ownerId)));
  return snap.docs.map((item) => ({ permitId: item.id, ...item.data() } as Permit));
}

export async function getPermits(): Promise<Permit[]> {
  const snap = await getDocs(collection(db, "permits"));
  return snap.docs.map((item) => ({ permitId: item.id, ...item.data() } as Permit));
}

export async function findPermitByQrToken(qrToken: string): Promise<Permit | null> {
  const snap = await getDocs(query(collection(db, "permits"), where("qrToken", "==", qrToken)));
  return snap.empty ? null : ({ permitId: snap.docs[0].id, ...snap.docs[0].data() } as Permit);
}

export function validatePermitStatus(permit: Permit): "VALID PERMIT" | "EXPIRED PERMIT" | "REVOKED PERMIT" {
  if (permit.permitStatus === "Revoked") return "REVOKED PERMIT";
  if (permit.permitStatus === "Expired" || permit.expirationDate < new Date().toISOString().slice(0, 10)) return "EXPIRED PERMIT";
  return "VALID PERMIT";
}

export async function revokePermit(permitId: string, reviewerId: string, reason: string): Promise<void> {
  await updateDoc(doc(db, "permits", permitId), {
    permitStatus: "Revoked",
    revokedAt: serverTimestamp(),
    revokedBy: reviewerId,
    revokeReason: reason,
  });
}
