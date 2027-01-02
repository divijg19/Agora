"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { urls } from "@/lib/endpoints";

export function Navbar() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let previous = window.scrollY;
    function onScroll() {
      const current = window.scrollY;
      if (current !== previous) setHidden(current > 150 && current > previous);
      previous = current;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      data-hidden={hidden}
      className="motion-safe:transition-transform duration-350 ease-in-out data-[hidden=true]:not-focus-within:-translate-y-[150%] fixed top-6 left-1/2 -translate-x-1/2 w-[90%] max-w-4xl z-50 flex items-center justify-between px-3 sm:px-8 py-2 sm:py-4 rounded-full bg-black/60 backdrop-blur-md border border-white/10 shadow-[0_0_30px_rgba(0,0,0,0.5)]"
    >
      <div className="font-black italic text-lg sm:text-2xl tracking-tighter">
        AGORA
      </div>
      <div className="flex items-center gap-2 md:gap-8 text-sm font-mono tracking-widest text-gray-300">
        <Link
          href="#features"
          className="hidden sm:block hover:text-white transition-colors"
        >
          FEATURES
        </Link>
        <Link
          href="#roster"
          className="hidden sm:block hover:text-white transition-colors"
        >
          ROSTER
        </Link>
        <a
          href={urls.arena}
          className="px-2 sm:px-6 py-3 text-center bg-white text-black font-bold hover:bg-agora-red hover:text-white transition-colors rounded-full"
        >
          ENTER ARENA
        </a>
      </div>
    </nav>
  );
}
