import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword, deleteUser, signInWithEmailAndPassword } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { useAuth } from "../context/AuthContext";

function getAuthErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) return "An unexpected authentication error occurred.";
  if (error.message.includes("auth/email-already-in-use")) return "This email is already registered.";
  if (error.message.includes("auth/invalid-credential") || error.message.includes("auth/user-not-found") || error.message.includes("auth/wrong-password")) return "The email or password is incorrect.";
  if (error.message.includes("auth/invalid-email")) return "Enter a valid email address.";
  if (error.message.includes("auth/weak-password")) return "Password must be at least 6 characters.";
  if (error.message.includes("auth/too-many-requests")) return "Too many attempts. Please wait and try again.";
  if (error.message.includes("permission-denied")) return "You do not have permission to complete this action.";
  return "Unable to complete authentication. Please try again.";
}

export function LoginPage() {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  if (!loading && user && profile) {
    const target = profile.role === "admin" ? "/admin/dashboard" : profile.role === "security" ? "/security/dashboard" : "/applicant/dashboard";
    return <Navigate to={target} replace />;
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    }
  };

  return (
    <main className="login">
      <div className="intro"><div className="logo">SSU</div><p className="system-name">SORSU GatePass</p><h1>Campus vehicle<br />permit registry</h1><p>Secure registration and campus access monitoring.</p></div>
      <section className="login-card">
        <h2>Sign in</h2><p className="subtle">Use your registered account.</p>
        <form onSubmit={submit}>
          {error && <div className="auth-error">{error}</div>}
          <div className="field"><label>Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div className="field"><label>Password</label><input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
          <button type="button" className="auth-toggle" onClick={() => setShowPassword((value) => !value)}>{showPassword ? "Hide password" : "Show password"}</button>
          <button className="btn primary" type="submit">Sign in</button>
        </form>
        <p className="demo-note">No account? <Link to="/register">Register</Link></p>
      </section>
    </main>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [studentId, setStudentId] = useState("");
  const [category, setCategory] = useState<"Student" | "Faculty" | "Staff">("Student");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      try {
        await setDoc(doc(db, "users", credential.user.uid), {
          uid: credential.user.uid,
          fullName,
          email,
          studentOrEmployeeId: studentId,
          userCategory: category,
          role: "applicant",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (profileError) {
        await deleteUser(credential.user);
        throw profileError;
      }
      navigate("/applicant/dashboard");
    } catch (err) {
      setError(getAuthErrorMessage(err));
    }
  };

  return (
    <main className="login">
      <div className="intro"><div className="logo">SSU</div><h1>Create your<br />GatePass account</h1><p>Applicant accounts are created with no administrative privileges.</p></div>
      <section className="login-card">
        <h2>Register</h2>
        <form onSubmit={submit}>
          {error && <div className="auth-error">{error}</div>}
          <div className="field"><label>Full name</label><input value={fullName} onChange={(e) => setFullName(e.target.value)} required /></div>
          <div className="field"><label>Student / employee ID</label><input value={studentId} onChange={(e) => setStudentId(e.target.value)} required /></div>
          <div className="field"><label>Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div className="field"><label>Category</label><select value={category} onChange={(e) => setCategory(e.target.value as typeof category)}><option>Student</option><option>Faculty</option><option>Staff</option></select></div>
          <div className="field"><label>Password</label><input type={showPassword ? "text" : "password"} minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
          <button type="button" className="auth-toggle" onClick={() => setShowPassword((value) => !value)}>{showPassword ? "Hide password" : "Show password"}</button>
          <button className="btn primary" type="submit">Create account</button>
        </form>
        <p className="demo-note">Already registered? <Link to="/login">Sign in</Link></p>
      </section>
    </main>
  );
}
