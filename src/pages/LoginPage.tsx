import { useState, type FormEvent } from "react";
import { ErrorMessage, InputField, PrimaryButton, ThemeToggle } from "../components/ui";
import type { UserRole } from "../types/timetable";

const roles: Array<{ id: UserRole; label: string; idLabel: string; placeholder: string }> = [
  { id: "student", label: "Student", idLabel: "Student ID", placeholder: "e.g. A23CS0123" },
  { id: "lecturer", label: "Lecturer", idLabel: "Staff ID", placeholder: "Enter your staff ID" },
  {
    id: "admin",
    label: "Administrator",
    idLabel: "Admin ID",
    placeholder: "Enter your admin ID",
  },
];

export type LoginSubmission = {
  role: UserRole;
  identifier: string;
  password: string;
  rememberMe: boolean;
  demoMode: boolean;
};

type LoginPageProps = {
  loading?: boolean;
  authenticationError?: string;
  onLogin: (submission: LoginSubmission) => void | Promise<void>;
};

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5.5 20c.5-4 2.6-6 6.5-6s6 2 6.5 6" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5.5" y="10" width="13" height="10" rx="2" />
      <path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" />
    </svg>
  );
}

function EyeIcon({ hidden }: { hidden: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
      {hidden && <path d="m4 4 16 16" />}
    </svg>
  );
}

export default function LoginPage({
  loading = false,
  authenticationError = "",
  onLogin,
}: LoginPageProps) {
  const [role, setRole] = useState<UserRole>("student");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [demoMode, setDemoMode] = useState(true);
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const [message, setMessage] = useState("");
  const selectedRole = roles.find((item) => item.id === role)!;

  function handleRoleChange(nextRole: UserRole) {
    setRole(nextRole);
    setErrors({});
    setMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Demo Mode needs a demo account ID; the password is never checked or sent.
    const nextErrors = {
      ...(!identifier.trim()
        ? {
            identifier: demoMode
              ? `Enter a demo ${selectedRole.idLabel}.`
              : `Enter your ${selectedRole.idLabel}.`,
          }
        : {}),
      ...(!demoMode && !password ? { password: "Enter your password." } : {}),
    };
    setErrors(nextErrors);
    setMessage("");

    if (Object.keys(nextErrors).length) return;

    await onLogin({
      role,
      identifier: identifier.trim(),
      password,
      rememberMe,
      demoMode,
    });
  }

  return (
    <main className="login-shell">
      <ThemeToggle className="login-theme-toggle" />
      <section className="brand-panel" aria-label="UTM Timetable Analytics">
        <div className="brand-row">
          <img src="/utm-logo.png" alt="Universiti Teknologi Malaysia" />
          <span>Faculty of Computing</span>
        </div>
        <div className="brand-copy">
          <span className="eyebrow">SMART ACADEMIC PLANNING</span>
          <h1>
            Timetable
            <br />
            Analytics
          </h1>
          <p>Your schedule, workload and study time — clearly organised in one place.</p>
        </div>
        <div className="brand-grid" aria-hidden="true" />
      </section>

      <section className="login-panel">
        <div className="login-card">
          <header>
            <div className="mobile-brand">
              <img src="/utm-logo.png" alt="Universiti Teknologi Malaysia" />
              <span>Faculty of Computing</span>
            </div>
            <h2>Welcome back</h2>
            <p>Sign in to view your academic timetable.</p>
          </header>

          <form onSubmit={handleSubmit} noValidate>
            <fieldset>
              <legend>Sign in as</legend>
              <div className="role-switcher">
                {roles.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={role === item.id ? "active" : ""}
                    aria-pressed={role === item.id}
                    onClick={() => handleRoleChange(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <InputField
              label={selectedRole.idLabel}
              value={identifier}
              onChange={(event) => {
                setIdentifier(event.target.value);
                if (errors.identifier)
                  setErrors((current) => ({ ...current, identifier: undefined }));
              }}
              autoComplete="username"
              placeholder={selectedRole.placeholder}
              error={errors.identifier}
              leadingIcon={<UserIcon />}
            />

            <InputField
              label="Password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errors.password) setErrors((current) => ({ ...current, password: undefined }));
              }}
              autoComplete="current-password"
              placeholder="Enter your password"
              error={errors.password}
              hint={demoMode ? "Not required in Demo Mode. Passwords are never sent." : undefined}
              leadingIcon={<LockIcon />}
              trailingAction={
                <button
                  className="visibility"
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <EyeIcon hidden={showPassword} />
                </button>
              }
            />

            <div className="form-options">
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span title="Keeps the demo session on this device for 7 days. Only the demo ID is stored.">
                  Remember me
                </span>
              </label>
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  setMessage(
                    "Password recovery is managed through the official UTM account portal.",
                  )
                }
              >
                Forgot password?
              </button>
            </div>

            <label className="demo-box">
              <input
                type="checkbox"
                checked={demoMode}
                onChange={(event) => {
                  setDemoMode(event.target.checked);
                  setMessage("");
                }}
              />
              <span>
                <strong>Demo Mode</strong>
                <small>
                  Uses role-separated sample data. Try{" "}
                  {role === "student"
                    ? "A23CS0123 or A23CS0456"
                    : role === "lecturer"
                      ? "L001, L002 or L003"
                      : "ADM001"}
                  . This is not real UTM authentication or proof of permission.
                </small>
              </span>
            </label>

            {authenticationError && <ErrorMessage>{authenticationError}</ErrorMessage>}
            {message && (
              <div className="notice success" role="status">
                {message}
              </div>
            )}

            <PrimaryButton type="submit" fullWidth loading={loading}>
              {loading ? "Signing in…" : demoMode ? "Enter Demo" : "Sign in securely"}
              {!loading && <span aria-hidden="true">→</span>}
            </PrimaryButton>
          </form>
        </div>
      </section>
    </main>
  );
}
