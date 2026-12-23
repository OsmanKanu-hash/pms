// Sign-in screen. On wide screens a green panel with a farm scene sits beside
// the form, which floats as a white card over pale hills with the brand at its
// top; on phones only the card shows, on green.
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import Field from "../components/Field.jsx";
import Notice from "../components/Notice.jsx";
import { focusFirstInvalid } from "../hooks/useRecordDialog.js";
import { BrandMark } from "../layout/Sidebar.jsx";
import { brand } from "../lib/navigation.js";
import { useAuth } from "./AuthContext.jsx";
import FarmScene, { Hills } from "./FarmScene.jsx";

export default function LoginPage() {
  const { user, isLoading, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = `Sign in · ${brand.name}`;
  }, []);

  if (!isLoading && user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {
      email: !email.trim() ? "Enter your email address." : !/^\S+@\S+\.\S+$/.test(email.trim()) ? "Enter a valid email address." : "",
      password: !password ? "Enter your password." : "",
    };
    setErrors(nextErrors);
    setError("");
    if (nextErrors.email || nextErrors.password) {
      focusFirstInvalid(event.currentTarget);
      return;
    }

    setIsSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (loginError) {
      setError(loginError.message);
      setIsSubmitting(false);
    }
  }

  const checkCapsLock = (event) => setCapsLock(Boolean(event.getModifierState?.("CapsLock")));

  return (
    <div className="login-page">
      <aside className="login-aside">
        <div className="login-aside-brand">
          <BrandMark />
          <span className="login-aside-name">
            <strong>{brand.name}</strong>
            <span>{brand.tagline}</span>
          </span>
        </div>
        <div className="login-aside-body">
          <h2>Run the whole farm from one place.</h2>
          <p>Eggs, vaccines, feed and money for every batch, recorded as the day happens.</p>
        </div>
        <FarmScene />
      </aside>

      <main className="login-main">
        <Hills />
        <form className="login-form" onSubmit={submit} noValidate>
          <div className="login-form-brand">
            <BrandMark />
            <span>{brand.name}</span>
          </div>
          <div className="login-heading">
            <h1>Sign in</h1>
            <p>Use the email and password your administrator gave you.</p>
          </div>

          <Notice tone="error">{error}</Notice>

          <Field label="Email" error={errors.email} prefix={<Mail size={18} />}>
            <input
              type="email" inputMode="email" autoComplete="username" autoFocus
              value={email}
              onChange={(event) => { setEmail(event.target.value); setErrors((current) => ({ ...current, email: "" })); }}
            />
          </Field>
          <Field
            label="Password"
            error={errors.password}
            prefix={<Lock size={18} />}
            hint={capsLock ? "Caps Lock is on." : undefined}
            action={
              <button
                className="icon-button" type="button"
                aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}
                onClick={() => setShowPassword((shown) => !shown)}
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            }
          >
            <input
              type={showPassword ? "text" : "password"} autoComplete="current-password"
              value={password}
              onChange={(event) => { setPassword(event.target.value); setErrors((current) => ({ ...current, password: "" })); }}
              onKeyUp={checkCapsLock} onKeyDown={checkCapsLock}
            />
          </Field>

          <button className="primary-button login-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Signing in…" : "Sign in"}
          </button>
          <p className="login-help">Forgotten your password? Ask your farm administrator to set a new one.</p>
        </form>
      </main>
    </div>
  );
}
