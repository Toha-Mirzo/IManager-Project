"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrigin } from "@/lib/origin";

function back(path: string, params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  redirect(`${path}?${qs}`);
}

function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") ? n : "/today";
}

export async function signUp(formData: FormData) {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!fullName || !email || password.length < 8) {
    back("/signup", { error: "Please enter your name, email and a password of at least 8 characters." });
  }
  const supabase = await createClient();
  const origin = await getOrigin();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName }, emailRedirectTo: `${origin}/auth/confirm?next=/onboarding` },
  });
  if (error) back("/signup", { error: error.message });
  if (data.session) redirect("/onboarding");
  back("/login", { message: "Check your email and click the link to confirm your account, then log in." });
}

export async function logIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) back("/login", { error: error.message, next });
  redirect(next);
}

export async function sendReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) back("/forgot-password", { error: "Enter your email." });
  const supabase = await createClient();
  const origin = await getOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
  });
  if (error) back("/forgot-password", { error: error.message });
  back("/forgot-password", { message: "If that email has an account, a reset link is on its way." });
}

export async function updatePassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) back("/reset-password", { error: "Use at least 8 characters." });
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) back("/reset-password", { error: error.message });
  redirect("/today");
}
