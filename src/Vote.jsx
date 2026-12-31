import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cleanOther, VOTE_OTHER, VOTE_OTHER_MAX, VOTE_QUESTIONS, voteChoice, voteWeek } from "../shared/vote.js";

// The weekly vote (/vote). One sentence with three gaps, filled by picking
// under it: what site, for whom, with what in it, or anything typed by hand.
// Each choice is shown by the still of one of our own prompts. The server
// (api/vote.js) counts, and says whether this account has lifetime access.
const EASE = [0.22, 1, 0.36, 1];
// Full rows on a computer, whatever the number of choices.
const COLUMNS = { 6: "lg:grid-cols-6", 8: "lg:grid-cols-4", 9: "lg:grid-cols-5", 10: "lg:grid-cols-5" };
const FEW = 20; // below this, the number of voters is not worth quoting

export default function Vote({ t, lang, Icon, apiBase, apiError, track, visitor, lifetimePrice, known }) {
  const still = useReducedMotion();
  const at = lang === "fr" ? 1 : 0;
  const [data, setData] = useState(null); // what the server answered
  const [picked, setPicked] = useState({}); // question -> { id } or { id: "other", text }
  const [open, setOpen] = useState("site"); // the question asked, "" once all are answered
  const [changing, setChanging] = useState(false);
  const [state, setState] = useState({ busy: false, error: "" });
  const top = useRef(null);
  const [week] = useState(() => voteWeek());

  const take = useCallback((d) => {
    setData(d);
    if (d.mine) setPicked(Object.fromEntries(VOTE_QUESTIONS.map((q) => [q.id, { id: d.mine[q.id], text: d.mine.other?.[q.id] }])));
  }, []);
  useEffect(() => {
    let gone = false;
    track("vote_seen");
    fetch(`${apiBase}/api/vote?visitor=${encodeURIComponent(visitor())}`).then((r) => (r.ok ? r.json() : null)).then((d) => { if (!gone && d?.week) take(d); }).catch(() => {});
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const voted = Boolean(data?.mine) && !changing;
  const lifetime = Boolean(data?.lifetime);
  const full = VOTE_QUESTIONS.every((q) => picked[q.id]);
  const words = (id) => { const p = picked[id]; return !p ? "" : p.id === VOTE_OTHER ? p.text : voteChoice(id, p.id)?.[lang === "fr" ? "fr" : "en"] || ""; };

  // Back up to the sentence once an answer is in, and again once what was asked
  // is gone: the page gets shorter then, which stops a scroll under way.
  const back = () => {
    const y = top.current ? top.current.getBoundingClientRect().top + window.scrollY - 96 : 0;
    if (window.scrollY > y) window.scrollTo({ top: Math.max(0, y), behavior: still ? "auto" : "smooth" });
  };
  const pick = (id, value) => {
    const next = { ...picked, [id]: value };
    setPicked(next);
    setState({ busy: false, error: "" });
    setOpen(VOTE_QUESTIONS.find((q) => !next[q.id])?.id || "");
    back();
  };
  const send = async () => {
    if (state.busy) return;
    setState({ busy: true, error: "" });
    const other = Object.fromEntries(VOTE_QUESTIONS.filter((q) => picked[q.id].id === VOTE_OTHER).map((q) => [q.id, picked[q.id].text]));
    try {
      const r = await fetch(`${apiBase}/api/vote`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visitor: visitor(), ...Object.fromEntries(VOTE_QUESTIONS.map((q) => [q.id, picked[q.id].id])), other }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.mine) throw new Error(apiError(d, t("The vote is not answering. Try again in a moment.", "Le vote ne répond pas. Réessaie dans un instant.")));
      track("vote_cast", { site: picked.site.id, business: picked.for.id, feature: picked.with.id });
      take(d);
      setChanging(false);
      setState({ busy: false, error: "" });
      back();
    } catch (e) {
      setState({ busy: false, error: e.message === "Failed to fetch" || e.message === "Load failed" ? t("No connection. Try again.", "Pas de connexion. Réessaie.") : e.message });
    }
  };

  // A gap of the sentence: what was picked, or what is asked. A span, so that
  // long words wrap with the rest of the line.
  const gap = (id) => {
    const q = VOTE_QUESTIONS.find((x) => x.id === id);
    const said = words(id);
    const on = !voted && open === id;
    const act = () => { if (!voted) setOpen(id); };
    return (
      <motion.span key={`${id} ${said}`} data-gap={id} role={voted ? undefined : "button"} tabIndex={voted ? undefined : 0} aria-pressed={voted ? undefined : on} aria-label={voted ? undefined : `${q.ask[at]}${said ? ` ${said}` : ""}`}
        onClick={act} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } }}
        initial={still || !said ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, ease: EASE }}
        className={`rounded-[6px] underline decoration-[0.05em] underline-offset-[0.16em] outline-none transition-colors [overflow-wrap:anywhere] focus-visible:ring-2 focus-visible:ring-white/70 ${voted ? "decoration-white/25" : `cursor-pointer ${on ? "decoration-white" : "decoration-white/25 hover:decoration-white/60"}`} ${said ? "text-white" : on ? "text-white/60" : "text-white/35"}`}>{said || q.gap[at]}</motion.span>
    );
  };
  const comma = words("for") ? "," : "";
  const sentence = lang === "fr"
    ? <>On sort {gap("site")} pour {gap("for")}{comma} avec {gap("with")}{words("with") ? "." : ""}</>
    : <>Next up, {gap("site")} for {gap("for")}{comma} with {gap("with")}{words("with") ? "." : ""}</>;

  const closes = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-US", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" }).format(new Date(week.to - 1));
  const question = VOTE_QUESTIONS.find((q) => q.id === open);
  const lifted = { initial: still ? false : { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, exit: still ? undefined : { opacity: 0, y: -8, transition: { duration: 0.14 } }, transition: { duration: 0.4, ease: EASE } };

  return (
    <div data-vote className="mx-auto max-w-[1240px] px-5 pb-20 pt-5 sm:px-8 sm:pt-12">
      <div ref={top}>
        <h1 className="text-[17px] leading-6 tracking-[-0.015em] text-white/65 sm:text-[19px]">{voted ? t("Your vote is in.", "Ton vote est compté.") : t("You choose the site we release next week.", "Tu choisis le site qu'on sort la semaine prochaine.")}</h1>
        <p data-sentence className="mt-3 max-w-[19ch] text-[clamp(2.35rem,10.4vw,3rem)] font-[420] leading-[1.06] tracking-[-0.052em] text-white sm:mt-5 sm:max-w-[22ch] sm:text-[clamp(3rem,6.4vw,5.6rem)] sm:leading-[1.02]">{sentence}</p>
      </div>

      <AnimatePresence mode="wait" initial={false} onExitComplete={back}>
        {voted ? (
          <motion.div key="results" {...lifted}>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] leading-6 text-white/65">
              <p>{data.results.voters < FEW ? t("You are among the first to vote this week.", "Tu fais partie des premiers à voter cette semaine.") : t(`${data.results.voters} people voted this week.`, `${data.results.voters} personnes ont voté cette semaine.`)}</p>
              <button type="button" data-change onClick={() => { setChanging(true); setOpen("site"); track("vote_change"); }} className="min-h-11 text-white underline decoration-white/30 underline-offset-4 transition hover:decoration-white">{t("Change my vote", "Changer mon vote")}</button>
            </div>
            <Results t={t} at={at} results={data.results} mine={data.mine} still={still} />
          </motion.div>
        ) : question ? (
          <motion.section key={question.id} {...lifted} aria-label={question.ask[at]} className="mt-8 sm:mt-12">
            <h2 className="text-[17px] font-medium tracking-[-0.02em] text-white">{question.ask[at]}</h2>
            <div className={`mt-4 grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 ${COLUMNS[question.choices.length] || "lg:grid-cols-5"}`}>
              {question.choices.map((c) => {
                const on = picked[question.id]?.id === c.id;
                const label = c[lang === "fr" ? "fr" : "en"];
                return (
                  <button key={c.id} type="button" data-choice={c.id} aria-pressed={on} onClick={() => pick(question.id, { id: c.id })} className="group block text-left outline-none">
                    <span className={`relative block aspect-[16/10] overflow-hidden rounded-[14px] bg-white/[0.06] transition-shadow duration-200 group-focus-visible:shadow-[0_0_0_2px_#000,0_0_0_4px_#fff] ${on ? "shadow-[0_0_0_2px_#000,0_0_0_4px_#fff]" : ""}`}>
                      <img src={`/posters/${c.shot}.webp`} alt="" width="640" height="400" decoding="async" className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04] group-active:scale-[0.99]" />
                    </span>
                    <span className="mt-2 block text-[15px] leading-5 tracking-[-0.015em] text-white/85 transition-colors first-letter:uppercase group-hover:text-white">{label}</span>
                  </button>
                );
              })}
            </div>
            <Other key={question.id} t={t} at={at} question={question} had={picked[question.id]?.id === VOTE_OTHER ? picked[question.id].text : ""} onAdd={(text) => pick(question.id, { id: VOTE_OTHER, text })} />
          </motion.section>
        ) : (
          <motion.div key="send" {...lifted} className="mt-8 sm:mt-10">
            <button type="button" data-send onClick={send} disabled={!full || state.busy} className="flex h-[56px] w-full items-center justify-center rounded-full bg-white px-9 text-[17px] font-semibold tracking-[-0.02em] text-black transition-[transform,background-color] duration-200 hover:bg-white/90 active:scale-[0.985] disabled:opacity-60 sm:w-auto sm:min-w-[260px]">
              {state.busy ? t("Counting…", "On compte…") : t("Vote", "Voter")}
            </button>
            {state.error && <p role="alert" className="mt-3 text-[14.5px] leading-5 text-rose-300">{state.error}</p>}
            <p className="mt-4 text-[14.5px] leading-6 text-white/60">{t("Tap a word above to change it.", "Touche un mot de la phrase pour le changer.")}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="mt-10 max-w-[60ch] text-[14.5px] leading-6 text-white/60 sm:mt-14">
        {t(`One vote per person, open until ${closes}, midnight in Paris. Then we count, and we write the prompt of the site that won.`, `Un vote par personne, ouvert jusqu'au ${closes} à minuit. Ensuite on compte, et on écrit le prompt du site qui a gagné.`)}
        {data?.last && <> {t("Last week you chose", "La semaine dernière, vous avez choisi")} {["site", "for", "with"].map((id, i) => `${["", t(" for ", " pour "), t(", with ", ", avec ")][i]}${voteChoice(id, data.last[id])?.[lang === "fr" ? "fr" : "en"] || ""}`).join("")}.</>}
      </p>

      <section data-monthly className="mt-12 border-t border-white/12 pt-10 sm:mt-16 sm:pt-14">
        <h2 className="text-[clamp(2.35rem,10.4vw,3rem)] font-[420] leading-[1.04] tracking-[-0.052em] sm:text-[clamp(3rem,5.6vw,4.8rem)]">
          <span className="block text-white/45">{t("Here, everyone chooses.", "Ici, tout le monde choisit.")}</span>
          <span className="block text-white">{t("With lifetime, you choose.", "À vie, c'est toi.")}</span>
        </h2>
        <p className="mt-5 max-w-[52ch] text-[16px] leading-7 text-white/65">{lifetime
          ? t("With your lifetime access, you can ask for a made-to-order prompt: tell us what site you want, we create it and show you the result.", "Avec ton accès à vie, tu peux demander un prompt sur mesure : dis-nous quel site tu veux, on le crée et on te montre le résultat.")
          : t("With lifetime access, you can ask for a made-to-order prompt: you tell us what site you want, we create it and show you the result. And the whole library is included.", "Avec l'accès à vie, tu peux demander un prompt sur mesure : tu dis quel site tu veux, on le crée et on te montre le résultat. Et toute la bibliothèque est comprise.")}</p>
        <div className="mt-7 flex flex-col gap-x-6 gap-y-3 sm:flex-row sm:items-center">
          <a href={lifetime ? "/sur-mesure" : "/pricing#lifetime"} data-lifetime onClick={() => track(lifetime ? "vote_monthly_clicked" : "vote_lifetime_clicked")} className="group inline-flex h-[56px] items-center justify-center gap-2.5 rounded-full bg-white px-8 text-[16.5px] font-semibold tracking-[-0.02em] text-black transition hover:bg-white/90 active:scale-[0.985]">
            {lifetime ? t("Choose my site", "Choisir mon site") : known ? t("Get lifetime access", "Passer à vie") : t(`Get lifetime access, ${lifetimePrice}`, `Prendre l'accès à vie, ${lifetimePrice}`)} <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </a>
          {!lifetime && !data?.signedIn && <a href="/account" className="inline-flex min-h-11 items-center justify-center text-[14.5px] text-white/65 underline decoration-white/30 underline-offset-4 transition hover:text-white">{t("Already have it? Sign in", "Tu l'as déjà ? Connecte-toi")}</a>}
        </div>
      </section>
    </div>
  );
}

