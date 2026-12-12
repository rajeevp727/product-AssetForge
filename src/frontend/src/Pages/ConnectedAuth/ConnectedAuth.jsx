import { useEffect, useState } from "react";
import AssetForgeWordmark from "../../Brand/AssetForgeWordmark";
import { ThemeToggle } from "../../ThemeContext";
import "../Auth/Auth.css";

const messages = {
  invalid: "That sign-in attempt expired or could not be verified. Start again here.",
  unavailable: "TriSend could not finish signing you in. Try again later."
};

export default function ConnectedAuth() {
  const [session, setSession] = useState(null);
  const [warning, setWarning] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const signInStatus = new URLSearchParams(window.location.search).get("signIn");
  const queryMessage = Object.hasOwn(messages, signInStatus) ? messages[signInStatus] : null;

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth/session", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) return { configured: false, user: null };
        return response.json();
      })
      .then(value => setSession(value))
      .catch(error => { if (error.name !== "AbortError") setSession({ configured: false, user: null }); });
    return () => controller.abort();
  }, []);

  async function logout() {
    setSigningOut(true);
    setWarning("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST", cache: "no-store" });
      const outcome = await response.json();
      if (!outcome.signedOut) throw new Error("Sign-out did not complete.");
      setSession({ configured: true, user: null });
      if (!outcome.upstreamRevoked) setWarning("Signed out of AssetForge. TriSend did not confirm revocation.");
    } catch { setWarning("Sign-out could not be confirmed. Try again."); }
    finally { setSigningOut(false); }
  }

  return (
    <main className="af-auth">
      <section className="af-story" aria-labelledby="connected-intro">
        <AssetForgeWordmark />
        <div className="af-story-content"><h1 id="connected-intro">Secure workspace access.</h1>
          <p>Connect your Google or Microsoft account through TriSend.</p></div>
        <footer>© 2026 Omega Technologies</footer>
      </section>
      <section className="af-entry" aria-labelledby="connected-heading">
        <div className="af-entry-card">
          <div className="af-entry-topline"><AssetForgeWordmark /><ThemeToggle iconOnly /></div>
          <h2 id="connected-heading">{session?.user ? "Connected account" : "Sign in with TriSend"}</h2>
          {queryMessage && !session?.user && <p className="af-error" role="alert">{queryMessage}</p>}
          {warning && <p role="status">{warning}</p>}
          {session === null ? <p role="status">Checking sign-in availability…</p> : session.user ? <>
            <p>Signed in as {session.user.name || session.user.email || "an AssetForge member"}.</p>
            <p>Role: {session.user.role === "AssetForgeSeller" ? "Seller" : "Buyer"}</p>
            <p className="af-provider-status">This session is separate from the sample workspace.</p>
            <button className="af-action" type="button" disabled={signingOut} onClick={logout}>Sign out</button>
          </> : session.configured ?
            <div className="af-form">
              <a href="/api/auth/start?provider=google">Continue with Google</a>
              <a href="/api/auth/start?provider=microsoft">Continue with Microsoft</a>
            </div>
            : <p className="af-provider-status" role="status">Google and Microsoft sign-in are not enabled on this preview.</p>}
          <p className="af-switch"><a href="/login">Back to AssetForge</a></p>
        </div>
      </section>
    </main>
  );
}
