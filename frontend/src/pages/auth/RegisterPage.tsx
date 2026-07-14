import React, { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { cn } from "../../utils/cn";
import {
  Chrome,
  GraduationCap,
  User,
  Mail,
  Lock,
  ArrowRight
} from "lucide-react";

const registerSchema = z
  .object({
    name: z.string().min(2, "Name is too short"),
    email: z.string().email("Use a valid academic email"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    role: z.enum(["student", "teacher"], {
      required_error: "Select a role"
    }),
    section: z.string().optional()
  })
  .refine(
    (data) =>
      data.role === "student" ? Boolean(data.section && data.section.trim()) : true,
    {
      message: "Section is required for students",
      path: ["section"]
    }
  );

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { register: registerUser, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: undefined,
      section: ""
    }
  });

  const role = watch("role");

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerUser({
        ...values,
        section: values.section?.trim() || undefined
      });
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
          axiosErr.response?.data?.message ?? "Unable to create account.";
        setServerError(message);
      } else {
        setServerError("Unable to create account.");
      }
    }
  };

  return (
    <div className="page-shell flex min-h-screen items-center justify-center px-4 py-6">
      <div className="grid w-full max-w-5xl grid-cols-1 gap-0 border border-ledger-line bg-surface shadow-lift md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex flex-col justify-center border-r border-ledger-line bg-surface px-5 py-6 md:px-8 md:py-10"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display text-base font-medium text-foreground">
                Create your account
              </h1>
              <p className="mt-0.5 text-xs text-muted">
                Select your role and fill in your details.
              </p>
            </div>
            <Link
              to="/login"
              className="text-[11px] text-muted underline underline-offset-2 hover:text-foreground"
            >
              Sign in instead
            </Link>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="mt-6 space-y-4 text-sm"
          >
            {serverError && (
              <p className="border border-grade-crimson/50 bg-grade-crimson/5 px-3 py-2 text-[11px] text-grade-crimson">
                {serverError}
              </p>
            )}
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Full name
                </label>
                <div
                  className={cn(
                    "flex items-center gap-2 border border-ledger-line bg-surface px-3 py-2.5 text-xs focus-within:border-ink",
                    errors.name && "border-grade-crimson"
                  )}
                >
                  <User className="h-3.5 w-3.5 text-muted" />
                  <input
                    {...register("name")}
                    placeholder="Full name"
                    className="flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted"
                  />
                </div>
                {errors.name && (
                  <p className="font-data text-[11px] text-grade-crimson">
                    {errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Email
                </label>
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
                  placeholder="At least 6 characters"
                  className="flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted"
                />
              </div>
              {errors.password && (
                <p className="font-data text-[11px] text-grade-crimson">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="grid gap-3 md:grid-cols-[1.1fr_minmax(0,1fr)]">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Role</label>
                <Controller
                  name="role"
                  control={control}
                  render={({ field }) => (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => field.onChange("student")}
                        className={cn(
                          "flex items-center gap-2 border px-3 py-2.5 transition-colors text-left",
                          field.value === "student"
                            ? "border-ink bg-ink text-paper"
                            : "border-ledger-line bg-surface text-foreground hover:border-ink"
                        )}
                      >
                        <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                        <span className="leading-tight">
                          Student
                          <span className="block font-data text-[9px] opacity-60">
                            Track my progress
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => field.onChange("teacher")}
                        className={cn(
                          "flex items-center gap-2 border px-3 py-2.5 transition-colors text-left",
                          field.value === "teacher"
                            ? "border-ink bg-ink text-paper"
                            : "border-ledger-line bg-surface text-foreground hover:border-ink"
                        )}
                      >
                        <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                        <span className="leading-tight">
                          Teacher
                          <span className="block font-data text-[9px] opacity-60">
                            Monitor sections
                          </span>
                        </span>
                      </button>
                    </div>
                  )}
                />
                {errors.role && (
                  <p className="font-data text-[11px] text-grade-crimson">
                    {errors.role.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Section
                </label>
                <input
                  {...register("section")}
                  placeholder={role === "teacher" ? "E.g. CSE First Year" : "E.g. CS-A"}
                  className={cn(
                    "w-full border border-ledger-line bg-surface px-3 py-2.5 text-xs text-foreground outline-none placeholder:text-muted focus:border-ink",
                    errors.section && "border-grade-crimson"
                  )}
                />
                {errors.section && (
                  <p className="font-data text-[11px] text-grade-crimson">
                    {errors.section.message}
                  </p>
                )}
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="mt-1 w-full justify-between text-xs"
              disabled={isSubmitting}
            >
              <span>Create account</span>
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
              onClick={() => {
                void loginWithGoogle();
              }}
            >
              <Chrome className="h-4 w-4" />
              Sign up with Google
            </Button>
          </form>

          <p className="mt-5 text-[10px] leading-relaxed text-muted">
            Your data is used to compute risk, engagement, and mentorship signals. You can request deletion via your institution.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex flex-col justify-between bg-ink p-6 text-paper md:p-8"
        >
          <div>
            <p className="font-data text-[10px] uppercase tracking-wider text-paper/50">
              Live classroom telemetry
            </p>
            <h2 className="mt-4 font-display text-2xl font-medium text-paper">
              Risk, engagement, and doubts in one pane.
            </h2>
            <p className="mt-3 max-w-md text-xs text-paper/60 leading-relaxed">
              Cognita fuses submissions, discussions, and sessions into a real-time picture of each student.
            </p>
          </div>

          <div className="mt-8 grid gap-3 text-[11px] md:grid-cols-2">
            <div className="border border-paper/10 p-3">
              <p className="font-data text-[9px] uppercase tracking-wider text-paper/50">
                Teachers
              </p>
              <p className="mt-1 text-sm font-medium text-paper">
                Section risk radar.
              </p>
              <p className="mt-1 text-xs text-paper/50">
                Spot silent drop-offs and unresolved doubt queues before they affect grades.
              </p>
            </div>
            <div className="border border-paper/10 p-3">
              <p className="font-data text-[9px] uppercase tracking-wider text-paper/50">
                Students
              </p>
              <p className="mt-1 text-sm font-medium text-paper">
                Your learning graph.
              </p>
              <p className="mt-1 text-xs text-paper/50">
                See how your submissions, doubts, and peer sessions change your strength score each week.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