// What is not in the list, written by hand.
function Other({ t, at, question, had, onAdd }) {
  const [text, setText] = useState(had);
  const clean = cleanOther(text);
  const add = (e) => { e.preventDefault(); if (clean.length > 1) onAdd(clean); };
  return (
    <form data-other onSubmit={add} className="mt-7 max-w-[560px] sm:mt-9">
      <label htmlFor={`vote-${question.id}`} className="text-[15px] tracking-[-0.015em] text-white/65">{t("Something else? Write it.", "Autre chose ? Écris-le.")}</label>
      <div className="mt-2.5 flex items-center gap-2 rounded-full bg-white/[0.06] p-1.5 pl-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)] transition-shadow focus-within:shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.7)]">
        <input id={`vote-${question.id}`} value={text} onChange={(e) => setText(e.target.value)} maxLength={VOTE_OTHER_MAX} placeholder={question.eg[at]} autoComplete="off" enterKeyHint="done" className="h-11 min-w-0 flex-1 bg-transparent text-[16px] text-white outline-none placeholder:text-white/40" />
        <button type="submit" disabled={clean.length < 2} className="h-11 flex-none rounded-full bg-white px-5 text-[15px] font-semibold text-black transition disabled:bg-white/15 disabled:text-white/50">OK</button>
      </div>
    </form>
  );
}

