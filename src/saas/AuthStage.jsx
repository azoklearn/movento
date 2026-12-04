// The sign-up and sign-in screens' stage: the night sky, the logo, a glassy
// card on the left and the Earth on the right. On a phone the card comes
// first and the planet rises below it.
import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { MoventoLogo } from "../brand.jsx";
import { Globe, Starfield, preloadEarth } from "./space.jsx";

const EASE = [0.22, 1, 0.36, 1];

export const blueButton = "group inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#5cb0ff,#2f7cf6)] px-6 text-[15.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_18px_44px_-16px_rgba(77,163,255,0.85)] transition duration-200 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60";

export default function AuthStage({ children, globe = {} }) {
  useEffect(() => { preloadEarth(); }, []);
  return (
    <main className="relative isolate min-h-[100dvh] overflow-hidden bg-black font-sans text-white antialiased">
      <Starfield />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_78%_50%,rgba(40,90,200,0.10),transparent_70%)]" />
      <header className="absolute left-0 top-0 z-20 px-5 py-5 sm:px-8 sm:py-7">
        <a href="/" aria-label="movento, accueil" className="flex items-center text-white"><MoventoLogo className="h-[22px] w-auto text-white" /></a>
      </header>

      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-[1480px] flex-col lg:grid lg:grid-cols-2">
        <div className="relative z-10 flex items-center justify-center px-4 pb-2 pt-[76px] sm:px-8 lg:py-24 lg:pl-10 lg:pr-4 xl:pl-16">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}
            className="w-full max-w-[470px] rounded-[28px] bg-[linear-gradient(160deg,rgba(255,255,255,0.065),rgba(255,255,255,0.02)_55%)] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.11),0_40px_120px_-40px_rgba(0,0,0,0.95)] backdrop-blur-xl sm:p-9">
            {children}
          </motion.div>
        </div>

        {/* the planet: a half-risen globe under the card on a phone, the whole right half on a large screen */}
        <div className="relative -mt-6 h-[66vw] max-h-[380px] flex-none overflow-hidden [mask-image:linear-gradient(180deg,#000_70%,transparent)] lg:mt-0 lg:h-auto lg:max-h-none lg:overflow-visible lg:[mask-image:none]">
          <div className="absolute left-1/2 top-0 aspect-square w-[122vw] max-w-[700px] -translate-x-1/2 lg:left-[48%] lg:top-1/2 lg:w-[min(60vw,108vh)] lg:max-w-none lg:-translate-y-1/2">
            <Globe {...globe} />
          </div>
        </div>
      </div>
    </main>
  );
}
