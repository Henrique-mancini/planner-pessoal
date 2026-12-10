"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Flower2 } from "lucide-react";
import { toast } from "sonner";
import { ColorSchemeToggle } from "@/components/planner/color-scheme-toggle";
import { Panel } from "@/components/planner/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  requestPasswordReset,
  signIn,
  signUp,
} from "@/lib/auth-client";
import {
  forgotPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validators/auth";

type AuthMode = "login" | "signup" | "reset";

interface AuthFormProps {
  nextPath: string;
  googleAuthEnabled?: boolean;
}

type FieldErrors = Partial<Record<"name" | "email" | "password", string>>;

export function AuthForm({
  nextPath,
  googleAuthEnabled = false,
}: AuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [statusMessage, setStatusMessage] = useState<{
    tone: "info" | "error";
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setFieldErrors({});
    setStatusMessage(null);
    setShowPassword(false);
  }

  function focusFirstInvalid(errors: FieldErrors) {
    if (errors.name) nameRef.current?.focus();
    else if (errors.email) emailRef.current?.focus();
    else if (errors.password) passwordRef.current?.focus();
  }

  async function handleGoogleSignIn() {
    if (busy) return;
    setStatusMessage(null);
    setBusy(true);

    try {
      const { error } = await signIn.social({
        provider: "google",
        callbackURL: nextPath,
      });

      if (error) {
        setStatusMessage({
          tone: "error",
          text: "Não foi possível entrar com o Google. Tente novamente.",
        });
        setBusy(false);
      }
    } catch {
      setStatusMessage({
        tone: "error",
        text: "Não foi possível entrar com o Google. Tente novamente.",
      });
      setBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;

    setStatusMessage(null);

    if (mode === "reset") {
      const parsed = forgotPasswordSchema.safeParse({ email });
      if (!parsed.success) {
        const errors: FieldErrors = {
          email: parsed.error.flatten().fieldErrors.email?.[0],
        };
        setFieldErrors(errors);
        focusFirstInvalid(errors);
        return;
      }

      setFieldErrors({});
      setBusy(true);
      try {
        const { error } = await requestPasswordReset({
          email: parsed.data.email,
          redirectTo: `${window.location.origin}/nova-senha`,
        });

        if (error) {
          setStatusMessage({
            tone: "error",
            text: "Não foi possível enviar o link agora. Tente novamente em instantes.",
          });
          return;
        }

        setStatusMessage({
          tone: "info",
          text: "Se este e-mail estiver cadastrado, enviamos um link para redefinir sua senha.",
        });
      } catch {
        setStatusMessage({
          tone: "error",
          text: "Não foi possível enviar o link agora. Tente novamente.",
        });
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === "signup") {
      const parsed = signUpSchema.safeParse({ name, email, password });
      if (!parsed.success) {
        const flat = parsed.error.flatten().fieldErrors;
        const errors: FieldErrors = {
          name: flat.name?.[0],
          email: flat.email?.[0],
          password: flat.password?.[0],
        };
        setFieldErrors(errors);
        focusFirstInvalid(errors);
        return;
      }

      setFieldErrors({});
      setBusy(true);
      try {
        const { error } = await signUp.email({
          name: parsed.data.name,
          email: parsed.data.email,
          password: parsed.data.password,
        });

        if (error) {
          const isDuplicate =
            error.code === "USER_ALREADY_EXISTS" ||
            error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL";
          setStatusMessage({
            tone: "error",
            text: isDuplicate
              ? "Já existe uma conta cadastrada com este e-mail."
              : "Não foi possível criar sua conta. Confira os dados e tente novamente.",
          });
          return;
        }

        toast.success("Conta criada com sucesso!");
        router.replace(nextPath);
        router.refresh();
      } catch {
        setStatusMessage({
          tone: "error",
          text: "Não foi possível criar sua conta. Tente novamente.",
        });
      } finally {
        setBusy(false);
      }
      return;
    }

    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      const errors: FieldErrors = {
        email: flat.email?.[0],
        password: flat.password?.[0],
      };
      setFieldErrors(errors);
      focusFirstInvalid(errors);
      return;
    }

    setFieldErrors({});
    setBusy(true);
    try {
      const { error } = await signIn.email({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error) {
        setStatusMessage({
          tone: "error",
          text: "E-mail ou senha inválidos. Confira seus dados e tente novamente.",
        });
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setStatusMessage({
        tone: "error",
        text: "Não foi possível entrar. Tente novamente.",
      });
    } finally {
      setBusy(false);
    }
  }

  const heading =
    mode === "signup"
      ? "Crie sua conta"
      : mode === "reset"
        ? "Recuperar senha"
        : "Bem-vinda de volta";

  const submitLabel = busy
    ? "Aguarde…"
    : mode === "signup"
      ? "Criar conta"
      : mode === "reset"
        ? "Enviar link de recuperação"
        : "Entrar";

  return (
    <main className="relative flex min-h-screen flex-col justify-center bg-background px-5 py-12 text-foreground">
      <div className="absolute top-4 right-4">
        <ColorSchemeToggle />
      </div>

      <div className="mx-auto w-full max-w-sm">
        <div className="mb-8 text-center">
          <Flower2
            className="mx-auto mb-4 size-10 text-primary"
            aria-hidden="true"
          />
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-primary">
            Um espaço só seu
          </p>
          <h1 className="font-display text-5xl italic">Meu planner</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Seus sonhos, um dia de cada vez.
          </p>
        </div>

        <Panel>
          <h2 id="auth-heading" className="mb-5 text-2xl italic">
            {heading}
          </h2>

          <form
            onSubmit={handleSubmit}
            aria-labelledby="auth-heading"
            noValidate
            className="space-y-4"
          >
            {mode === "signup" ? (
              <div className="space-y-1.5">
                <Label htmlFor="auth-name">
                  Nome <span aria-hidden="true">*</span>
                </Label>
                <Input
                  ref={nameRef}
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  required
                  value={name}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={
                    fieldErrors.name ? "auth-name-error" : undefined
                  }
                  className="h-11 text-base sm:text-sm"
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) {
                      setFieldErrors((prev) => ({ ...prev, name: undefined }));
                    }
                  }}
                />
                {fieldErrors.name ? (
                  <p id="auth-name-error" className="text-xs text-destructive">
                    {fieldErrors.name}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="auth-email">
                E-mail <span aria-hidden="true">*</span>
              </Label>
              <Input
                ref={emailRef}
                id="auth-email"
                name="email"
                type="email"
                autoComplete={mode === "signup" ? "email" : "username"}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint={mode === "reset" ? "done" : "next"}
                required
                value={email}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? "auth-email-error" : undefined
                }
                className="h-11 text-base sm:text-sm"
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
              />
              {fieldErrors.email ? (
                <p id="auth-email-error" className="text-xs text-destructive">
                  {fieldErrors.email}
                </p>
              ) : null}
            </div>

            {mode !== "reset" ? (
              <div className="space-y-1.5">
                <Label htmlFor="auth-password">
                  Senha <span aria-hidden="true">*</span>
                </Label>
                <div className="relative">
                  <Input
                    ref={passwordRef}
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    minLength={6}
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                    enterKeyHint="done"
                    required
                    value={password}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password
                        ? "auth-password-error auth-password-hint"
                        : "auth-password-hint"
                    }
                    className="h-11 pr-11 text-base sm:text-sm"
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          password: undefined,
                        }));
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-full text-muted-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
                {mode === "signup" ? (
                  <p
                    id="auth-password-hint"
                    className="text-xs text-muted-foreground"
                  >
                    Mínimo de 6 caracteres.
                  </p>
                ) : (
                  <span id="auth-password-hint" className="sr-only">
                    Mínimo de 6 caracteres.
                  </span>
                )}
                {fieldErrors.password ? (
                  <p
                    id="auth-password-error"
                    className="text-xs text-destructive"
                  >
                    {fieldErrors.password}
                  </p>
                ) : null}
              </div>
            ) : null}

            <Button
              type="submit"
              disabled={busy}
              size="lg"
              className="h-11 w-full rounded-full text-sm font-semibold"
            >
              {submitLabel}
            </Button>
          </form>

          {statusMessage ? (
            <p
              role="status"
              aria-live="polite"
              className={
                statusMessage.tone === "error"
                  ? "mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
                  : "mt-4 rounded-xl border border-primary/25 bg-secondary px-3.5 py-2.5 text-sm text-secondary-foreground"
              }
            >
              {statusMessage.text}
            </p>
          ) : null}

          {mode === "login" ? (
            <div className="mt-2">
              <Button
                type="button"
                variant="link"
                className="px-0 text-sm"
                onClick={() => switchMode("reset")}
              >
                Esqueci minha senha
              </Button>
            </div>
          ) : null}

          {googleAuthEnabled && mode !== "reset" ? (
            <div className="mt-5 space-y-3 border-t pt-5">
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={busy}
                onClick={handleGoogleSignIn}
                className="h-11 w-full rounded-full font-semibold"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-4 shrink-0"
                >
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                Continuar com Google
              </Button>
            </div>
          ) : null}

          <div className="mt-4 border-t pt-4 text-center">
            <Button
              type="button"
              variant="link"
              className="w-full text-sm"
              onClick={() => switchMode(mode === "login" ? "signup" : "login")}
            >
              {mode === "login"
                ? "Ainda não tem conta? Cadastre-se"
                : "Já tem conta? Entrar"}
            </Button>
          </div>
        </Panel>
      </div>
    </main>
  );
}
