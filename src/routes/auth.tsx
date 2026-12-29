import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { signupUser, loginUser, loginDemoUser, getDbState } from "@/lib/api";
import { toast } from "sonner";
import { Shield, Lock, Mail, Users, ArrowRight, Sparkles } from "lucide-react";

const TITLE = "Access Portal — OpsArchitect AI";
const DESC = "Sign up or log in to secure your organization's operational intelligence data.";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: AuthPortal,
});

function AuthPortal() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isSignUp, setIsSignUp] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");

  const { data: dbState } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  // Redirect to dashboard if user is already authenticated
  useEffect(() => {
    if (dbState?.authenticated && !dbState.isGuest) {
      navigate({ to: "/dashboard", replace: true });
    }
  }, [dbState, navigate]);

  const authMutation = useMutation({
    mutationFn: async () => {
      if (isSignUp) {
        if (!companyName.trim()) throw new Error("Organisation name is required.");
        return await signupUser({ email, password, companyName });
      } else {
        return await loginUser({ email, password });
      }
    },
    onSuccess: async (res: any) => {
      if (res?.error) {
        toast.error(res.error);
        if (isSignUp && String(res.error).toLowerCase().includes("already")) setIsSignUp(false);
        return;
      }
      if (res?.token) {
        try {
          localStorage.setItem("session_token", res.token);
          document.cookie = `session_token=${res.token}; path=/; max-age=2592000; SameSite=Lax`;
          document.cookie = `session_token=${res.token}; path=/; max-age=2592000; SameSite=None; Secure`;
        } catch (e) {
          console.warn("Storage warning:", e);
        }
      }
      await queryClient.cancelQueries({ queryKey: ["dbState"] });
      queryClient.removeQueries({ queryKey: ["dbState"] });
      toast.success(
        isSignUp
          ? "Account registered successfully. Welcome to OpsArchitect AI!"
          : "Logged in successfully.",
      );
      window.location.href = "/dashboard";
    },
    onError: (err: any) => {
      toast.error(err.message || "Authentication request failed.");
    },
  });

  const demoMutation = useMutation({
    mutationFn: async () => {
      return await loginDemoUser();
    },
    onSuccess: async (res: any) => {
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      if (res?.token) {
        try {
          localStorage.setItem("session_token", res.token);
          document.cookie = `session_token=${res.token}; path=/; max-age=2592000; SameSite=Lax`;
          document.cookie = `session_token=${res.token}; path=/; max-age=2592000; SameSite=None; Secure`;
        } catch (e) {
          console.warn("Storage warning:", e);
        }
      }
      await queryClient.cancelQueries({ queryKey: ["dbState"] });
      queryClient.removeQueries({ queryKey: ["dbState"] });
      toast.success("Demo enterprise session established. Welcome to OpsArchitect AI!");
      window.location.href = "/dashboard";
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to establish demo session.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error("Please enter your email and password.");
      return;
    }
    authMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center px-4 relative overflow-hidden">
      {/* Background soft light gradient */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent/5 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-md space-y-6 relative z-10">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 text-accent font-semibold tracking-wider uppercase text-xs font-mono">
            <Shield className="size-4" />
            <span>Secure Access Gateway</span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground font-sans">
            OpsArchitect AI
          </h1>
          <p className="mt-2 text-xs text-muted-foreground">
            Operational Diagnostics &amp; AI Readiness Enterprise Platform
          </p>
        </div>

        <div className="panel p-8 bg-card shadow-lg border border-border/80 rounded-xl space-y-5">
          <div className="flex border-b border-border">
            <button
              onClick={() => setIsSignUp(false)}
              className={`flex-1 pb-3 text-xs font-semibold border-b-2 text-center transition-all cursor-pointer ${
                !isSignUp
                  ? "border-accent text-accent"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => setIsSignUp(true)}
              className={`flex-1 pb-3 text-xs font-semibold border-b-2 text-center transition-all cursor-pointer ${
                isSignUp
                  ? "border-accent text-accent"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Register
            </button>
          </div>

          {/* Instant 1-Click Demo Login */}
          <button
            type="button"
            disabled={demoMutation.isPending || authMutation.isPending}
            onClick={() => demoMutation.mutate()}
            className="w-full bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 py-2.5 text-xs font-semibold rounded-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="size-4 text-amber-400" />
            <span>{demoMutation.isPending ? "Connecting Demo..." : "Instant Demo Access (1-Click Enterprise Session)"}</span>
          </button>

          <div className="relative my-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border/60" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase font-mono">
              <span className="bg-card px-2 text-muted-foreground">or with credentials</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="label-eyebrow flex items-center gap-1.5">
                <Mail className="size-3.5" />
                <span>Email</span>
              </label>
              <input
                id="email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded transition-all"
                required
              />
            </div>

            <div>
              <label htmlFor="pass" className="label-eyebrow flex items-center gap-1.5">
                <Lock className="size-3.5" />
                <span>Password</span>
              </label>
              <input
                id="pass"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded transition-all"
                required
              />
            </div>

            {isSignUp && (
              <div className="animate-slide-in">
                <label htmlFor="cname" className="label-eyebrow flex items-center gap-1.5">
                  <Users className="size-3.5" />
                  <span>Organisation Name</span>
                </label>
                <input
                  id="cname"
                  type="text"
                  placeholder="Northwind Ltd"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="mt-2 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded transition-all"
                  required
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authMutation.isPending || demoMutation.isPending}
              className="mt-4 w-full bg-primary text-primary-foreground py-2.5 text-xs font-semibold rounded hover:opacity-90 transition-opacity flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{authMutation.isPending ? "Connecting..." : isSignUp ? "Create Account" : "Access Platform"}</span>
              <ArrowRight className="size-3.5" />
            </button>
          </form>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setEmail("demo.executive@opsarchitect.ai");
                setPassword("demo123456");
                setIsSignUp(false);
                toast.info("Demo credentials populated. Click 'Access Platform'.");
              }}
              className="text-[11px] text-muted-foreground hover:text-primary transition underline cursor-pointer"
            >
              Auto-fill demo credentials (demo.executive@opsarchitect.ai)
            </button>
          </div>
        </div>

        <div className="text-center text-[10px] text-muted-foreground leading-relaxed">
          Operational models isolated strictly by user organization constraints. All passwords and sessions protected by standard cryptographic database algorithms.
        </div>
      </div>
    </div>
  );
}
