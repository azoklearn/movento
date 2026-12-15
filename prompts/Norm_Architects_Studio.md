## Norm Architects Studio Prompt

Create a Norm Architects studio landing page with a Copenhagen minimalism aesthetic. Single-page, contact-heavy hero with a full-screen background video.

Use React + Vite + Tailwind CSS + lucide-react.

Fonts:

Import from Google Fonts: Inter weights 300/400/500/600/700 and Instrument Serif weights 400 with normal and italic styles

Primary font: 'Inter', sans-serif

Global CSS:

Replace src/index.css:

```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap');
@import "tailwindcss";

* {
  font-family: 'Inter', sans-serif;
}
```

Tailwind Version:

If using Tailwind v3, replace:

```css
@import "tailwindcss";
```

with:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

Video Background:

Use the following video URL:

https://videos.pexels.com/video-files/10391045/10391045-hd_1920_1080_30fps.mp4

Define as:

```js
const VIDEO_URL = "https://videos.pexels.com/video-files/10391045/10391045-hd_1920_1080_30fps.mp4";
```

Services:

Define the following service options:

Residential
Commercial
Interior
Furniture
Retail
Cultural
Consulting
Other

Use:

```js
const SERVICES = ['Residential','Commercial','Interior','Furniture','Retail','Cultural','Consulting','Other'];
```

App:

Overwrite src/App.tsx.

Imports:

```js
import { useState, type FormEvent } from 'react';
import { Instagram, Linkedin, ArrowUpRight } from 'lucide-react';
```

State:

Create state for:

selected: string[]
name: string
email: string
message: string
sending: boolean
sent: boolean

Use:

```tsx
const [selected, setSelected] = useState<string[]>([]);
const [name, setName] = useState('');
const [email, setEmail] = useState('');
const [message, setMessage] = useState('');
const [sending, setSending] = useState(false);
const [sent, setSent] = useState(false);
```

App Structure:

Layout (one full-height screen, `min-h-[100svh]`, dark fallback `bg-[#0d120e]`, `overflow-hidden`):

- Background: the video fills the screen (`absolute inset-0`, `object-cover`, autoPlay muted loop playsInline). Over it, an overlay of `bg-black/35` plus a bottom gradient (`bg-gradient-to-b from-transparent via-transparent to-black/50`) so the headline and the card stay readable. All content sits above it (`relative z-10`).
- Nav (top, 56px high, `border-b border-white/10`, inset by the page padding, not full-bleed): left the logo "Norm Architects" in Instrument Serif 19px; center the links "WORK", "STUDIO", "CONTACT"; right the text links "INSTAGRAM", "LINKEDIN". Links are Inter 10.5px, uppercase, `tracking-[0.22em]`, `text-white/60`, hover white. Below 768px the center links are hidden; below 640px the two text links become Instagram / Linkedin lucide icons (17px, stroke 1.5, `text-white/70`).
- Hero copy (bottom-left): eyebrow "STUDIO · EST. MMXV", headline "We shape spaces<br>that hold <em>light</em>" in Instrument Serif 400 (about `text-6xl`, `text-5xl` on mobile, `text-7xl` on very wide screens, `leading-[0.96]`, `tracking-[-0.015em]`, "light" in italic), then the eyebrow "COPENHAGEN — WORLDWIDE". Eyebrows are 10px, uppercase, `tracking-[0.32em]`, `text-white/60`.
- Form card (bottom-right, about 440px wide, full width up to 520px under the copy below 1024px): `rounded-2xl border border-white/10 bg-black/30 backdrop-blur-xl`, padding 30px (24px on mobile). Contents in order: title "Start a project" (Instrument Serif 21px), subtitle "Tell us what you have in mind." (12.5px light, `text-white/55`), label "SCOPE" (9.5px uppercase, `tracking-[0.3em]`, `text-white/45`), the SERVICES as toggle chips (pill, `border-white/20`, 11.5px; selected chip = white background, dark text `#18201a`), Name + Email inputs side by side (stacked below 640px), a 2-row message textarea with placeholder "A little about the project, location, and timeline...", then a footer row: left "studio@norm-architects.com" (mailto link, 11px, `text-white/50`), right the submit button "SEND ENQUIRY ↗" (11px medium uppercase, `tracking-[0.22em]`, underline `border-b border-white/60`, ArrowUpRight icon 12px that nudges up-right on hover). Inputs are underline-only (`border-b border-white/15`, focus `border-white/55`, placeholder `text-white/45`, 16px on mobile so iOS does not zoom).
- Submit flow: on submit, prevent default; stop if name is empty or the email is not valid. Set `sending` → the button reads "SENDING…" and is disabled (`opacity-50`, `cursor-progress`); after 1200ms set `sending` false and `sent` true. When `sent`, the form stays in place but invisible (so the card keeps its height) and a success panel fades in over it: a small white dot, "Thank you, <first name>." (Instrument Serif 26px), "Your enquiry has reached the studio. We reply within a few working days.", and a "NEW ENQUIRY" button that clears all state and shows the form again.

Note: the global `* { font-family: 'Inter' }` rule also hits `<em>`, so the serif must be set on the `<em>` itself, not only on the `<h1>`.

