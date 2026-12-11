import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Bird, LogIn } from "lucide-react";
import Notice from "../components/Notice.jsx";
import { useAuth } from "./AuthContext.jsx";

export default function LoginPage() {
  const { user, isLoading, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isLoading && user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (loginError) {
      setError(loginError.message);
      setIsSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <Bird aria-hidden="true" />
          <div>
            <strong>Bakolo Poultry Farm</strong>
          </div>
        </div>
        <h1>Sign in</h1>
        <p>Use the email and password your administrator gave you.</p>
        {error && <Notice tone="error">{error}</Notice>}
        <label>
          Email
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" required autoFocus />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
        </label>
        <button type="submit" disabled={isSubmitting}>
          <LogIn size={18} />
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
