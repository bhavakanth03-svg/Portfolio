import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabasePublishableKey
);

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) {
    client = createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return client;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  normalized?: string;
}

const OBVIOUS_FAKE_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "fake.com",
  "email.com",
  "mailinator.com",
  "tempmail.com",
  "10minutemail.com",
]);

const OBVIOUS_FAKE_PHONES = new Set([
  "0123456789",
  "1234567890",
  "9876543210",
  "1234512345",
  "9876598765",
  "0000000000",
]);

export function validateName(raw: string): ValidationResult {
  const value = raw.trim().replace(/\s+/g, " ");
  if (value.length < 2) {
    return { valid: false, error: "Please enter your name (at least 2 characters)." };
  }
  if (value.length > 120) {
    return { valid: false, error: "Name must be 120 characters or fewer." };
  }
  return { valid: true, normalized: value };
}

export function validateEmail(raw: string): ValidationResult {
  const value = raw.trim().toLowerCase();
  if (!value) {
    return { valid: false, error: "Please enter your e-mail address." };
  }
  if (value.length > 254 || /\s/.test(value)) {
    return { valid: false, error: "Please enter a valid e-mail without spaces." };
  }
  // Strict practical email regex: no leading/trailing/consecutive dots, real TLD >= 2 letters
  const emailRegex =
    /^(?!.*\.\.)[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,24}$/;
  if (!emailRegex.test(value)) {
    return {
      valid: false,
      error: "Enter a valid e-mail address (e.g. name@gmail.com).",
    };
  }
  const domain = value.split("@")[1] ?? "";
  if (OBVIOUS_FAKE_DOMAINS.has(domain)) {
    return {
      valid: false,
      error: "Please use your real e-mail address so I can reply.",
    };
  }
  return { valid: true, normalized: value };
}

export function validatePhone(raw: string): ValidationResult {
  const value = raw.trim();
  if (!value) {
    return { valid: false, error: "Please enter your mobile number." };
  }
  // Only allow digits, optional leading +, spaces, hyphens, parentheses
  if (!/^\+?[\d\s()-]+$/.test(value)) {
    return {
      valid: false,
      error: "Mobile number can only contain digits (and optional + country code).",
    };
  }

  const digits = value.replace(/\D/g, "");
  const hasPlus = value.startsWith("+");

  // Detect Indian numbers: plain 10 digits, 0-prefixed 11 digits, or +91/91 + 10 digits
  const isIndiaPrefixed =
    (digits.length === 12 && digits.startsWith("91")) ||
    (digits.length === 11 && digits.startsWith("0") && !hasPlus);

  if (!hasPlus && digits.length === 10) {
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return {
        valid: false,
        error: "Enter a valid 10-digit Indian mobile number (starts with 6–9) or add +country code.",
      };
    }
    if (/^(\d)\1{9}$/.test(digits) || OBVIOUS_FAKE_PHONES.has(digits)) {
      return { valid: false, error: "Please enter a real active mobile number." };
    }
    return {
      valid: true,
      normalized: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`,
    };
  }

  if (isIndiaPrefixed) {
    const local10 = digits.slice(-10);
    if (!/^[6-9]\d{9}$/.test(local10)) {
      return {
        valid: false,
        error: "Enter a valid 10-digit Indian mobile number starting with 6–9.",
      };
    }
    if (/^(\d)\1{9}$/.test(local10) || OBVIOUS_FAKE_PHONES.has(local10)) {
      return { valid: false, error: "Please enter a real active mobile number." };
    }
    return {
      valid: true,
      normalized: `+91 ${local10.slice(0, 5)} ${local10.slice(5)}`,
    };
  }

  // International E.164 check (requires leading + when not a plain 10-digit Indian mobile)
  if (hasPlus && digits.length >= 8 && digits.length <= 15) {
    if (/^(\d)\1+$/.test(digits)) {
      return { valid: false, error: "Please enter a real active mobile number." };
    }
    return { valid: true, normalized: `+${digits}` };
  }

  return {
    valid: false,
    error: "Enter a valid 10-digit mobile number or international format (+CC number).",
  };
}

export interface ContactSubmissionInput {
  name: string;
  email: string;
  phone: string;
}

export interface SubmitContactResult {
  ok: boolean;
  error?: string;
  tableMissing?: boolean;
}

export async function submitContactInquiry(
  payload: ContactSubmissionInput
): Promise<SubmitContactResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error: "Supabase environment variables are not configured yet.",
    };
  }

  const nameCheck = validateName(payload.name);
  if (!nameCheck.valid || !nameCheck.normalized) {
    return { ok: false, error: nameCheck.error };
  }
  const emailCheck = validateEmail(payload.email);
  if (!emailCheck.valid || !emailCheck.normalized) {
    return { ok: false, error: emailCheck.error };
  }
  const phoneCheck = validatePhone(payload.phone);
  if (!phoneCheck.valid || !phoneCheck.normalized) {
    return { ok: false, error: phoneCheck.error };
  }

  const clean = {
    name: nameCheck.normalized,
    email: emailCheck.normalized,
    phone: phoneCheck.normalized,
  };

  const { error } = await supabase.from("contact_submissions").insert([clean]);

  if (error) {
    const msg = error.message || "Could not save your details right now.";
    const tableMissing =
      error.code === "42P01" ||
      error.code === "PGRST205" ||
      msg.toLowerCase().includes("could not find the table");
    return { ok: false, error: msg, tableMissing };
  }

  // Optional: fire the email-notification Edge Function if deployed.
  // Failing silently here ensures the saved DB submission still succeeds cleanly.
  void supabase.functions
    .invoke("notify-contact", { body: clean })
    .catch(() => {});

  return { ok: true };
}
