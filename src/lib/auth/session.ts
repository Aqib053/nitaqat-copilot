import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { configured } from "@/lib/supabase/config";
import { profileOf, type Profile } from "./auth";

/** The signed-in user's details for display. Pages are protected in proxy.ts, not here. */
export function useProfile(): Profile | null {
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (!configured) return;
    const { data } = supabase().auth.onAuthStateChange((_event, session) =>
      setProfile(session ? profileOf(session.user) : null),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  return profile;
}

export async function signOut() {
  await supabase().auth.signOut({ scope: "local" });
}
