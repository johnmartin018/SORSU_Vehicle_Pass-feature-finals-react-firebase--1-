import { collection, doc, getDoc, getDocs, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import type { UserProfile } from "../types";

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? ({ uid: snap.id, ...snap.data() } as UserProfile) : null;
}

export async function updateUserProfile(uid: string, updates: Partial<Pick<UserProfile, "fullName" | "studentOrEmployeeId" | "userCategory">>): Promise<void> {
  await updateDoc(doc(db, "users", uid), { ...updates, updatedAt: serverTimestamp() });
}

export async function getUsers(): Promise<UserProfile[]> {
  const snap = await getDocs(collection(db, "users"));
  return snap.docs.map((item) => ({ uid: item.id, ...item.data() } as UserProfile));
}
