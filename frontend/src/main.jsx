import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { useAuth } from "./hooks/useAuth.js";
import Welcome from "./pages/Welcome.jsx";
import "./stitch.generated.css";
import "./styles.css";

const Workspace = lazy(() =>
  import("./pages/Workspace.jsx").catch(() => ({
    default: () => <p role="alert">Couldn’t load Sip. Refresh to try again.</p>,
  })),
);

function App() {
  const { state, signIn, startSession, signOut, restore } = useAuth();

  if (state.view === "profile") {
    return (
      <Suspense
        fallback={
          <main className="status-screen">
            <p role="status">Loading Sip…</p>
          </main>
        }
      >
        <Workspace
          profile={state.profile}
          accessToken={state.accessToken}
          onSignOut={signOut}
        />
      </Suspense>
    );
  }
  if (state.view === "welcome") {
    return (
      <Welcome
        busy={state.busy}
        message={state.message}
        onCredential={signIn}
        onPhoneSession={startSession}
      />
    );
  }
  if (state.view === "retry") {
    return (
      <main className="screen status-screen">
        <section className="glass-card">
          <p role="alert">{state.message}</p>
          <div className="status-actions">
            <button className="pill" type="button" onClick={restore}>
              Try again
            </button>
            <button className="pill" type="button" onClick={signOut}>
              Sign out
            </button>
          </div>
        </section>
      </main>
    );
  }
  return (
    <main className="screen status-screen">
      <p role="status">Loading your profile…</p>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
