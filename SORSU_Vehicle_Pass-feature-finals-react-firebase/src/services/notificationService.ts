import { collection, doc, getDocs, orderBy, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import type { Notification } from "../types";

export interface NotificationInput {
  userId: string;
  title: string;
  message: string;
  type: Notification["type"];
  relatedId?: string;
}

export async function createNotification(input: NotificationInput): Promise<string> {
  const ref = doc(collection(db, "notifications"));
  await setDoc(ref, {
    notificationId: ref.id,
    ...input,
    isRead: false,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getNotificationsByUser(userId: string): Promise<Notification[]> {
  const snap = await getDocs(query(
    collection(db, "notifications"),
    where("userId", "==", userId),
    orderBy("createdAt", "desc"),
  ));
  return snap.docs.map((item) => ({ notificationId: item.id, ...item.data() } as Notification));
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  await updateDoc(doc(db, "notifications", notificationId), { isRead: true });
}
