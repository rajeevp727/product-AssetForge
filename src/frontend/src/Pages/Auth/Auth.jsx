import ProviderButtons from "../../Brand/ProviderButtons";
import AssetForgeWordmark from "../../Brand/AssetForgeWordmark";
import { ThemeToggle } from "../../ThemeContext";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import api from "../../api/axios";
import "./Auth.css";
import { parseApiError } from "../../utils/apiError";

// The old API stores passwords directly. Never expose that path in a preview or production build.
const legacyAuthEnabled = process.env.NODE_ENV === "test" ||
  (process.env.NODE_ENV === "development" && process.env.REACT_APP_ENABLE_LOCAL_LEGACY_AUTH === "true");

const connectedPreview = process.env.REACT_APP_ASSETFORGE_AUTH_PREVIEW === "true";

const fallbackRoles = [
  { id: 0, name: "Admin" },
  { id: 1, name: "User" },
  { id: 2, name: "Buyer" }
];

export default function Auth() {

  const { login } = useAuth();
  const navigate = useNavigate();
  const emailRef = useRef(null);

  const [isLogin, setIsLogin] = useState(true);
  const [providerAvailability, setProviderAvailability] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [roles, setRoles] = useState(fallbackRoles);
  const [selectedRole, setSelectedRole] = useState(1);

  useEffect(() => {
    if (!connectedPreview) return;
    const controller = new AbortController();
    fetch("/api/auth/session", { signal: controller.signal, cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(status => setProviderAvailability(status?.configured === true))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // focus input when mode changes
  useEffect(() => {
    if (legacyAuthEnabled) emailRef.current?.focus();
  }, [isLogin]);

  // load roles (optional API)
  useEffect(() => {
    if (!legacyAuthEnabled) return;
    const loadRoles = async () => {
      try {
        const res = await api.get("/meta/registration-roles");

        if (res.data && res.data.length > 0)
          setRoles(res.data);
        else
          setRoles(fallbackRoles);

      } catch {
        setRoles(fallbackRoles);
      }
    };

    loadRoles();
  }, []);

  const handleSubmit = async e => {
    e.preventDefault();
    if (!legacyAuthEnabled || submitting) return;
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      if (isLogin) {
        const res = await api.post("api/Auth/login", { email, password });
        login(res.data.token, res.data.refreshToken);
        navigate("/", { replace: true });
      }
      else {
        await api.post("api/Auth/register", {
          email,
          password,
          requestedRole: selectedRole
        });
        setPassword("");
        setShowPassword(false);
        setIsLogin(true);
        setNotice("Account created. You can now sign in.");
      }

    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = () => {
    setNotice("");
    setError("");
    setPassword("");
    setShowPassword(false);
    setIsLogin(current => !current);
  };

  return (
    <main className="af-auth">
      <section className="af-story" aria-labelledby="af-intro">
        <AssetForgeWordmark />
        <div className="af-story-content">
          <h1 id="af-intro">One place to store, organize and deliver all your digital assets.</h1>
          <div className="af-feature">
            <span aria-hidden="true">✓</span>
            <div><h2>Unified Dashboard</h2><p>Manage your projects from one dashboard.</p></div>
          </div>
          <div className="af-feature">
            <span aria-hidden="true">✓</span>
            <div><h2>Workspace Access</h2><p>Sign in to access your workspace and brands.</p></div>
          </div>
        </div>
        <footer>© 2026 Omega Technologies</footer>
      </section>

      <section className="af-entry" aria-labelledby="af-entry-heading">
        <div className="af-entry-card">
          <div className="af-entry-topline">
            <AssetForgeWordmark />
            <ThemeToggle iconOnly />
          </div>
          <h2 id="af-entry-heading">{isLogin ? "Welcome back 👋" : "Create account"}</h2>
          <p className="af-caption">{isLogin ? "Log in to your workspace" : "Register for an AssetForge workspace"}</p>
          {!legacyAuthEnabled && <p className="af-provider-status">Sign-in is disabled in this build until TriSend is connected.</p>}
          <form className="af-form" onSubmit={handleSubmit}>
            <label htmlFor="af-email">Email address</label>
            <input id="af-email" type="email" ref={emailRef} value={email}
              autoComplete="email" placeholder="you@example.com" disabled={!legacyAuthEnabled}
              onChange={event => setEmail(event.target.value)} required />

            <label htmlFor="af-password">Password</label>
            <div className="af-password">
              <input id="af-password" type={showPassword ? "text" : "password"} value={password}
                autoComplete={isLogin ? "current-password" : "new-password"} disabled={!legacyAuthEnabled}
                onChange={event => setPassword(event.target.value)} required />
              <button type="button" disabled={!legacyAuthEnabled} onClick={() => setShowPassword(current => !current)}>
                {showPassword ? "Hide" : "Show"} password
              </button>
            </div>

            {!isLogin && <>
              <label htmlFor="af-role">Requested role</label>
              <select id="af-role" value={selectedRole} disabled={!legacyAuthEnabled}
                onChange={event => setSelectedRole(Number(event.target.value))}>
                {roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
              </select>
            </>}

            {error && <p role="alert" className="af-error">{error}</p>}
            {notice && <p role="status">{notice}</p>}
            <button className="af-action" type="submit" disabled={!legacyAuthEnabled || submitting || !email.trim() || !password}>
              {submitting ? "Please wait…" : isLogin ? "Continue" : "Create account"}
            </button>
          </form>

          <div className="af-divider"><span>OR CONTINUE WITH</span></div>
          <ProviderButtons available={providerAvailability} describedBy="af-provider-status" />
          <p className="af-provider-status" id="af-provider-status">
            {providerAvailability ? "Google and Microsoft use TriSend. GitHub is not connected." :
              "Social sign-in is not configured on this build."}
          </p>
          <p className="af-switch">
            {isLogin ? "Don’t have an account?" : "Already have an account?"}{" "}
            <button type="button" onClick={switchMode} disabled={submitting}>{isLogin ? "Sign up" : "Log in"}</button>
          </p>
        </div>
      </section>
    </main>
  );
}
