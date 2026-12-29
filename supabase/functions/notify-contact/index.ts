// Optional Supabase Edge Function: emails every "Know Me More" form submission
// directly to bhavakanth1047@gmail.com using Resend (https://resend.com).
//
// Deploy with:
//   supabase secrets set RESEND_API_KEY=re_xxxxxxxxx
//   supabase functions deploy notify-contact --no-verify-jwt

const RECIPIENT_EMAIL = "bhavakanth1047@gmail.com";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface InquiryPayload {
  name?: string;
  email?: string;
  phone?: string;
  record?: {
    name?: string;
    email?: string;
    phone?: string;
  };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get("RESEND_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ ok: false, error: "RESEND_API_KEY is not set" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const body = (await req.json()) as InquiryPayload;
    const name = (body.record?.name ?? body.name ?? "").trim();
    const email = (body.record?.email ?? body.email ?? "").trim();
    const phone = (body.record?.phone ?? body.phone ?? "").trim();

    if (!name || !email || !phone) {
      return new Response(
        JSON.stringify({ ok: false, error: "Missing required contact fields" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Bhavan Portfolio <onboarding@resend.dev>",
        to: [RECIPIENT_EMAIL],
        reply_to: email,
        subject: `New "Know Me More" lead — ${name}`,
        html: `
          <div style="font-family:Inter,system-ui,sans-serif;background:#0a0b12;color:#f5f5f7;padding:28px;border-radius:16px;">
            <h2 style="margin:0 0 16px;color:#ff2e55;">New Portfolio Connection</h2>
            <p style="margin:6px 0;"><strong>Name:</strong> ${escapeHtml(name)}</p>
            <p style="margin:6px 0;"><strong>E-mail:</strong> ${escapeHtml(email)}</p>
            <p style="margin:6px 0;"><strong>Mobile:</strong> ${escapeHtml(phone)}</p>
          </div>
        `,
      }),
    });

    if (!resendResponse.ok) {
      const detail = await resendResponse.text();
      return new Response(JSON.stringify({ ok: false, error: detail }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
