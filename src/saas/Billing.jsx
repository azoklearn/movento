// /app/abonnement: the current plan, this month's usage, the subscription and
// the three plans to switch to.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { FOUNDER_DISCOUNT, PAID_PLANS, SAAS_PLANS } from "../../shared/saas-config.js";
import { euro, saas } from "./api.js";
import { Badge, Button, Card, ErrorNote, FounderPriceInline, FounderTag, PageTitle, Spinner, GRADIENT } from "./ui.jsx";
import { useApp } from "./AppShell.jsx";
import { PricingCards } from "./Pricing.jsx";
import SeoOffer from "./SeoOffer.jsx";

// Starts the Mollie payment of a plan and leaves for its checkout page.
export async function startCheckout(planId, { promo = false, library = false } = {}) {
  const { checkoutUrl } = await saas("checkout", { plan: planId, promo, library });
  if (!checkoutUrl) throw new Error("Le paiement n'a pas pu démarrer. Réessaie dans un instant.");
  window.location.assign(checkoutUrl);
}

export const frDate = (value) => {
  if (!value) return "";
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? `${value}T12:00:00` : value);
  return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(d);
};

const SUB_STATUS = {
  active: ["Actif", "green"], pending: ["En attente", "amber"], canceled: ["Résilié", "neutral"],
  suspended: ["Suspendu", "red"], completed: ["Terminé", "neutral"],
};

function Meter({ label, used, limit, note }) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const full = limit > 0 && used >= limit;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] font-medium text-white/70">{label}</span>
        <span className={`text-[13px] font-semibold tabular-nums ${full ? "text-amber-200" : "text-white"}`}>
          {used}<span className="text-white/40"> / {limit}</span>
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.07]" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used}>
        <div className={`h-full rounded-full transition-[width] duration-500 ${full ? "bg-amber-300" : GRADIENT}`} style={{ width: `${pct}%` }} />
      </div>
      {note && <p className="mt-1.5 text-[12px] text-white/45">{note}</p>}
    </div>
  );
}