```tsx
const SERIF = { fontFamily: "'Instrument Serif', serif" };
const LINK = 'text-[10.5px] uppercase tracking-[0.22em] text-white/60 transition-colors hover:text-white';
const FIELD = 'w-full border-b border-white/15 bg-transparent pt-2 pb-2.5 text-base font-light text-white outline-none transition-colors placeholder:text-white/45 focus:border-white/55 sm:text-[13.5px]';
const UNDERLINE_BTN = 'group inline-flex items-center gap-2 border-b border-white/60 pb-1.5 text-[11px] font-medium uppercase tracking-[0.22em] text-white transition-colors hover:border-white';

export default function App() {
  const [selected, setSelected] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const toggle = (s: string) =>
    setSelected((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return;
    setSending(true);
    setTimeout(() => {
      setSending(false);
      setSent(true);
    }, 1200);
  };

  const reset = () => {
    setSelected([]);
    setName('');
    setEmail('');
    setMessage('');
    setSent(false);
  };

  return (
    <main className="relative flex min-h-[100svh] flex-col overflow-hidden bg-[#0d120e] text-white">
      {/* Background video + overlay */}
      <div className="absolute inset-0" aria-hidden="true">
        <video src={VIDEO_URL} autoPlay muted loop playsInline className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-black/35" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/50" />
      </div>

      {/* Nav */}
      <header className="relative z-10 mx-5 flex h-14 items-center justify-between border-b border-white/10 sm:mx-10 md:grid md:grid-cols-[1fr_auto_1fr] lg:mx-14">
        <a href="#" style={SERIF} className="text-[19px] leading-none tracking-[-0.01em]">Norm Architects</a>
        <nav className="hidden items-center gap-9 md:flex">
          <a href="#work" className={LINK}>WORK</a>
          <a href="#studio" className={LINK}>STUDIO</a>
          <a href="#contact" className={LINK}>CONTACT</a>
        </nav>
        <div className="flex items-center justify-end gap-5">
          <a href="#" className={`${LINK} hidden sm:inline`}>INSTAGRAM</a>
          <a href="#" className={`${LINK} hidden sm:inline`}>LINKEDIN</a>
          <a href="#" aria-label="Instagram" className="text-white/70 hover:text-white sm:hidden"><Instagram size={17} strokeWidth={1.5} /></a>
          <a href="#" aria-label="LinkedIn" className="text-white/70 hover:text-white sm:hidden"><Linkedin size={17} strokeWidth={1.5} /></a>
        </div>
      </header>

      {/* Copy + form */}
      <div id="contact" className="relative z-10 flex flex-1 flex-col justify-end gap-8 px-5 pb-5 pt-[34vh] sm:px-10 sm:pt-24 lg:flex-row lg:items-end lg:justify-between lg:gap-10 lg:px-14 lg:pb-3 lg:pt-10">
        <section>
          <p className="text-[10px] uppercase tracking-[0.32em] text-white/60">STUDIO · EST. MMXV</p>
          <h1 style={SERIF} className="mt-5 text-5xl font-normal leading-[0.96] tracking-[-0.015em] lg:text-6xl 2xl:text-7xl">
            We shape spaces<br />that hold <em style={SERIF} className="italic">light</em>
          </h1>
          <p className="mt-6 text-[10px] uppercase tracking-[0.32em] text-white/60">COPENHAGEN — WORLDWIDE</p>
        </section>

        <form onSubmit={handleSubmit} noValidate className="relative w-full max-w-[520px] shrink-0 rounded-2xl border border-white/10 bg-black/30 p-6 backdrop-blur-xl sm:p-[30px] lg:w-[440px]">
          <div className={sent ? 'invisible' : ''}>
            <h2 style={SERIF} className="text-[21px] leading-tight">Start a project</h2>
            <p className="mt-2 text-[12.5px] font-light text-white/55">Tell us what you have in mind.</p>

            <p className="mt-6 text-[9.5px] uppercase tracking-[0.3em] text-white/45">SCOPE</p>
            <div className="mt-3 flex flex-wrap gap-x-[7px] gap-y-2">
              {SERVICES.map((s) => {
                const on = selected.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(s)}
                    className={`rounded-full border px-3 py-[5px] text-[11.5px] leading-tight transition-colors ${
                      on ? 'border-white bg-white text-[#18201a]' : 'border-white/20 text-white/80 hover:border-white/50 hover:text-white'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>

            <div className="mt-[22px] grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-5">
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" autoComplete="name" required className={FIELD} />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" required className={FIELD} />
            </div>
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="A little about the project, location, and timeline..."
              className={`${FIELD} mt-1.5 h-[52px] resize-none leading-snug sm:mt-5`}
            />

            <div className="mt-[26px] flex flex-col-reverse items-start gap-[18px] sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <a href="mailto:studio@norm-architects.com" className="text-[11px] text-white/50 transition-colors hover:text-white">studio@norm-architects.com</a>
              <button type="submit" disabled={sending} className={`${UNDERLINE_BTN} disabled:cursor-progress disabled:opacity-50`}>
                {sending ? 'SENDING…' : 'SEND ENQUIRY'}
                <ArrowUpRight size={12} strokeWidth={1.5} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>

          {sent && (
            <div aria-live="polite" className="absolute inset-0 flex flex-col items-start justify-center p-6 sm:p-[30px]">
              <span className="mb-[18px] h-3.5 w-3.5 rounded-full bg-white/90" />
              <h2 style={SERIF} className="text-[26px] leading-tight">
                Thank you{name.trim() ? `, ${name.trim().split(/\s+/)[0]}` : ''}.
              </h2>
              <p className="mt-2 max-w-[30ch] text-[12.5px] font-light leading-relaxed text-white/55">
                Your enquiry has reached the studio. We reply within a few working days.
              </p>
              <button type="button" onClick={reset} className={`${UNDERLINE_BTN} mt-7`}>NEW ENQUIRY</button>
            </div>
          )}
        </form>
      </div>
    </main>
  );
}
```

Dependencies:

Install lucide-react.

RESPONSIVE (required): the site must be fully responsive — it has to display and work correctly on mobile, tablet and desktop, with no horizontal scrolling at any screen width.
