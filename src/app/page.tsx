"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { Login03 } from "./components/login-03";
import { BrandMark } from "./components/brand-mark";

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user: currentUser } }) => {
      setUser(currentUser ?? null);
      setAuthReady(true);
      if (currentUser) {
        router.replace("/messages");
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        router.replace("/messages");
      }
    });

    return () => subscription.unsubscribe();
  }, [router]);

  if (!authReady || user) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-canvas">
        <div className="animate-pulse">
          <BrandMark size="lg" />
        </div>
      </div>
    );
  }

  return <Login03 />;
}
