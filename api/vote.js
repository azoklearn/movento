// The weekly vote (shared/vote.js, api/_vote.js).
//
//   GET  ?visitor=<id>   the week, whether this visitor's vote counts double,
//                        their ballot and, once they voted, how it stands
//   POST { visitor, site, for, with, other }   votes, or changes one's vote
//   GET  ?admin=1        every week, with what was written under "other" (/admin)
//   GET  ?recap=1        Monday's recap of the week that ended, on Telegram.
//                        Called by the cron of vercel.json; sent once a week
//                        whoever calls, and only to the owner's chat, so it
//                        needs no secret.
//
// One ballot each. Signed in, it is the account's, and weighs two with
// lifetime access; else it is the browser's. A ballot cast before signing in
// goes to the account, at the account's weight: buying lifetime after voting
// doubles the vote already cast.
import { Redis } from "@upstash/redis";
import { VOTE_WEIGHT_LIFETIME, previousVoteWeek, voteWeek } from "../shared/vote.js";
import { isAdminRequest } from "./_admin.js";
import { sessionEmail } from "./_auth.js";
import { methodNotAllowed, notifyTelegram } from "./_shared.js";
import { accountVoter, browserVoter, dropBallot, holdsLifetime, leader, mayOpenBallot, readAnswers, readBallots, tally, votesText, writeBallot } from "./_vote.js";

// Below this, a week says nothing of what "you" wanted.
const VOTERS_TO_ANNOUNCE = 5;
const WEEKS_SHOWN = 8;
const answersOf = ({ w, at, ...answers }) => answers;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" && req.method !== "POST") return methodNotAllowed(res, "GET, POST");
  const now = Date.now();
  const week = voteWeek(now);
  try {
    if (req.method === "GET" && req.query?.recap) return res.json(await recap(now));
    if (req.method === "GET" && req.query?.admin) {
      if (!(await isAdminRequest(req))) return res.status(401).json({ error: "Non autorisé." });
      const weeks = [week];
      while (weeks.length < WEEKS_SHOWN) weeks.push(previousVoteWeek(weeks.at(-1).from));
      const all = await Promise.all(weeks.map(async (w, i) => ({ ...w, over: i > 0, ...tally(await readBallots(w.id)) })));
      return res.json({ weeks: all.filter((w, i) => i === 0 || w.voters) });
    }

    const visitor = req.method === "GET" ? req.query?.visitor : req.body?.visitor;
    const email = await sessionEmail(req);
    const double = await holdsLifetime(email);
    const weight = double ? VOTE_WEIGHT_LIFETIME : 1;
    const browser = browserVoter(visitor);
    const voter = email ? accountVoter(email) : browser;
    const ballots = await readBallots(week.id);
    const keep = async (answers) => { await writeBallot(week.id, voter, answers, weight); ballots.set(voter, { ...answers, w: weight }); };
    const leaveBrowser = async () => { if (voter !== browser && ballots.has(browser)) { await dropBallot(week.id, browser); ballots.delete(browser); } };

    if (req.method === "POST") {
      const answers = readAnswers(req.body);
      if (!answers) return res.status(400).json({ error: "Choisis les trois réponses.", errorEn: "Pick the three answers." });
      if (!voter) return res.status(400).json({ error: "Ton navigateur bloque le vote. Connecte-toi pour voter.", errorEn: "Your browser blocks the vote. Sign in to vote." });
      const ip = String(req.headers?.["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
      if (!double && !ballots.has(voter) && !(await mayOpenBallot(week.id, ip))) return res.status(429).json({ error: "Trop de votes depuis cette connexion cette semaine.", errorEn: "Too many votes from this connection this week." });
      await keep(answers);
      await leaveBrowser();
    } else if (email) {
      const mine = ballots.get(voter);
      const before = ballots.get(browser);
      if (!mine && before) await keep(answersOf(before));
      else if (mine && weight > mine.w) await keep(answersOf(mine));
      await leaveBrowser();
    }

    const mine = voter ? ballots.get(voter) : null;
    const standing = mine ? tally(ballots) : null;
    return res.json({
      week: week.id, ends: week.to, signedIn: Boolean(email), double,
      mine: mine ? answersOf(mine) : null,
      // Only once they voted: nobody's choice follows the crowd's. What people
      // wrote stays with the owner; the page shows how many wrote something.
      results: standing && { voters: standing.voters, questions: Object.fromEntries(Object.entries(standing.questions).map(([id, q]) => [id, q.ranked.map(({ id: choice, share }) => ({ id: choice, share }))])) },
      last: await lastWinner(now),
    });
  } catch (error) {
    console.error("Vote failed:", error);
    return res.status(500).json({ error: "Le vote ne répond pas. Réessaie dans un instant.", errorEn: "The vote is not answering. Try again in a moment." });
  }
}

// What won the week before. Not told when it is something written by hand: that
// is for the owner to read first.
async function lastWinner(now) {
  const result = tally(await readBallots(previousVoteWeek(now).id));
  if (result.voters < VOTERS_TO_ANNOUNCE) return null;
  const won = Object.fromEntries(Object.entries(result.questions).map(([id, q]) => [id, leader(q).id]));
  return Object.values(won).every(Boolean) ? won : null;
}

async function recap(now) {
  const week = previousVoteWeek(now);
  const key = `vote:recap:${week.id}`;
  const redis = Redis.fromEnv();
  if (!(await redis.set(key, new Date(now).toISOString(), { nx: true, ex: 60 * 86400 }))) return { ok: true, sent: false };
  const sent = await notifyTelegram(votesText(tally(await readBallots(week.id)), week, { over: true })).catch(() => false);
  if (!sent) await redis.del(key).catch(() => {});
  return { ok: true, sent: Boolean(sent) };
}