// How the week stands: for each question the choices most asked for, on a line
// that fills with their share.
function Results({ t, at, results, mine, still }) {
  return (
    <div data-results className="mt-7 grid gap-x-10 gap-y-9 sm:mt-10 md:grid-cols-3">
      {VOTE_QUESTIONS.map((q) => {
        const asked = results.questions[q.id].filter((r) => r.share > 0 || r.id === mine[q.id]);
        const rows = asked.slice(0, 5);
        const own = asked.find((r) => r.id === mine[q.id]);
        if (own && !rows.includes(own)) rows[rows.length - 1] = own;
        return (
          <section key={q.id}>
            <h2 className="text-[17px] font-medium tracking-[-0.02em] text-white">{q.ask[at]}</h2>
            <ul className="mt-2">
              {rows.map((r, i) => {
                const yours = r.id === mine[q.id];
                const label = r.id === VOTE_OTHER ? yours ? t("other ideas, yours included", "d'autres idées, dont la tienne") : t("other ideas", "d'autres idées") : voteChoice(q.id, r.id)?.[at ? "fr" : "en"];
                return (
                  <li key={r.id} data-row={r.id} className="relative flex items-baseline justify-between gap-4 pb-2.5 pt-3">
                    <span className={`text-[16px] leading-6 tracking-[-0.015em] ${yours ? "text-white" : "text-white/65"}`}><span className="inline-block first-letter:uppercase">{label}</span>{yours && r.id !== VOTE_OTHER && <span className="text-white/50"> · {t("you", "toi")}</span>}</span>
                    <span className={`flex-none text-[16px] tabular-nums leading-6 ${yours ? "text-white" : "text-white/65"}`}>{r.share}{at ? "\u00a0" : ""}%</span>
                    <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-white/10"><motion.span initial={still ? false : { scaleX: 0 }} animate={{ scaleX: r.share / 100 }} transition={{ duration: 0.9, delay: 0.1 + i * 0.06, ease: EASE }} className={`block h-full origin-left ${yours ? "bg-white" : "bg-white/45"}`} /></span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