export default function Billing() {
  const { me, refreshMe, navigate, location } = useApp() || {};
  const plan = me?.plan || SAAS_PLANS.free;
  const paid = plan.id !== "free";
  const [info, setInfo] = useState(null);
  const [infoError, setInfoError] = useState("");
  const [busy, setBusy] = useState(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [cancelledUntil, setCancelledUntil] = useState(null);
  const [payment, setPayment] = useState("");
  const [seoReceipt, setSeoReceipt] = useState("");
  const cardsRef = useRef(null);
  const plansRef = useRef(null);

  const search = location?.search ?? (typeof window !== "undefined" ? window.location.search : "");
  const params = new URLSearchParams(search);
  const wanted = PAID_PLANS.includes(params.get("plan")) ? params.get("plan") : null;
  const paidReturn = params.get("paid") === "1";
  const receipt = params.get("receipt") || "";
  const seoReturn = params.get("seo") === "1";

  const loadInfo = useCallback(async () => {
    try {
      setInfo(await saas("billing"));
      setInfoError("");
    } catch (e) {
      setInfoError(e.message);
    }
  }, []);
  useEffect(() => { loadInfo(); }, [loadInfo]);

  // Back from Mollie: confirm this purchase even if the webhook activated it
  // before the page mounted. Keep the plan-change check for older return links.
  const startPlan = useRef(plan.id);
  useEffect(() => {
    if (!paidReturn) return undefined;
    setPayment("waiting");
    let tries = 0;
    let stopped = false;
    let timer;
    async function confirm() {
      tries += 1;
      try {
        const data = receipt ? await saas("checkout-status", { receipt }) : await saas("me");
        if (stopped) return;
        const confirmed = receipt ? data.status === "paid" : data?.plan?.id && data.plan.id !== startPlan.current;
        if (confirmed) {
          setPayment("done");
          if (data.seoAvailable) setSeoReceipt(receipt);
          else navigate?.("/app/abonnement", { replace: true, keepScroll: true });
          refreshMe?.();
          loadInfo();
          return;
        }
        if (receipt && data.status === "unavailable") { setPayment("unavailable"); return; }
      } catch { /* next try */ }
      if (stopped) return;
      if (tries >= 15) {
        setPayment("slow");
        refreshMe?.();
        loadInfo();
      } else timer = setTimeout(confirm, 2000);
    }
    confirm();
    return () => { stopped = true; clearTimeout(timer); };
  }, [paidReturn, receipt, refreshMe, navigate, loadInfo]);

  // ?plan=pro: bring the cards into view and outline that plan.
  useEffect(() => {
    const box = cardsRef.current;
    if (!wanted || !box) return undefined;
    const card = plansRef.current?.querySelector("[data-plan-grid]")?.children?.[PAID_PLANS.indexOf(wanted)];
    const stacked = !window.matchMedia?.("(min-width: 768px)").matches;
    const t = setTimeout(() => (stacked && card ? card : box).scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    if (card) {
      card.style.scrollMarginTop = "80px";
      card.style.outline = "2px solid #C77DFF";
      card.style.outlineOffset = "4px";
      card.style.borderRadius = "22px";
    }
    return () => {
      clearTimeout(t);
      if (card) { card.style.outline = ""; card.style.outlineOffset = ""; }
    };
  }, [wanted]);

  async function choose(planId, opts) {
    setBusy(planId);
    setCheckoutError("");
    try {
      await startCheckout(planId, opts);
    } catch (e) {
      setCheckoutError(e.message);
      setBusy(null);
    }
  }

  async function cancel() {
    setCancelling(true);
    setCancelError("");
    try {
      const r = await saas("cancel");
      setCancelledUntil(r.until || me?.account?.until || "");
      setConfirming(false);
      loadInfo();
      refreshMe?.();
    } catch (e) {
      setCancelError(e.message);
    } finally {
      setCancelling(false);
    }
  }

  const until = cancelledUntil ?? info?.until ?? me?.account?.until ?? null;
  const sub = info?.subscription || null;
  const [subLabel, subTone] = SUB_STATUS[sub?.status] || [sub?.status || "", "neutral"];
  const isCancelled = paid && (cancelledUntil !== null || info?.cancelled);
  const usage = me?.usage || { searches: 0, sites: 0 };
  // founder: a founding member (server's word); founderSub: the running
  // subscription is charged at the founder price.
  const founder = Boolean(me?.founder);
  const founderSub = paid && !isCancelled && Boolean(me?.account?.founder || info?.founderSubscription);

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Ton abonnement" tail="et ce que tu as utilisé." lede="Les compteurs repartent à zéro le 1er de chaque mois." />

      {founder && (
        <div className="flex flex-col gap-2 rounded-2xl bg-[#C25BF5]/[0.07] px-4 py-3 text-[14px] leading-6 text-white/80 shadow-[inset_0_0_0_1px_rgba(199,125,255,0.22)] sm:flex-row sm:items-center sm:gap-3" role="note">
          <FounderTag className="w-fit flex-none" />
          <p>
            <span className="font-semibold text-white">Membre fondateur :</span> −{FOUNDER_DISCOUNT} % sur ton abonnement, à vie tant que tu restes abonné.
            {founderSub ? " Ta formule actuelle est déjà à ce prix." : " Le prix s'applique tout seul au paiement."}
          </p>
        </div>
      )}

      {payment === "waiting" && (
        <div className="flex items-center gap-3 rounded-2xl bg-emerald-400/[0.07] px-4 py-3 text-[14px] text-emerald-100 shadow-[inset_0_0_0_1px_rgba(52,211,153,0.25)]" role="status">
          <Spinner className="border-emerald-200/20 border-t-emerald-200" />
          Vérification du paiement de ton abonnement…
        </div>
      )}
      {payment === "done" && (
        <div className="rounded-2xl bg-emerald-400/[0.07] px-4 py-3 text-[14px] text-emerald-100 shadow-[inset_0_0_0_1px_rgba(52,211,153,0.25)]" role="status">
          C'est bon, ta formule {me?.plan?.name} est active. Bonne prospection !
        </div>
      )}
      {payment === "slow" && (
        <div className="rounded-2xl bg-amber-400/[0.07] px-4 py-3 text-[14px] leading-6 text-amber-100 shadow-[inset_0_0_0_1px_rgba(251,191,36,0.22)]" role="status">
          Ton paiement est en cours de confirmation. Si ta formule ne change pas d'ici une minute, recharge la page.
        </div>
      )}
      {payment === "unavailable" && <ErrorNote>Ce retour de paiement n’a pas permis de confirmer ton nouvel abonnement.</ErrorNote>}

      <SeoOffer receipt={seoReceipt} returning={seoReturn} onSkip={() => {
        setSeoReceipt("");
        navigate?.("/app/abonnement", { replace: true, keepScroll: true });
      }} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="relative overflow-hidden p-5 sm:p-6">
          <div aria-hidden="true" className={`pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full opacity-20 blur-3xl ${GRADIENT}`} />
          <div className="relative">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={paid ? "violet" : "neutral"}>Formule actuelle</Badge>
              {isCancelled && <Badge tone="amber">Résiliée</Badge>}
            </div>
            <p className="mt-3 text-[32px] font-semibold leading-none tracking-[-0.04em] text-white">
              {plan.name}
              {/* What the subscription is really charged: it keeps the price it
                  was taken at, whatever the plans cost today. */}
              {paid && (info?.paidPrice > 0
                ? <span className="ml-2 text-[16px] font-medium tracking-[-0.02em] text-white/70">{euro(info.paidPrice)} / mois</span>
                : founderSub
                  ? <span className="ml-2 text-[16px] font-medium tracking-[-0.02em] text-white/70"><FounderPriceInline plan={plan.id} suffix=" / mois" struckClass="text-white/40" /></span>
                  : <span className="ml-2 text-[16px] font-medium tracking-[-0.02em] text-white/45">{euro(plan.price)} / mois</span>)}
            </p>

            {!paid && (
              <p className="mt-3 max-w-md text-[14px] leading-6 text-white/60">
                {SAAS_PLANS.free.searches} recherches et {SAAS_PLANS.free.sites} site créé par mois : tu vois le site, sans pouvoir le modifier ni le mettre en ligne. Pour vendre tes sites, choisis une formule ci-dessous.
              </p>
            )}

            {paid && (
              <div className="mt-4 flex flex-col gap-2 text-[14px] text-white/70">
                {!info && !infoError && <span className="inline-flex items-center gap-2 text-white/45"><Spinner className="h-3.5 w-3.5" />Chargement de l'abonnement…</span>}
                <ErrorNote>{infoError}</ErrorNote>
                {isCancelled ? (
                  <p className="leading-6">
                    Ton abonnement ne sera pas renouvelé.{until ? <> Ta formule reste active jusqu'au <span className="font-semibold text-white">{frDate(until)}</span>.</> : null}
                  </p>
                ) : sub ? (
                  <dl className="grid gap-2 sm:grid-cols-3">
                    <div className="rounded-2xl bg-white/[0.04] px-3.5 py-3">
                      <dt className="text-[12px] text-white/45">Statut</dt>
                      <dd className="mt-1"><Badge tone={subTone}>{subLabel}</Badge></dd>
                    </div>
                    <div className="rounded-2xl bg-white/[0.04] px-3.5 py-3">
                      <dt className="text-[12px] text-white/45">Montant</dt>
                      <dd className="mt-1 font-semibold text-white">{sub.amount ? `${euro(sub.amount)} / mois` : "—"}</dd>
                    </div>
                    <div className="rounded-2xl bg-white/[0.04] px-3.5 py-3">
                      <dt className="text-[12px] text-white/45">Prochain paiement</dt>
                      <dd className="mt-1 font-semibold text-white">{frDate(sub.nextPaymentDate) || "—"}</dd>
                    </div>
                  </dl>
                ) : info && until ? (
                  <p className="leading-6">Active jusqu'au <span className="font-semibold text-white">{frDate(until)}</span>.</p>
                ) : null}

                {info?.canCancel && !isCancelled && (
                  <div className="mt-2">
                    {!confirming ? (
                      <Button variant="danger" size="sm" className="h-10" onClick={() => { setConfirming(true); setCancelError(""); }}>Résilier</Button>
                    ) : (
                      <div className="rounded-2xl bg-black p-4 shadow-[inset_0_0_0_1px_rgba(248,113,113,0.25)]">
                        <p className="text-[14px] font-semibold text-white">Résilier ton abonnement ?</p>
                        <p className="mt-1 text-[13px] leading-5 text-white/55">
                          Plus aucun prélèvement. Ta formule reste active {until ? `jusqu'au ${frDate(until)}` : "jusqu'à la fin de la période payée"}, puis tes sites en ligne repassent en aperçu.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button variant="danger" size="sm" className="h-10" onClick={cancel} disabled={cancelling}>{cancelling ? <Spinner /> : null}Oui, résilier</Button>
                          <Button variant="ghost" size="sm" className="h-10" onClick={() => setConfirming(false)} disabled={cancelling}>Garder ma formule</Button>
                        </div>
                        {cancelError && <div className="mt-3"><ErrorNote>{cancelError}</ErrorNote></div>}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <p className="text-[15px] font-semibold tracking-[-0.02em] text-white">Ce mois-ci</p>
          <div className="mt-4 flex flex-col gap-5">
            <Meter label="Recherches" used={usage.searches || 0} limit={plan.searches || 0} note="Relancer une recherche déjà faite ce mois-ci est gratuit." />
            <Meter label="Sites créés" used={usage.sites || 0} limit={plan.sites || 0} note={plan.id === "free" ? "À voir dans l'app : le modifier et le publier demandent une formule payante." : plan.sites ? null : "Inclus dans les formules payantes."} />
            <Meter label="Sites en ligne" used={me?.hosted || 0} limit={plan.hosted || 0} note={plan.hosted ? "En même temps. Dépublier un site libère une place." : "Inclus dans les formules payantes."} />
          </div>
        </Card>
      </div>

      <section ref={cardsRef} className="scroll-mt-24 pt-2" aria-labelledby="plans-title">
        <h2 id="plans-title" className="text-[clamp(1.4rem,2.6vw,1.9rem)] font-semibold leading-[1.1] tracking-[-0.04em] text-white">
          {paid ? "Changer de formule." : "Choisis ta formule."} <span className="text-white/40">Sans engagement.</span>
        </h2>
        <p className="mb-5 mt-2 max-w-xl text-[14px] leading-6 text-white/50">
          Paiement mensuel par carte avec Mollie. Tu peux résilier quand tu veux, en un clic, depuis cette page.
        </p>
        {wanted && wanted !== plan.id && (
          <p className="mb-4 text-[13px] font-medium text-[#E2B9FF]">Formule {SAAS_PLANS[wanted].name} sélectionnée : clique sur « Choisir {SAAS_PLANS[wanted].name} » pour continuer.</p>
        )}
        {checkoutError && <div className="mb-4"><ErrorNote>{checkoutError}</ErrorNote></div>}
        <div ref={plansRef}>
          <PricingCards current={paid && !isCancelled ? plan.id : null} onChoose={choose} busy={busy} founder={founder} libraryAccess={Boolean(me?.libraryAccess)} />
        </div>
      </section>
    </div>
  );
}
