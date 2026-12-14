import type { Timestamp } from "firebase/firestore";

export type UserRole = "applicant" | "security" | "admin";
export type ApplicationStatus = "Pending" | "Under Review" | "Approved" | "Rejected" | "Cancelled" | "Revoked" | "Expired";
export type PermitStatus = "Active" | "Expired" | "Revoked";

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  studentOrEmployeeId: string;
  userCategory: "Student" | "Faculty" | "Staff";
  role: UserRole;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Vehicle {
  vehicleId: string;
  ownerId: string;
  ownerName: string;
  plateNumber: string;
  vehicleType: string;
  brand: string;
  model: string;
  color: string;
  imageUrl?: string;
  documentUrls?: string[];
  status: "Pending" | "Approved" | "Rejected";
  insideCampus: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Application {
  applicationId: string;
  applicantId: string;
  applicantName: string;
  vehicleId: string;
  vehiclePlate: string;
  applicationStatus: ApplicationStatus;
  submittedAt?: Timestamp;
  reviewedBy?: string;
  reviewedAt?: Timestamp;
  rejectionReason?: string;
  cancelReason?: string;
}

export interface Permit {
  permitId: string;
  applicationId: string;
  vehicleId: string;
  ownerId: string;
  ownerName: string;
  plateNumber: string;
  qrToken: string;
  permitStatus: PermitStatus;
  issuedAt?: Timestamp;
  expirationDate: string;
  revokedAt?: Timestamp;
  revokedBy?: string;
  revokeReason?: string;
}

export interface AccessLog {
  logId: string;
  permitId: string;
  vehicleId: string;
  plateNumber: string;
  ownerId: string;
  ownerName: string;
  transactionType: "ENTRY" | "EXIT";
  timestamp?: Timestamp;
  securityPersonnelId: string;
  verificationResult: "VALID PERMIT";
}

export interface Notification {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: "application" | "permit" | "access" | "system";
  isRead: boolean;
  relatedId?: string;
  createdAt?: Timestamp;
}
