import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw new Error(`Unable to verify your session: ${error.message}`);
  }

  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user?.email) redirect("/login");
  return user;
}
