"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.replace(Cookies.get("authToken") ? "/dashboard" : "/auth");
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <span className="text-slate-500 text-lg font-medium animate-pulse">
        Loading...
      </span>
    </div>
  );
}
