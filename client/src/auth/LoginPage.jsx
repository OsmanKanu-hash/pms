// Sign-in screen. On wide screens a brand panel sits beside the form; on
// phones only the form shows, with the brand above it.
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Egg, Eye, EyeOff, Syringe, Wallet } from "lucide-react";
import Field from "../components/Field.jsx";
import Notice from "../components/Notice.jsx";
import { focusFirstInvalid } from "../hooks/useRecordDialog.js";
import { BrandMark } from "../layout/Sidebar.jsx";
import { brand } from "../lib/navigation.js";
import { useAuth } from "./AuthContext.jsx";

const HIGHLIGHTS = [
  { icon: Egg, text: "Daily egg collection and laying rates for every layer batch" },
  { icon: Syringe, text: "Vaccination schedules that show what is due and overdue" },
  { icon: Wallet, text: "Income, spending and feed needs in one place" },
];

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
          <span>{brand.name}</span>
        </div>
        <div className="login-aside-body">
          <h2>Run the whole farm from one place.</h2>
          <ul>
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text}><span className="login-aside-icon"><Icon size={16} aria-hidden="true" /></span>{text}</li>
            ))}
          </ul>
        </div>
        <p className="login-aside-foot">{brand.tagline}</p>
      </aside>

      <main className="login-main">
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

          <Field label="Email" error={errors.email}>
            <input
              type="email" inputMode="email" autoComplete="username" autoFocus
              value={email}
              onChange={(event) => { setEmail(event.target.value); setErrors((current) => ({ ...current, email: "" })); }}
            />
          </Field>
          <Field
            label="Password"
            error={errors.password}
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
