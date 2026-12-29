// The ballots of the weekly vote (shared/vote.js), and what they add up to.
//
//   vote:<week>       hash voter -> { site, for, with, other: {…}, w, at }
//   vote:ip:<hash>    how many ballots one connection opened this week
//
// A voter is a hash: of the account's email when they are signed in, else of
// the anonymous id their browser keeps (src/visitor.js). No address is written
// with the answers. A ballot is one field, so voting again replaces it: nobody
// is counted twice, and the totals are always added up from the ballots.
import { createHash } from "node:crypto";
import { Redis } from "@upstash/redis";
import { cleanOther, previousVoteWeek, VOTE_OTHER, VOTE_QUESTIONS, VOTE_WEIGHT_LIFETIME, voteChoice, voteWeek } from "../shared/vote.js";
import { getMembershipInfo, LIFETIME_PLANS, redisGetAccessRecord, redisIsBlocked } from "./_shared.js";

const KEEP_SECONDS = 365 * 86400;
const WEEK_SECONDS = 7 * 86400;
// A school or a phone network shares one address: enough for them, not enough
// to decide the week.
const BALLOTS_PER_IP = 12;
const hash = (text) => createHash("sha256").update(text).digest("hex").slice(0, 32);
const keyOf = (week) => `vote:${week}`;
const parse = (v) => { if (v && typeof v === "object") return v; try { return JSON.parse(v); } catch { return null; } };
export const accountVoter = (email) => `a:${hash(`movento-vote:${email}`)}`;
export const browserVoter = (visitor) => (/^[a-z0-9]{16,40}$/.test(String(visitor || "")) ? `b:${hash(`movento-vote:${visitor}`)}` : "");

/** Whether this address holds lifetime access: said by its record, never by the page. */
export async function holdsLifetime(email) {
  if (!email || (await redisIsBlocked(email))) return false;
  const record = await redisGetAccessRecord(email);
  if (record?.type === "lifetime" || LIFETIME_PLANS.has(record?.kind)) return !record.accessUntil || Date.now() < Date.parse(record.accessUntil);
  if (["mollie", "paddle", "gumroad"].includes(record?.provider)) return false;
  const info = await getMembershipInfo(email).catch(() => null);
  return Boolean(info?.found && info.type === "lifetime");
}

/** The three answers sent by the page, checked. Null when one is missing or unknown. */
export function readAnswers(body) {
  const answers = {};
  const other = {};
  for (const { id } of VOTE_QUESTIONS) {
    const picked = String(body?.[id] || "");
    if (picked === VOTE_OTHER) {
      other[id] = cleanOther(body?.other?.[id]);
      if (other[id].length < 2) return null;
    } else if (!voteChoice(id, picked)) return null;
    answers[id] = picked;
  }
  return Object.keys(other).length ? { ...answers, other } : answers;
}

export async function readBallots(week) {
  const all = (await Redis.fromEnv().hgetall(keyOf(week))) || {};
  return new Map(Object.entries(all).map(([voter, v]) => [voter, parse(v)]).filter(([, b]) => b));
}

/** A ballot, written over the one this voter had. */
export async function writeBallot(week, voter, answers, weight) {
  const redis = Redis.fromEnv();
  await redis.hset(keyOf(week), { [voter]: JSON.stringify({ ...answers, w: weight, at: Date.now() }) });
  await redis.expire(keyOf(week), KEEP_SECONDS);
}
export const dropBallot = (week, voter) => Redis.fromEnv().hdel(keyOf(week), voter);

/** Whether this connection may open one more ballot this week. */
export async function mayOpenBallot(week, ip) {
  const redis = Redis.fromEnv();
  const key = `vote:ip:${hash(`${week}:${ip}`)}`;
  const n = await redis.incr(key);
  if (n === 1) await redis.expire(key, WEEK_SECONDS);
  return n <= BALLOTS_PER_IP;
}

