# SORSU GatePass

University campus vehicle registration, permit issuance, and access monitoring system built with React, TypeScript, Vite, and Firebase.

## Features

- Firebase Authentication and role-based routes
- Applicant, security personnel, and administrator roles
- Vehicle registration with duplicate plate checks
- Permit application, approval, rejection, and revocation
- QR permit generation and QR camera/scanner verification
- Concurrency-safe Firestore entry and exit transactions
- Access logs and printable/CSV reports
- Firebase Storage document uploads

## Installation

1. Install Node.js 18 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Enter the Firebase web app configuration values in `.env.local`.
5. Run `npm run dev`.

## Firebase setup

Create a Firebase project and enable:

- Authentication: Email/Password
- Cloud Firestore
- Firebase Storage

In Firebase Console, create the first user through the registration page. Promote that account to `admin` from the Firestore `users` collection for initial setup, or after deploying and obtaining another account. New registrations always receive the `applicant` role.

Add the following environment variables:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

Deploy the security rules:

```bash
firebase deploy --only firestore:rules,storage:rules
```

If the Firebase CLI is not configured, initialize it with `firebase init`.

## Firestore collections

- `users`: account profile and role
- `vehicles`: vehicle records and campus presence
- `applications`: permit application workflow
- `permits`: issued permit and QR verification token
- `accessLogs`: entry and exit transactions

The QR code contains only a random UUID verification token, not personal information.

## Build and deployment

```bash
npm run build
npm run preview
```

For Vercel, import the repository and configure the `VITE_FIREBASE_*` environment variables. `vercel.json` provides SPA route rewrites.
