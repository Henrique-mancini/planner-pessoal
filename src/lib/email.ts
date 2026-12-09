import { getEmailConfig } from "@/lib/env";

interface ResetPasswordEmailInput {
  to: string;
  userName?: string | null;
  resetUrl: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendPasswordResetEmail({
  to,
  userName,
  resetUrl,
}: ResetPasswordEmailInput): Promise<void> {
  const { apiKey, from } = getEmailConfig();

  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        'RESEND_API_KEY não configurada em produção para envio de e-mail de recuperação de senha.',
      );
    }

    // Fallback seguro em desenvolvimento para testar o fluxo sem serviço externo
    console.info(
      `\n[email:dev] Link de redefinição de senha para ${to}:\n${resetUrl}\n`,
    );
    return;
  }

  const greeting = userName?.trim()
    ? `Olá, ${escapeHtml(userName.trim())}!`
    : "Olá!";
  const safeUrl = escapeHtml(resetUrl);

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Redefina a senha do seu Meu planner",
      text: `${greeting}\n\nRecebemos um pedido para redefinir sua senha no Meu planner.\nAcesse o link abaixo para criar uma nova senha:\n\n${resetUrl}\n\nSe você não solicitou essa alteração, pode ignorar este e-mail.`,
      html: `
        <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #3d2430;">
          <h1 style="font-size: 24px; margin-bottom: 12px;">Meu planner</h1>
          <p style="line-height: 1.6;">${greeting}</p>
          <p style="line-height: 1.6;">Recebemos um pedido para redefinir a sua senha. Clique no botão abaixo para escolher uma nova senha:</p>
          <p style="margin: 24px 0;">
            <a href="${safeUrl}" style="display: inline-block; background: #c95b84; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 999px; font-weight: 600;">
              Criar nova senha
            </a>
          </p>
          <p style="font-size: 13px; color: #6e5360; line-height: 1.5;">
            Se você não solicitou essa alteração, pode ignorar este e-mail com segurança.
          </p>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Falha ao enviar e-mail de redefinição via Resend (HTTP ${response.status}): ${body}`,
    );
  }
}
