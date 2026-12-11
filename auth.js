const config = globalThis.CAMPUS_HELPDESK_CONFIG || {};

let client = null;

export async function getSupabaseClient() {
  if (client) return client;
  if (!config.supabaseUrl || !config.supabasePublishableKey) {
    throw new Error("Supabase configuration is missing.");
  }
  const module = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  client = module.createClient(config.supabaseUrl, config.supabasePublishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return client;
}

async function getClient() {
  return getSupabaseClient();
}

export async function getProfile() {
  const supabase = await getClient();
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  const session = sessionData.session;
  if (!session?.user) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("id, role, enrollment_number, display_name, college_email, department_id")
    .eq("id", session.user.id)
    .maybeSingle();
  if (error) throw error;
  if (!session.user.email_confirmed_at) throw new Error("Confirm your college email before signing in.");
  return data;
}

export async function signIn({ enrollmentNumber, email, password }) {
  const supabase = await getClient();
  let loginEmail = String(email || "").trim().toLowerCase();

  if (!loginEmail && enrollmentNumber) {
    const { data, error } = await supabase.rpc("resolve_student_login_email", {
      p_enrollment_number: String(enrollmentNumber).trim(),
    });
    if (error) throw error;
    loginEmail = data?.[0]?.college_email || "";
  }

  if (!loginEmail || !password) throw new Error("Enter valid login details.");
  const { data, error } = await supabase.auth.signInWithPassword({
    email: loginEmail,
    password,
  });
  if (error) {
    await supabase.rpc("log_auth_event", { p_event_type: "login_failed", p_metadata: {} }).catch(() => {});
    throw new Error("Invalid login details.");
  }
  await supabase.rpc("log_auth_event", { p_event_type: "login_success", p_metadata: {} }).catch(() => {});
  return data;
}

export async function signUpStudent({ displayName, enrollmentNumber, email, password }) {
  const supabase = await getClient();
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!displayName?.trim() || !enrollmentNumber?.trim() || !normalizedEmail || password.length < 12) {
    throw new Error("Enter a name, enrollment number, college email, and a password of at least 12 characters.");
  }
  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      data: {
        display_name: displayName.trim(),
        enrollment_number: enrollmentNumber.trim(),
      },
    },
  });
  if (error) throw new Error("Registration could not be completed.");
  return data;
}

export async function requestPasswordReset(email) {
  const supabase = await getClient();
  const redirectTo = `${globalThis.location?.origin || ""}/?reset_password=1`;
  try {
    await supabase.auth.resetPasswordForEmail(String(email || "").trim().toLowerCase(), { redirectTo });
    await supabase.rpc("log_auth_event", { p_event_type: "reset_requested", p_metadata: {} }).catch(() => {});
  } catch {
    // Supabase may suppress or defer delivery; keep the response generic.
  }
  return;
}

export async function updatePassword(password) {
  if (typeof password !== "string" || password.length < 12) {
    throw new Error("Password must contain at least 12 characters.");
  }
  const supabase = await getClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
  await supabase.rpc("log_auth_event", { p_event_type: "password_changed", p_metadata: {} }).catch(() => {});
  await supabase.auth.signOut({ scope: "global" });
}

export async function signOut() {
  const supabase = await getClient();
  await supabase.rpc("log_auth_event", { p_event_type: "logout", p_metadata: {} }).catch(() => {});
  const { error } = await supabase.auth.signOut({ scope: "global" });
  if (error) throw error;
}

export function hasSupabaseConfig() {
  return Boolean(config.supabaseUrl && config.supabasePublishableKey);
}
