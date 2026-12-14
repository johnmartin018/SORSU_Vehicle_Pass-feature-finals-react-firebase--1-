import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import type { UserProfile } from "../types";

export function UsersPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  useEffect(() => onSnapshot(collection(db, "users"), (snap) => setUsers(snap.docs.map((d) => d.data() as UserProfile))), []);

  const changeRole = async (user: UserProfile, role: UserProfile["role"]) => {
    await updateDoc(doc(db, "users", user.uid), { role, updatedAt: serverTimestamp() });
  };

  return (
    <>
      <div className="heading"><div><h2>User management</h2><p>Roles are assigned by administrators only.</p></div></div>
      <section className="card">
        {users.length === 0 ? <div className="empty-state">No registered users.</div> : <div className="table-wrap"><table className="table"><thead><tr><th>Name</th><th>Email</th><th>ID</th><th>Category</th><th>Role</th></tr></thead><tbody>{users.map((user) => <tr key={user.uid}><td>{user.fullName}</td><td>{user.email}</td><td>{user.studentOrEmployeeId}</td><td>{user.userCategory}</td><td><select value={user.role} onChange={(e) => changeRole(user, e.target.value as UserProfile["role"])}><option value="applicant">Applicant</option><option value="security">Security personnel</option><option value="admin">Administrator</option></select></td></tr>)}</tbody></table></div>}
      </section>
    </>
  );
}
