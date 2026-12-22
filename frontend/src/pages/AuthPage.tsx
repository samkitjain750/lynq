import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { LynqLogo } from "@/components/LynqLogo";
import { AuthBenefitsPanel } from "@/components/auth/AuthBenefitsPanel";
import { PrefixedInput } from "@/components/ui/PrefixedInput";
import { publicSiteHost } from "@/lib/site";
import { getPageTemplate } from "@/lib/page-templates";
import { Check, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { normalizeAuthPassword, readFormString } from "@/lib/auth-form";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  username: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_]{3,30}$/, "Username must be 3–30 letters, numbers, or underscores"),
  email: z.string().trim().email("Enter a valid email"),
  password: z
    .string()
    .transform(normalizeAuthPassword)
    .pipe(z.string().min(8, "Password must be at least 8 characters")),
});

const AUTH_INPUT =
  "auth-input w-full px-4 text-base shadow-none focus-visible:ring-0 focus-visible:ring-offset-0";

const TRUST_ITEMS = [
  "Free forever to get started",
  "No credit card required",
  "Secure authentication",
] as const;

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const } },
};

export default function AuthPage({ mode: initialMode }: { mode: "login" | "register" | "forgot" }) {
  const [searchParams] = useSearchParams();
  const defaultTab = initialMode === "register" ? "register" : "login";
  const [tab, setTab] = useState<"login" | "register">(defaultTab);
  const navigate = useNavigate();
  const routeForRole = (role?: string | null, opts?: { welcome?: boolean }) => {
    if (role === "super_admin") return "/super-admin/dashboard";
    if (opts?.welcome) return "/admin/overview?welcome=1";
    return "/admin/links";
  };

  return (
    <div className="auth-page auth-noise relative min-h-screen">
      <div className="relative z-10 grid min-h-screen lg:grid-cols-2">
        {/* Left — authentication */}
        <div className="flex flex-col justify-center px-5 py-10 sm:px-8 lg:px-12 xl:px-16">
          <motion.div
            initial="hidden"
            animate="show"
            variants={fadeUp}
            className="auth-card auth-card-glow relative mx-auto w-full max-w-[560px] rounded-[24px] p-7 sm:p-9"
          >
            <div className="mb-8">
              <LynqLogo to="/" className="h-9" showWordmark theme="light" />
              <h1 className="mt-7 text-[1.875rem] font-bold leading-[1.15] tracking-tight text-foreground sm:text-[2.125rem]">
                {initialMode === "forgot"
                  ? "Reset your password"
                  : tab === "register"
                    ? "Create your digital identity"
                    : "Welcome back"}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                {initialMode === "forgot"
                  ? "We'll help you get back into your account."
                  : tab === "register"
                    ? "Claim your unique LYNQ username and start building your digital presence in minutes."
                    : "Sign in to manage your links, analytics, and digital presence."}
              </p>
            </div>

            {initialMode === "forgot" ? (
              <ForgotPasswordForm />
            ) : (
              <>
                <div className="auth-segment" role="tablist" aria-label="Authentication mode">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "login"}
                    data-active={tab === "login"}
                    className="auth-segment-btn"
                    onClick={() => setTab("login")}
                  >
                    Log in
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "register"}
                    data-active={tab === "register"}
                    className="auth-segment-btn"
                    onClick={() => setTab("register")}
                  >
                    Sign up
                  </button>
                </div>

                <div className="mt-7">
                  {tab === "login" ? (
                    <LoginForm onSuccess={(role) => navigate(routeForRole(role))} />
                  ) : (
                    <RegisterForm
                      defaultUsername={searchParams.get("username") ?? ""}
                      defaultEmail={searchParams.get("email") ?? ""}
                      defaultReferralCode={searchParams.get("ref") ?? ""}
                      defaultTemplateId={searchParams.get("template") ?? "blank_profile"}
                      onSuccess={(role) => navigate(routeForRole(role, { welcome: true }))}
                    />
                  )}
                </div>

                {tab === "register" && (
                  <ul className="mt-6 space-y-2.5">
                    {TRUST_ITEMS.map((item) => (
                      <li key={item} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            <p className="mt-7 text-center text-xs text-muted-foreground">
              <Link to="/terms" className="text-muted-foreground transition hover:text-foreground hover:underline">
                Terms
              </Link>
              {" · "}
              <Link to="/privacy" className="text-muted-foreground transition hover:text-foreground hover:underline">
                Privacy
              </Link>
            </p>
          </motion.div>
        </div>

        {/* Right — benefits panel */}
        {initialMode !== "forgot" && (
          <>
            <div className="relative hidden flex-col justify-center border-l border-border bg-muted/30 px-10 py-14 lg:flex xl:px-16">
              <AuthBenefitsPanel />
            </div>

            <div className="border-t border-border bg-muted/20 px-5 py-10 sm:px-8 lg:hidden">
              <AuthBenefitsPanel compact />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function AuthField({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-2"
    >
      <Label htmlFor={htmlFor} className="text-sm font-medium text-muted-foreground">
        {label}
      </Label>
      {children}
    </motion.div>
  );
}

function PasswordInput({
  id,
  name,
  autoComplete,
  value,
  onChange,
  onInput,
  placeholder,
  className,
}: {
  id: string;
  name: string;
  autoComplete: string;
  value: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onInput?: (e: React.FormEvent<HTMLInputElement>) => void;
  placeholder?: string;
  className?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        required
        value={value}
        onChange={onChange}
        onInput={onInput}
        className={cn(className, "pr-11")}
        placeholder={placeholder}
      />
      <button
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-muted-foreground transition hover:text-foreground"
        onClick={() => setVisible((v) => !v)}
      >
        {visible ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
      </button>
    </div>
  );
}

function LoginForm({ onSuccess }: { onSuccess: (role?: string | null) => void }) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const emailValue = readFormString(formEl, "email", email).trim();
    const passwordValue = normalizeAuthPassword(readFormString(formEl, "password", password));
    setEmail(emailValue);
    setPassword(passwordValue);
    if (!emailValue) return toast.error("Enter your email");
    if (passwordValue.length < 8) return toast.error("Password must be at least 8 characters");
    setLoading(true);
    try {
      const loggedIn = await login(emailValue, passwordValue);
      toast.success("Welcome back!");
      onSuccess(loggedIn.role);
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <AuthField label="Email" htmlFor="le">
        <Input
          id="le"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={AUTH_INPUT}
          placeholder="you@example.com"
        />
      </AuthField>
      <AuthField label="Password" htmlFor="lp">
        <PasswordInput
          id="lp"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onInput={(e) => setPassword(e.currentTarget.value)}
          className={AUTH_INPUT}
          placeholder="••••••••"
        />
      </AuthField>
      <div className="text-right">
        <Link to="/forgot-password" className="text-sm text-primary transition hover:underline">
          Forgot password?
        </Link>
      </div>
      <motion.button
        type="submit"
        className="auth-cta w-full"
        disabled={loading}
        whileHover={{ y: loading ? 0 : -1 }}
        whileTap={{ scale: loading ? 1 : 0.99 }}
      >
        {loading ? "Signing in…" : "Sign in"}
      </motion.button>
    </form>
  );
}

function RegisterForm({
  defaultUsername,
  defaultEmail,
  defaultReferralCode,
  defaultTemplateId,
  onSuccess,
}: {
  defaultUsername: string;
  defaultEmail: string;
  defaultReferralCode: string;
  defaultTemplateId: string;
  onSuccess: (role?: string | null) => void;
}) {
  const { register } = useAuth();
  const selectedTemplate = getPageTemplate(defaultTemplateId) ?? getPageTemplate("blank_profile");
  const [form, setForm] = useState({
    fullName: "",
    username: defaultUsername,
    email: defaultEmail,
    password: "",
    referral_code: defaultReferralCode,
    template_id: selectedTemplate?.id ?? "blank_profile",
  });
  const [loading, setLoading] = useState(false);
  const host = publicSiteHost();
  const pageSlug = form.username.trim() || "username";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const payload = {
      fullName: readFormString(formEl, "fullName", form.fullName).trim(),
      username: readFormString(formEl, "username", form.username).trim(),
      email: readFormString(formEl, "email", form.email).trim(),
      password: normalizeAuthPassword(readFormString(formEl, "password", form.password)),
      referral_code: form.referral_code,
      template_id: form.template_id,
    };
    setForm((prev) => ({ ...prev, ...payload }));
    const parsed = registerSchema.safeParse(payload);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setLoading(true);
    try {
      const created = await register(parsed.data);
      toast.success("Account created");
      onSuccess(created.role);
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {selectedTemplate && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
          <p className="font-medium text-foreground">Identity: {selectedTemplate.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{selectedTemplate.tagline}</p>
        </div>
      )}
      <AuthField label="Full name" htmlFor="rf-name">
        <Input
          id="rf-name"
          name="fullName"
          autoComplete="name"
          required
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          className={AUTH_INPUT}
          placeholder="Jane Doe"
        />
      </AuthField>
      <AuthField label="Username" htmlFor="rf-username">
        <PrefixedInput
          id="rf-username"
          name="username"
          prefix={`${host}/`}
          separator="|"
          value={form.username}
          onChange={(username) => setForm({ ...form, username })}
          autoComplete="username"
          required
          theme="light"
          size="auth"
          placeholder="username"
          className={cn("auth-input overflow-hidden border-border bg-white p-0")}
        />
        <p className="pt-1 text-sm text-muted-foreground">
          Your page:{" "}
          <span className="font-mono text-primary transition-colors duration-200">
            {host}/{pageSlug}
          </span>
        </p>
      </AuthField>
      <AuthField label="Email" htmlFor="rf-email">
        <Input
          id="rf-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className={AUTH_INPUT}
          placeholder="you@example.com"
        />
      </AuthField>
      <AuthField label="Password" htmlFor="rf-password">
        <PasswordInput
          id="rf-password"
          name="password"
          autoComplete="new-password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          onInput={(e) => setForm({ ...form, password: e.currentTarget.value })}
          className={AUTH_INPUT}
          placeholder="At least 8 characters"
        />
      </AuthField>
      {form.referral_code && (
        <AuthField label="Referral code">
          <Input readOnly value={form.referral_code} className={cn(AUTH_INPUT, "font-mono text-sm opacity-80")} />
        </AuthField>
      )}
      <motion.button
        type="submit"
        className="auth-cta w-full"
        disabled={loading}
        whileHover={{ y: loading ? 0 : -1 }}
        whileTap={{ scale: loading ? 1 : 0.99 }}
      >
        {loading ? "Creating…" : "Create your LYNQ"}
      </motion.button>
    </form>
  );
}

function ForgotPasswordForm() {
  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed text-muted-foreground">
        Password reset via email is not configured yet. Use Settings after logging in to change your password.
      </p>
      <Link to="/login" className="auth-cta flex w-full items-center justify-center no-underline">
        Back to login
      </Link>
    </div>
  );
}
