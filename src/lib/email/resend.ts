import { Resend } from "resend";

let cachedClient: Resend | null = null;

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  if (!cachedClient) {
    cachedClient = new Resend(apiKey);
  }
  return cachedClient;
}

function getFromAddress(): string {
  return (
    process.env.RESEND_FROM_EMAIL ||
    "Learn With Marchinery <onboarding@resend.dev>"
  );
}

export interface LearnLabEnrollmentEmailParams {
  to: string;
  fullName: string;
  bundleTitle: string;
  courseCount: number;
  registrationId: string;
}

/**
 * Sends a LearnLab bundle enrollment confirmation email via Resend.
 * Never throws so enrollment is never blocked by email delivery issues.
 */
export async function sendLearnLabEnrollmentEmail({
  to,
  fullName,
  bundleTitle,
  courseCount,
  registrationId,
}: LearnLabEnrollmentEmailParams) {
  const resend = getResendClient();
  if (!resend || !to.trim()) {
    return { data: null, error: null };
  }

  const safeName = fullName.trim() || "Student";
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://learn-with-marchinery-77bx.vercel.app";

  try {
    const { data, error } = await resend.emails.send({
      from: getFromAddress(),
      to: [to.trim()],
      subject: `Welcome to ${bundleTitle} — Learn With Marchinery`,
      headers: {
        "X-Entity-Ref-ID": registrationId,
      },
      html: `
        <div style="background-color:#F6F7FB;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F1115;">
          <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E7EB;border-radius:16px;overflow:hidden;">
            <div style="background:#071952;padding:24px 28px;text-align:center;">
              <p style="margin:0;font-size:19px;font-weight:800;color:#FFFFFF;">Learn With Marchinery</p>
              <p style="margin:6px 0 0;font-size:12px;color:rgba(255,255,255,0.78);">LearnLab Cohort Confirmation</p>
            </div>
            <div style="padding:28px;">
              <h1 style="margin:0 0 12px;font-size:22px;font-weight:800;color:#071952;">You're enrolled, ${safeName}!</h1>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#374151;">
                Your payment has been received and your <strong>${bundleTitle}</strong> workspace (${courseCount} course${courseCount === 1 ? "" : "s"}) is now unlocked.
              </p>
              <a href="${siteUrl}/learnlab" style="display:inline-block;background:#1D4ED8;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:10px;">
                Open LearnLab Workspace
              </a>
            </div>
            <div style="padding:16px 28px;border-top:1px solid #E5E7EB;text-align:center;font-size:12px;color:#6B7280;">
              Learn With Marchinery &middot; Engineering, Mathematics &amp; Science Tutorials
            </div>
          </div>
        </div>
      `,
    }, {
      idempotencyKey: `learnlab-enroll/${registrationId}`,
    });

    if (error) {
      console.error("[resend] LearnLab enrollment email error:", error);
      return { data: null, error };
    }

    console.log("[resend] LearnLab enrollment email sent:", data?.id);
    return { data, error: null };
  } catch (err) {
    console.error("[resend] Unexpected email error:", err);
    return { data: null, error: err };
  }
}
