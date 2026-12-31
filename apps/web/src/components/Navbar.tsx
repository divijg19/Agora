"use client";

import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { urls } from "@/lib/endpoints";

export function Navbar() {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = scrollY.getPrevious();
    if (previous && latest > previous && latest > 150) {
      setHidden(true);
    } else {
      setHidden(false);
    }
  });

  return (
    <motion.nav
      variants={{
        visible: { y: 0 },
        hidden: { y: "-150%" },
      }}
      onFocusCapture={() => setHidden(false)}
      animate={hidden ? "hidden" : "visible"}
      transition={{ duration: 0.35, ease: "easeInOut" }}
      className="fixed top-6 left-1/2 -translate-x-1/2 w-[90%] max-w-4xl z-50 flex items-center justify-between px-3 sm:px-8 py-2 sm:py-4 rounded-full bg-black/60 backdrop-blur-md border border-white/10 shadow-[0_0_30px_rgba(0,0,0,0.5)]"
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
    </motion.nav>
  );
}
