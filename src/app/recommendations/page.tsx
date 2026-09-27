"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RecommendationsPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/running");
  }, [router]);

  return (
    <div className="p-12 text-center text-gray-400">
      Redirecting to Running Analytics...
    </div>
  );
}