/** What the ballots add up to: voters, votes, and each question from the most asked for. */
export function tally(ballots) {
  const list = [...ballots.values()];
  const questions = {};
  for (const q of VOTE_QUESTIONS) {
    const votes = Object.fromEntries([...q.choices.map((c) => c.id), VOTE_OTHER].map((id) => [id, 0]));
    const written = new Map();
    for (const b of list) {
      if (!(b[q.id] in votes)) continue; // a choice taken off since
      const w = b.w === VOTE_WEIGHT_LIFETIME ? VOTE_WEIGHT_LIFETIME : 1;
      votes[b[q.id]] += w;
      const text = b[q.id] === VOTE_OTHER ? cleanOther(b.other?.[q.id]) : "";
      if (text) { const same = text.toLowerCase(); const had = written.get(same); written.set(same, { text: had?.text || text, votes: (had?.votes || 0) + w }); }
    }
    const total = Object.values(votes).reduce((a, n) => a + n, 0);
    questions[q.id] = {
      // Same number of votes: the order of the page.
      ranked: Object.entries(votes).map(([id, n]) => ({ id, votes: n, share: total ? Math.round((n / total) * 100) : 0 })).sort((a, b) => b.votes - a.votes),
      written: [...written.values()].sort((a, b) => b.votes - a.votes),
    };
  }
  return { voters: list.length, votes: list.reduce((a, b) => a + (b.w === VOTE_WEIGHT_LIFETIME ? VOTE_WEIGHT_LIFETIME : 1), 0), lifetimes: list.filter((b) => b.w === VOTE_WEIGHT_LIFETIME).length, questions };
}

// The single idea most asked for: a choice of the list, or something several
// people wrote. "Other" itself is not an idea, only a pile of them.
export function leader(question) {
  const choice = question.ranked.find((r) => r.id !== VOTE_OTHER);
  const own = question.written[0];
  return own && own.votes > choice.votes ? { text: own.text, votes: own.votes } : { id: choice.id, votes: choice.votes };
}

const labelOf = (question, id) => (id === VOTE_OTHER ? "Autre" : voteChoice(question, id)?.fr || id);
const dayOf = (ms) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long" }).format(new Date(ms));

/** The week's results, as the owner reads them on Telegram. */
export function votesText(result, week, { over = false } = {}) {
  const title = `🗳️ Vote ${over ? "terminé" : "en cours"}, semaine du ${dayOf(week.from)} au ${dayOf(week.to - 1)}`;
  if (!result.voters) return `${title}\n\nAucun vote${over ? "" : " pour le moment"}.`;
  const s = (n) => (n > 1 ? "s" : "");
  const top = Object.fromEntries(VOTE_QUESTIONS.map((q) => [q.id, ((won) => won.text || labelOf(q.id, won.id))(leader(result.questions[q.id]))]));
  const lines = [title, `${result.voters} votant${s(result.voters)}, ${result.votes} voix${result.lifetimes ? ` (${result.lifetimes} accès à vie, comptés double)` : ""}`, "", `${over ? "Gagnant" : "En tête"} : ${top.site}, pour ${top.for}, avec ${top.with}`];
  for (const q of VOTE_QUESTIONS) {
    const { ranked, written } = result.questions[q.id];
    lines.push("", q.ask[1], ...ranked.filter((r) => r.votes).slice(0, 5).map((r) => `• ${labelOf(q.id, r.id)} : ${r.votes} (${r.share} %)`));
    if (written.length) lines.push(`Écrit par eux : ${written.slice(0, 12).map((w) => `« ${w.text} »${w.votes > 1 ? ` (${w.votes})` : ""}`).join(", ")}`);
  }
  const out = lines.join("\n");
  return out.length > 4000 ? `${out.slice(0, 3990)}\n…` : out;
}

/** /votes on Telegram: this week so far, and the week before. */
export async function votesReport(now = Date.now()) {
  const [week, before] = [voteWeek(now), previousVoteWeek(now)];
  const [current, last] = await Promise.all([readBallots(week.id), readBallots(before.id)]);
  const text = [votesText(tally(current), week), ...(last.size ? [votesText(tally(last), before, { over: true })] : [])].join("\n\n———\n\n");
  return text.length > 4000 ? `${text.slice(0, 3990)}\n…` : text;
}
