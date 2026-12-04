// Phase 3 of the canvas: the finished site in a browser frame. The HTML is
// shown in a sandboxed iframe with scripts but never the app's origin.
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";

// Links inside the preview stay inside it: anchors scroll, the rest is ignored
// rather than loading another page in the frame.
const GUARD = `<script>(function(){document.addEventListener("click",function(e){var a=e.target&&e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href")||"";if(h.charAt(0)!=="#")e.preventDefault()},true);document.addEventListener("submit",function(e){e.preventDefault()},true)})();</script>`;

export function guarded(html) {
  const s = String(html || "");
  const at = s.toLowerCase().lastIndexOf("</body>");
  return at === -1 ? s + GUARD : s.slice(0, at) + GUARD + s.slice(at);
}

function useBox(ref) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () => setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
    read();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return box;
}

export default function SitePreview({ html, url, rev, device, title, reduced }) {
  const boxRef = useRef(null);
  const { w, h } = useBox(boxRef);
  const srcDoc = useMemo(() => (html ? guarded(html) : ""), [html]);
  const src = !html && url ? `${url}${url.includes("?") ? "&" : "?"}v=${rev}` : undefined;
  const mobile = device === "mobile" || (w > 0 && w < 560);
  const vw = mobile ? 390 : 1280;
  const pad = mobile ? 7 : 0;
  const frameH = Math.max(0, h - pad * 2);
  const scale = w ? Math.min(1, (mobile ? Math.min(w, 390) : w) / vw) : 0;

  return (
    <div ref={boxRef} className="relative h-full w-full">
      {scale > 0 && h > 0 && (html || src) && (
        <motion.div key={`${device}-${rev}`}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className={`mx-auto overflow-hidden bg-white ${mobile && w >= 560 ? "rounded-[30px] shadow-[0_0_0_7px_#151518,0_0_0_8px_rgba(255,255,255,0.14),0_40px_90px_-30px_rgba(0,0,0,0.9)]" : "rounded-[12px]"}`}
          style={{ width: Math.floor(vw * scale), height: frameH, marginTop: pad }}>
          <iframe title={title} sandbox="allow-scripts" srcDoc={srcDoc || undefined} src={src}
            style={{ width: vw, height: frameH / scale, transform: `scale(${scale})`, transformOrigin: "0 0", border: 0, display: "block", background: "#fff" }} />
        </motion.div>
      )}
    </div>
  );
}
