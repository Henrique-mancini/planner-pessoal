"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Flower2 } from "lucide-react";
import { toast } from "sonner";
import { ColorSchemeToggle } from "@/components/planner/color-scheme-toggle";
import { Panel } from "@/components/planner/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPassword } from "@/lib/auth-client";
import { resetPasswordSchema } from "@/lib/validators/auth";

interface ResetPasswordFormProps {
  token: string | null;
  tokenError: string | null;
}

type FieldErrors = Partial<Record<"password" | "confirmPassword", string>>;

export function ResetPasswordForm({
  token,
  tokenError,
}: ResetPasswordFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  const hasValidToken = Boolean(token) && !tokenError;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !token) return;

    setErrorMessage(null);
    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      const errors: FieldErrors = {
        password: flat.password?.[0],
        confirmPassword: flat.confirmPassword?.[0],
      };
      setFieldErrors(errors);
      if (errors.password) passwordRef.current?.focus();
      else if (errors.confirmPassword) confirmRef.current?.focus();
      return;
    }

    setFieldErrors({});
    setBusy(true);
    try {
      const { error } = await resetPassword({
        newPassword: parsed.data.password,
        token,
      });

      if (error) {
        setErrorMessage(
          "Este link expirou ou já foi utilizado. Solicite uma nova recuperação de senha.",
        );
        return;
      }

      toast.success("Senha atualizada com sucesso! Agora você já pode entrar.");
      router.replace("/auth");
    } catch {
      setErrorMessage(
        "Não foi possível atualizar sua senha agora. Tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  }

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
          <h1 className="font-display text-4xl italic">Nova senha</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Escolha uma nova senha para acessar seu planner.
          </p>
        </div>

        <Panel>
          {!hasValidToken ? (
            <div className="space-y-4">
              <p
                role="status"
                className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
              >
                Link de redefinição inválido ou expirado. Volte para a tela de
                entrada e solicite um novo link.
              </p>
              <Link
                href="/auth"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Voltar para entrar
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="reset-password">
                  Nova senha <span aria-hidden="true">*</span>
                </Label>
                <div className="relative">
                  <Input
                    ref={passwordRef}
                    id="reset-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    minLength={6}
                    autoComplete="new-password"
                    enterKeyHint="next"
                    required
                    value={password}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password
                        ? "reset-password-error reset-password-hint"
                        : "reset-password-hint"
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
                <p
                  id="reset-password-hint"
                  className="text-xs text-muted-foreground"
                >
                  Mínimo de 6 caracteres.
                </p>
                {fieldErrors.password ? (
                  <p
                    id="reset-password-error"
                    className="text-xs text-destructive"
                  >
                    {fieldErrors.password}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reset-confirm-password">
                  Confirmar nova senha <span aria-hidden="true">*</span>
                </Label>
                <Input
                  ref={confirmRef}
                  id="reset-confirm-password"
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  minLength={6}
                  autoComplete="new-password"
                  enterKeyHint="done"
                  required
                  value={confirmPassword}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={
                    fieldErrors.confirmPassword
                      ? "reset-confirm-error"
                      : undefined
                  }
                  className="h-11 text-base sm:text-sm"
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        confirmPassword: undefined,
                      }));
                    }
                  }}
                />
                {fieldErrors.confirmPassword ? (
                  <p
                    id="reset-confirm-error"
                    className="text-xs text-destructive"
                  >
                    {fieldErrors.confirmPassword}
                  </p>
                ) : null}
              </div>

              <Button
                type="submit"
                disabled={busy}
                size="lg"
                className="h-11 w-full rounded-full text-sm font-semibold"
              >
                {busy ? "Salvando…" : "Salvar nova senha"}
              </Button>

              {errorMessage ? (
                <p
                  role="status"
                  aria-live="polite"
                  className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
                >
                  {errorMessage}
                </p>
              ) : null}

              <div className="pt-2 text-center">
                <Link
                  href="/auth"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  Voltar para entrar
                </Link>
              </div>
            </form>
          )}
        </Panel>
      </div>
    </main>
  );
}
