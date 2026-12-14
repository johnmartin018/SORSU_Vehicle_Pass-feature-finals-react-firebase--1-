import { collection, doc, getDocs, query, runTransaction, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import type { Application } from "../types";
import { createPermit } from "./permitService";
import { createNotification } from "./notificationService";

export interface ApplicationInput {
  applicantId: string;
  applicantName: string;
  vehicleId: string;
  vehiclePlate: string;
}

export async function submitApplication(input: ApplicationInput): Promise<string> {
  const ref = doc(collection(db, "applications"));
  await setDoc(ref, {
    applicationId: ref.id,
    ...input,
    applicationStatus: "Pending",
    submittedAt: serverTimestamp(),
  });
  try {
    await createNotification({
      userId: input.applicantId,
      title: "Application submitted",
      message: `Your permit application for ${input.vehiclePlate} was submitted.`,
      type: "application",
      relatedId: ref.id,
    });
  } catch (error) {
    console.warn("Application saved, but notification could not be created.", error);
  }
  return ref.id;
}

export async function getApplicantApplications(applicantId: string): Promise<Application[]> {
  const snap = await getDocs(query(collection(db, "applications"), where("applicantId", "==", applicantId)));
  return snap.docs.map((item) => ({ applicationId: item.id, ...item.data() } as Application));
}

export async function getApplications(): Promise<Application[]> {
  const snap = await getDocs(collection(db, "applications"));
  return snap.docs.map((item) => ({ applicationId: item.id, ...item.data() } as Application));
}

export async function approveApplication(application: Application, reviewerId: string): Promise<string> {
  const permitId = await runTransaction(db, async (transaction) => {
    const applicationRef = doc(db, "applications", application.applicationId);
    const vehicleRef = doc(db, "vehicles", application.vehicleId);
    const result = createPermit(application, reviewerId, transaction);
    transaction.update(applicationRef, {
      applicationStatus: "Approved",
      reviewedBy: reviewerId,
      reviewedAt: serverTimestamp(),
    });
    transaction.update(vehicleRef, { status: "Approved", updatedAt: serverTimestamp() });
    return result;
  });
  await createNotification({
    userId: application.applicantId,
    title: "Permit approved",
    message: `Your permit application for ${application.vehiclePlate} was approved.`,
    type: "permit",
    relatedId: permitId,
  });
  return permitId;
}

export async function rejectApplication(applicationId: string, reviewerId: string, reason: string): Promise<void> {
  await updateDoc(doc(db, "applications", applicationId), {
    applicationStatus: "Rejected",
    reviewedBy: reviewerId,
    reviewedAt: serverTimestamp(),
    rejectionReason: reason,
  });
}
