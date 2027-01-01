import { useEffect, useState } from "react";
import { removeRoster } from "@/lib/roster/store";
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
  // The roster lives in this browser, so the next person to sign in here must not see it.
  removeRoster();
  await supabase().auth.signOut({ scope: "local" });
}
