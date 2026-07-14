import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { cn } from "../../utils/cn";
import { ArrowRight, Mail, Lock, Chrome } from "lucide-react";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters")
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, loginWithGoogle } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" }
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values);
      navigate("/");
    } catch (err: unknown) {
      if (
        typeof err === "object" &&
        err !== null &&
        "response" in err &&
        (err as any).response
      ) {
        const axiosErr = err as any;
        const message =
          axiosErr.response?.data?.message ?? "Sign-in failed. Check credentials and retry.";
        setServerError(message);
      } else {
        setServerError("Sign-in failed. Check credentials and retry.");
      }
    }
  };

  return (
    <div className="page-shell flex min-h-screen items-center justify-center px-4 py-6">
      <div className="grid w-full max-w-4xl grid-cols-1 gap-0 md:grid-cols-[1fr_minmax(0,1fr)] border border-ledger-line bg-surface shadow-lift">
        {/* Left panel — brand identity */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex flex-col justify-between border-r border-ledger-line bg-ink p-8 text-paper"
        >
          <div>
            <div className="flex items-center gap-2.5 mb-8">
              <div className="flex h-8 w-8 items-center justify-center border border-paper/20 bg-paper/10">
                <span className="font-display text-sm font-medium text-paper">C</span>
              </div>
              <div>
                <p className="font-display text-sm font-medium text-paper">Cognita</p>
                <p className="font-data text-[9px] text-paper/50">Academic intelligence</p>
              </div>
            </div>

            <h2 className="font-display text-2xl font-medium text-paper leading-tight">
              Section health.
              <br />
              Peer mentorship.
              <br />
              Risk detection.
            </h2>
            <p className="mt-4 text-xs text-paper/60 leading-relaxed">
              Real-time visibility into every student, assignment, and doubt thread in your section.
            </p>
          </div>

          <div className="mt-10 space-y-3">
            {[
              "Risk index across every student",
              "Peer mentor pairing suggestions",
              "Doubt thread tracking"
            ].map((feat, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center border border-paper/20 font-data text-[9px] text-paper/60">
                  {i + 1}
                </span>
                <span className="text-xs text-paper/70">{feat}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right panel — form */}
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex flex-col justify-center bg-surface px-6 py-8 md:px-8 md:py-10"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="font-display text-base font-medium text-foreground">
                Sign in
              </h1>
              <p className="mt-0.5 text-xs text-muted">
                Enter your credentials to continue.
              </p>
            </div>
            <Link
              to="/register"
              className="text-[11px] text-muted underline underline-offset-2 hover:text-foreground"
            >
              Create account
            </Link>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-sm">
            {serverError && (
              <p className="border border-grade-crimson/50 bg-grade-crimson/5 px-3 py-2 text-[11px] text-grade-crimson">
                {serverError}
              </p>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Email</label>
              <div
                className={cn(
                  "flex items-center gap-2 border border-ledger-line bg-surface px-3 py-2.5 text-xs focus-within:border-ink",
                  errors.email && "border-grade-crimson"
                )}
              >
                <Mail className="h-3.5 w-3.5 text-muted" />
                <input
                  {...register("email")}
                  type="email"
                  placeholder="you@university.edu"
                  className="flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted"
                />
              </div>
              {errors.email && (
                <p className="font-data text-[11px] text-grade-crimson">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Password</label>
              <div
                className={cn(
                  "flex items-center gap-2 border border-ledger-line bg-surface px-3 py-2.5 text-xs focus-within:border-ink",
                  errors.password && "border-grade-crimson"
                )}
              >
                <Lock className="h-3.5 w-3.5 text-muted" />
                <input
                  {...register("password")}
                  type="password"
                  placeholder="Password"
                  className="flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted"
                />
              </div>
              {errors.password && (
                <p className="font-data text-[11px] text-grade-crimson">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              className="mt-2 w-full justify-between text-xs"
              disabled={isSubmitting}
            >
              <span>Sign in</span>
              <ArrowRight className="h-4 w-4" />
            </Button>

            <div className="relative py-2 text-center">
              <span className="relative z-10 bg-surface px-2 font-data text-[9px] uppercase tracking-wider text-muted">
                or
              </span>
              <span className="absolute inset-x-0 top-1/2 h-px bg-ledger-line" />
            </div>

            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full justify-center gap-2 text-xs"
              onClick={() => { void loginWithGoogle(); }}
            >
              <Chrome className="h-4 w-4" />
              Sign in with Google
            </Button>
          </form>

          <p className="mt-5 text-[10px] leading-relaxed text-muted">
            By continuing, you agree that Cognita may process your data to surface risk signals and mentorship suggestions for your institution.
          </p>
        </motion.div>
      </div>
    </div>
  );
};
