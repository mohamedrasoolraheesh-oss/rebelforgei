import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { Loader2, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

const searchSchema = z.object({
  redirect: z
    .string()
    .optional()
    .transform((value) => (value && value.startsWith("/") && !value.startsWith("//") ? value : "")),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Sign in — ForgeAI build console" },
      {
        name: "description",
        content:
          "Sign in or create a ForgeAI account to run agent builds, store projects and track credits across devices.",
      },
      { property: "og:title", content: "Sign in — ForgeAI build console" },
      {
        property: "og:description",
        content: "Access your ForgeAI workspace, projects and generated files.",
      },
    ],
  }),
  component: AuthPage,
});

const credentials = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

function AuthPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const router = useRouter();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const target = redirect || "/dashboard";

  // Already signed in: don't show the form, go where the user meant to go.
  useEffect(() => {
    if (!loading && user) {
      void router.invalidate().then(() => navigate({ to: target, replace: true }));
    }
  }, [loading, user, target, navigate, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = credentials.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your details");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: `${window.location.origin}${target}`,
            data: { display_name: displayName.trim().slice(0, 60) || undefined },
          },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setSent(true);
          toast.success("Check your inbox", {
            description: "Confirm your email address to finish creating the account.",
          });
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (signInError) throw signInError;
      }
      await router.invalidate();
      await navigate({ to: target, replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Authentication failed";
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setBusy(true);
    setError(null);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      setError(result.error.message ?? "Google sign-in failed");
      return;
    }
    if (result.redirected) return;
    await router.invalidate();
    await navigate({ to: target, replace: true });
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-primary shadow-glow">
            <Sparkles className="size-5 text-primary-foreground" />
          </span>
          <span className="text-xl font-bold">ForgeAI</span>
        </Link>

        <div className="panel p-6">
          <h1 className="text-xl font-bold">
            {mode === "signin" ? "Sign in to your workspace" : "Create your workspace"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Projects, files, credits and releases are stored on your account.
          </p>

          {sent ? (
            <div className="mt-6 rounded-lg border border-border bg-secondary p-4 text-sm">
              <p className="font-medium">Confirm your email</p>
              <p className="mt-1 text-muted-foreground">
                We sent a confirmation link to {email}. Open it to activate your workspace, then
                sign in.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setMode("signin");
                }}
                className="mt-3 min-h-11 rounded-lg border border-border px-3 py-2 text-sm hover:bg-card"
              >
                Back to sign in
              </button>
            </div>
          ) : (
            <>
              <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
                {mode === "signup" && (
                  <div>
                    <label htmlFor="display-name" className="text-sm font-medium">
                      Display name
                    </label>
                    <input
                      id="display-name"
                      value={displayName}
                      maxLength={60}
                      autoComplete="name"
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="mt-1.5 min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                )}
                <div>
                  <label htmlFor="email" className="text-sm font-medium">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    maxLength={255}
                    autoComplete="email"
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label htmlFor="password" className="text-sm font-medium">
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    maxLength={72}
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">At least 8 characters.</p>
                </div>

                {error && (
                  <p role="alert" className="text-sm text-destructive">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-60"
                >
                  {busy && <Loader2 className="size-4 animate-spin" />}
                  {mode === "signin" ? "Sign in" : "Create account"}
                </button>
              </form>

              <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> or{" "}
                <span className="h-px flex-1 bg-border" />
              </div>

              <button
                type="button"
                onClick={google}
                disabled={busy}
                className="min-h-11 w-full rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary disabled:opacity-60"
              >
                Continue with Google
              </button>

              <p className="mt-5 text-center text-sm text-muted-foreground">
                {mode === "signin" ? "New to ForgeAI?" : "Already have an account?"}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "signin" ? "signup" : "signin");
                    setError(null);
                  }}
                  className="font-semibold text-primary hover:underline"
                >
                  {mode === "signin" ? "Create an account" : "Sign in"}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
