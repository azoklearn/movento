// The four legal pages, in French and in English. A file of its own, loaded
// only when one of them is opened. Every price and every limit comes from the
// app (`c`), never typed here, so these pages always say what is sold.
// The French text is the one that binds; the English one says so.
import React from "react";

// The day the text last changed. A date that is true, not today's.
const UPDATED = { fr: "2 janvier 2027", en: "January 2, 2027" };

export default function LegalPages({ page, lang, c, nav, footer }) {
  const fr = lang === "fr";
  const { ADDONS, AI_EDITS_INCLUDED, CUSTOM_ORDER_HOURS, CUSTOM_ORDER_PRICE, CUSTOM_PROMPTS_INCLUDED, CUSTOM_PROMPT_HOURS, DOLLARS_ON, LEGAL, LIFETIME_ON_SALE, LIFETIME_PROMPT_DAYS, MCP_DAILY_PROMPTS, MCP_PRICE, MONTHLY_DAILY_COPIES, PAYMENT_PROVIDER, PRICE_LIFETIME_STANDARD, PRICING_B_LIFETIME, SOLO, UPSELL_ALL_PRICE, UPSELL_PAIR_PRICE, eur, lifetimePriceRises, lifetimePromptPrice, pricingTestOn } = c;
  const addon = (id) => eur(ADDONS.find((a) => a.id === id).price);
  const mail = <a href={`mailto:${LEGAL.email}`} className="underline underline-offset-4">{LEGAL.email}</a>;
  const SellerIdentity = () => (
    <p>
      <strong className="text-white/80">{LEGAL.name || "Movento"}</strong>
      {LEGAL.status && <>, {LEGAL.status}</>}
      {LEGAL.siret && <> · SIRET {LEGAL.siret}</>}
      {LEGAL.address && <> · {LEGAL.address}</>}
      {" · "}{mail}
      <br />{fr ? "TVA non applicable, art. 293 B du CGI." : "VAT not applicable (art. 293 B of the French tax code)."}
    </p>
  );

  const PAGES = {
    cgv: {
      title: ["Terms of sale", "Conditions générales de vente"],
      fr: () => <>
      <div><h2>1. Vendeur</h2><SellerIdentity /></div>
      <div>
        <h2>2. Objet</h2>
        <p>Les présentes conditions régissent la vente, sur movento.dev, d'un accès numérique à la bibliothèque de prompts Movento : des instructions prêtes à copier dans un outil d'intelligence artificielle (Lovable, v0, Bolt, Cursor, Claude, Shopify…) pour créer un site internet. Toute commande vaut acceptation des présentes conditions.</p>
      </div>
      <div>
        <h2>3. Offres et prix</h2>
        <ul>
          {LIFETIME_ON_SALE ? <li><strong className="text-white/80">À vie : {eur(lifetimePromptPrice())}</strong>, en un seul paiement, sans abonnement, copies illimitées, Movento MCP inclus, demande de prompt sur mesure possible (voir ci-dessous). {lifetimePriceRises() ? <>Ce prix est une offre de fin d'année valable jusqu'au 2 janvier 2027 à 2 h (heure de Paris) ; ensuite, l'accès à vie est vendu {eur(PRICE_LIFETIME_STANDARD)}.</> : null}</li> : <li>L'accès à vie n'est plus proposé à l'achat depuis le 17 décembre 2026. Ceux qui l'ont acheté le gardent, aux conditions de leur achat.</li>}
          {pricingTestOn() && <li>Test de prix : du 29 décembre 2026 au 2 janvier 2027 à 2 h (heure de Paris), une partie des visiteurs, tirée au hasard, se voit proposer l'accès à vie à {eur(PRICING_B_LIFETIME)}, aux mêmes conditions que l'accès à vie ci-dessus, sans l'abonnement mensuel. Le tirage ne dépend d'aucune information sur toi. Le prix applicable est celui affiché sur la page des offres et rappelé avant le paiement.</li>}
          <li>Une offre ponctuelle peut proposer une formule à un prix inférieur, indiqué avant le paiement et valable pendant la durée affichée avec l'offre.</li>
          <li><strong className="text-white/80">Prompt sur mesure : {eur(CUSTOM_ORDER_PRICE)}</strong>, en un seul paiement, sans abonnement ni accès au catalogue. Tu décris un site qui t'inspire ou ton propre site (texte et images) ; nous rédigeons son prompt à la main et le mettons à ta disposition sur un lien privé dans les {CUSTOM_ORDER_HOURS} heures qui suivent le paiement. Une demande que nous ne pouvons pas réaliser (page inaccessible, contenu illicite…) est remboursée. Le prompt étant réalisé selon tes spécifications, le droit de rétractation ne s'applique pas une fois sa réalisation commencée (art. L221-28 du Code de la consommation). Tu restes responsable de l'usage du prompt, notamment du respect des droits sur les textes, images et marques que tu fournis ou du site d'origine.</li>
          <li><strong className="text-white/80">Abonnement mensuel</strong> : il n'est plus proposé à l'achat depuis le 2 janvier 2027. Ceux déjà souscrits se renouvellent tous les mois jusqu'à résiliation, au prix de leur souscription, copies illimitées, Movento MCP inclus.</li>
          <li><strong className="text-white/80">Abonnements 3 mois et annuel</strong> : ils ne sont plus proposés à l'achat depuis le 29 décembre 2026. Ceux déjà souscrits se renouvellent tous les 3 mois ou tous les ans jusqu'à résiliation, au prix et aux conditions de leur souscription, Movento MCP inclus.</li>
          <li><strong className="text-white/80">Packs de prompts</strong> : ils ne sont plus proposés à l'achat depuis le 29 décembre 2026. Ceux déjà achetés gardent leurs prompts sans limite de durée, et choisissent ceux qu'il leur reste dans la bibliothèque.</li>
          <li><strong className="text-white/80">Prompt {SOLO.name} : {eur(SOLO.price)}</strong>, ce seul prompt, en un seul paiement, sans abonnement. Il s'ouvre dès le paiement confirmé et tu le gardes sans limite de durée.</li>
          <li><strong className="text-white/80">Options</strong>, proposées juste après le paiement d'un accès ou plus tard depuis la page <a href="/account" className="underline underline-offset-4">Mon compte</a> : l'option « On adapte le prompt directement pour toi » ({eur(ADDONS.find((a) => a.id === "ai").price)}, qui fait réécrire un prompt du catalogue par une intelligence artificielle à partir d'une courte demande, dans la limite de {AI_EDITS_INCLUDED} adaptations au total ; le texte est généré automatiquement, doit être relu avant usage, et une adaptation qui échoue n'est pas décomptée), le Kit freelance ({eur(ADDONS.find((a) => a.id === "kit").price)}, modèles de devis, de contrat et de messages de prospection, fournis à titre de base de travail et sans valeur de conseil juridique), la Licence agence ({eur(ADDONS.find((a) => a.id === "team").price)}, qui ouvre l'accès à quatre personnes de plus, chacune avec sa propre adresse email), l'option « On trouve tes clients » ({eur(ADDONS.find((a) => a.id === "leads").price)}, un outil de recherche qui liste des entreprises locales à démarcher à partir des données publiques d'OpenStreetMap, dans la limite de 10 nouvelles recherches par jour ; les fiches peuvent être incomplètes et l'option ne garantit aucun résultat commercial) et l'option « {CUSTOM_PROMPTS_INCLUDED} prompts sur mesure » ({eur(ADDONS.find((a) => a.id === "custom").price)}, qui donne droit à {CUSTOM_PROMPTS_INCLUDED} demandes et peut être achetée plusieurs fois : pour chaque demande, tu indiques l'adresse d'une page web publique et nous rédigeons le prompt qui la recrée, mis à ta disposition sur la page <a href="/sur-mesure" className="underline underline-offset-4">Sur mesure</a> dans les {CUSTOM_PROMPT_HOURS} heures qui suivent la demande ; une demande que nous ne pouvons pas traiter, par exemple une page inaccessible ou protégée par un mot de passe, t'est rendue ; tu restes responsable de l'usage du prompt, notamment du respect des droits sur les textes, images et marques du site d'origine). Chaque option est payée une seule fois. Elles ne fonctionnent qu'avec un accès actif, et sont retirées avec lui s'il est remboursé.</li>
          <li><strong className="text-white/80">Movento MCP</strong>, inclus depuis le 27 décembre 2026 dans l'accès à vie, l'abonnement annuel et l'abonnement 3 mois, et depuis le 29 décembre 2026 dans l'abonnement mensuel, y compris ceux pris avant ces dates : une clé personnelle qui donne accès au catalogue depuis un outil compatible MCP (par exemple Lovable, Claude, Cursor ou Codex), dans la limite de {MCP_DAILY_PROMPTS} prompts différents par jour ou, avec un abonnement limité à {MONTHLY_DAILY_COPIES} copies de prompt par jour, de ces {MONTHLY_DAILY_COPIES} copies, décomptées en commun avec celles faites sur le site. La clé est strictement personnelle : la partager, ou s'en servir pour extraire, publier ou redistribuer les prompts, entraîne sa désactivation. Elle ne fonctionne qu'avec un accès actif. Movento MCP reste vendu seul ({eur(MCP_PRICE)}, payé une seule fois) aux abonnés dont la formule, retirée de la vente, ne le comprend pas, depuis la page <a href="/account" className="underline underline-offset-4">Mon compte</a> ; il est alors retiré si son paiement est remboursé.</li>
          <li><strong className="text-white/80">Demande de prompt sur mesure avec l'accès à vie</strong> : le titulaire d'un accès à vie peut demander un prompt sur mesure depuis la page <a href="/sur-mesure" className="underline underline-offset-4">Prompts sur mesure</a>, pour le type de site de son choix. Depuis le 2 janvier 2027, il se commande et se paie avant d'être rédigé, aux conditions du prompt sur mesure ci-dessus ({eur(CUSTOM_ORDER_PRICE)}, livré en {CUSTOM_ORDER_HOURS} heures). Les demandes gratuites faites avant ce changement restent traitées dans les {LIFETIME_PROMPT_DAYS} jours : un aperçu flouté du résultat est montré sur cette page, et le titulaire peut débloquer le prompt pour {eur(CUSTOM_ORDER_PRICE)}, en un seul paiement, ou ne pas donner suite. Le prompt étant réalisé selon sa demande, le droit de rétractation ne s'applique pas à son achat (art. L221-28 du Code de la consommation). Les accès à vie achetés les 30 et 31 décembre 2026, vendus avec un prompt sur mesure par mois, gardent cet avantage sans supplément et sans limite de durée : le prompt leur est livré directement, une demande non faite n'étant ni reportée ni remboursée. Une demande que nous ne pouvons pas réaliser (contenu illicite, marque ou site d'autrui à l'identique…) est refusée avec sa raison et peut être refaite aussitôt. L'avantage est personnel et ne couvre pas les membres d'une équipe.</li>
          <li><strong className="text-white/80">Vote de la semaine</strong> : la page <a href="/vote" className="underline underline-offset-4">Vote</a> est ouverte à tous, gratuitement. Chacun vote une fois par semaine, et chaque vote compte pour un. Le résultat guide le choix des prochains prompts. Movento peut écarter une idée irréalisable, illicite ou qui reprend la marque d'autrui, et les votes multiples d'une même personne.</li>
          <li>Plusieurs options prises en un seul paiement : « On adapte le prompt » et « On trouve tes clients » ensemble pour {eur(UPSELL_PAIR_PRICE)} ; pour un abonné dont la formule ne comprend pas Movento MCP, ces deux options et Movento MCP ensemble pour {eur(UPSELL_ALL_PRICE)}.</li>
        </ul>
        <p>Les prix sont indiqués en euros{DOLLARS_ON ? ", ou en dollars américains pour les visiteurs situés aux États-Unis, qui paient alors dans cette monnaie (le prix en euros, converti et arrondi)" : ""}, toutes taxes comprises{PAYMENT_PROVIDER.name === "Mollie B.V." ? " (TVA non applicable, art. 293 B du CGI)" : ""}. Le prix applicable est celui affiché au moment de la commande ; un changement de prix ne s'applique pas à une période déjà payée.</p>
      </div>
      <div>
        <h2>4. Commande et paiement</h2>
        <p>Le paiement est réalisé en ligne par carte bancaire ou un autre moyen proposé, via {PAYMENT_PROVIDER.name}, {PAYMENT_PROVIDER.role}. Movento n'a jamais accès aux données de carte. {PAYMENT_PROVIDER.name === "Paddle.com" ? "Paddle.com est le revendeur de la commande et en assure la facturation ; ses propres conditions d'achat s'appliquent au paiement." : ""}</p>
        <p>Lors du paiement de l'accès à vie ou d'un abonnement, ta carte (ou ton compte PayPal) est enregistrée chez {PAYMENT_PROVIDER.name}, qui t'en informe au moment du paiement. Elle sert aux échéances de l'abonnement et, si tu le demandes, à payer en un clic une option proposée ensuite : le montant et la carte sont affichés sur le bouton, et rien n'est débité sans ce clic. Tu peux demander la suppression de la carte enregistrée à tout moment en écrivant à {LEGAL.email}.</p>
      </div>
      <div>
        <h2>5. Accès</h2>
        <p>L'accès au catalogue est ouvert dès la confirmation du paiement et rattaché à l'adresse email utilisée lors de l'achat, qui permet de le retrouver sur n'importe quel appareil. Le catalogue évolue : des prompts sont ajoutés régulièrement.</p>
      </div>
      <div>
        <h2>6. Abonnement et résiliation</h2>
        <p>L'abonnement se renouvelle automatiquement à chaque échéance. Il peut être résilié à tout moment depuis la page <a href="/subscription" className="underline underline-offset-4">Mon abonnement</a> ou par email à {LEGAL.email}. La résiliation prend effet à la fin de la période déjà payée, jusqu'à laquelle l'accès reste ouvert ; aucune somme n'est due au-delà.</p>
      </div>
      <div>
        <h2>7. Droit de rétractation et remboursement</h2>
        <p>Le contenu étant numérique et fourni immédiatement, le droit légal de rétractation de 14 jours ne s'applique pas une fois l'accès utilisé (art. L221-28 du Code de la consommation). Movento rembourse néanmoins tout premier achat sur simple demande dans les {LEGAL.refundDays} jours, selon la <a href="/remboursement" className="underline underline-offset-4">politique de remboursement</a>.</p>
      </div>
      <div>
        <h2>8. Licence d'utilisation</h2>
        <p>L'achat donne le droit d'utiliser les prompts pour créer des sites, pour soi ou pour des clients, y compris à des fins commerciales. Il ne donne pas le droit de revendre, publier ou partager les prompts eux-mêmes, ni de partager son accès. Un accès partagé ou un usage abusif peut être suspendu.</p>
      </div>
      <div>
        <h2>9. Responsabilité</h2>
        <p>Les prompts sont fournis comme des instructions à destination d'outils tiers, dont Movento ne maîtrise ni le fonctionnement ni les résultats. Movento s'engage à fournir l'accès décrit ; sa responsabilité ne saurait excéder le montant payé pour la période en cours.</p>
      </div>
      <div>
        <h2>10. Données personnelles</h2>
        <p>Voir la <a href="/confidentialite" className="underline underline-offset-4">politique de confidentialité</a>.</p>
      </div>
      <div>
        <h2>11. Litiges</h2>
        <p>Les présentes conditions sont soumises au droit français. En cas de difficulté, écris d'abord à {LEGAL.email} : une solution amiable est toujours recherchée. Le consommateur peut aussi recourir gratuitement à un médiateur de la consommation.</p>
      </div>
    
      </>,
      en: () => <>
      <div><h2>1. Seller</h2><SellerIdentity /></div>
      <div>
        <h2>2. What is sold</h2>
        <p>These terms cover the sale, on movento.dev, of digital access to the Movento prompt library: instructions ready to paste into an AI tool (Lovable, v0, Bolt, Cursor, Claude, Shopify…) to build a website. Placing an order means accepting these terms.</p>
      </div>
      <div>
        <h2>3. Plans and prices</h2>
        <ul>
          {LIFETIME_ON_SALE ? <li><strong className="text-white/80">Lifetime: {eur(lifetimePromptPrice())}</strong>, paid once, no subscription, unlimited copies, Movento MCP included, made-to-order prompts on request (see below). {lifetimePriceRises() ? <>This is a year-end price, valid until January 2, 2027 at 2 am (Paris time); after that, lifetime access is sold for {eur(PRICE_LIFETIME_STANDARD)}.</> : null}</li> : <li>Lifetime access is no longer sold. Those who bought it keep it, on the terms of their purchase.</li>}
          {pricingTestOn() && <li>Price test: from December 29, 2026 to January 2, 2027 at 2 am (Paris time), some visitors, drawn at random, are offered lifetime access at {eur(PRICING_B_LIFETIME)}, on the same terms as lifetime access above, without the monthly subscription. The draw uses no information about you. The price that applies is the one shown on the pricing page and stated again before payment.</li>}
          <li><strong className="text-white/80">Monthly subscription</strong>: no longer sold since January 2, 2027. Those already taken renew every month until cancelled, at the price they were taken at, unlimited copies, Movento MCP included.</li>
          <li><strong className="text-white/80">3-month and yearly subscriptions</strong>: no longer sold since December 29, 2026. Those already taken renew every 3 months or every year until cancelled, at the price and on the terms they were taken at, Movento MCP included.</li>
          <li><strong className="text-white/80">Prompt packs</strong>: no longer sold since December 29, 2026. Those already bought keep their prompts with no time limit, and pick the ones they have left from the library.</li>
          <li><strong className="text-white/80">{SOLO.name} prompt: {eur(SOLO.price)}</strong>, this one prompt, paid once, no subscription. It opens as soon as the payment is confirmed and you keep it with no time limit.</li>
          <li><strong className="text-white/80">Made-to-order prompt: {eur(CUSTOM_ORDER_PRICE)}</strong>, paid once, with no subscription and no access to the library. You describe a site that inspires you or your own site (text and pictures); we write its prompt by hand and deliver it on a private link within {CUSTOM_ORDER_HOURS} hours of payment. A request we cannot fulfil (page out of reach, unlawful content…) is refunded. As the prompt is made to your specifications, the right of withdrawal no longer applies once the work has started (art. L221-28 of the French Consumer Code). You remain responsible for how the prompt is used, including the rights in the texts, pictures and brands you provide or that belong to the original site.</li>
          <li><strong className="text-white/80">Options</strong>, offered right after paying for an access or later from <a href="/account" className="underline underline-offset-4">My account</a>: “We adapt the prompt for you” ({addon("ai")}, which has a prompt of the library rewritten by an AI from a short request, up to {AI_EDITS_INCLUDED} times in total; the text is generated automatically and must be read before use, and a rewrite that fails is not counted), the Freelance kit ({addon("kit")}, templates for quotes, contracts and outreach messages, provided as a starting point and not as legal advice), the Agency licence ({addon("team")}, which opens the access to four more people, each with their own email), “We find your clients” ({addon("leads")}, a search tool that lists local businesses to approach from the public data of OpenStreetMap, up to 10 new searches a day; records may be incomplete and no commercial result is guaranteed) and “{CUSTOM_PROMPTS_INCLUDED} made-to-order prompts” ({addon("custom")}, which gives {CUSTOM_PROMPTS_INCLUDED} requests and can be bought more than once: for each, you give the address of a public web page and we write the prompt that recreates it, delivered on the <a href="/sur-mesure" className="underline underline-offset-4">Made to order</a> page within {CUSTOM_PROMPT_HOURS} hours; a request we cannot handle is given back to you). Each option is paid once. Options only work with an active access, and are withdrawn with it if it is refunded.</li>
          <li><strong className="text-white/80">Movento MCP</strong>, included since December 27, 2026 with lifetime access, the yearly subscription and the 3-month subscription, and since December 29, 2026 with the monthly subscription, those taken before those dates too: a personal key that opens the library from an MCP-compatible tool (Lovable, Claude, Cursor or Codex, for example), up to {MCP_DAILY_PROMPTS} different prompts a day or, with a subscription limited to {MONTHLY_DAILY_COPIES} prompt copies a day, within those {MONTHLY_DAILY_COPIES} copies, counted together with those made on the site. The key is strictly personal: sharing it, or using it to extract, publish or redistribute the prompts, gets it switched off. It only works with an active access. Movento MCP is still sold on its own ({eur(MCP_PRICE)}, paid once) to subscribers whose plan, no longer on sale, does not include it, from <a href="/account" className="underline underline-offset-4">My account</a>; it is then withdrawn if its payment is refunded.</li>
          <li><strong className="text-white/80">Asking for a made-to-order prompt with lifetime access</strong>: the holder of a lifetime access can ask for a made-to-order prompt on the <a href="/sur-mesure" className="underline underline-offset-4">Made-to-order prompts</a> page, for the kind of site they choose. Since January 2, 2027, it is ordered and paid for before it is written, on the terms of the made-to-order prompt above ({eur(CUSTOM_ORDER_PRICE)}, delivered within {CUSTOM_ORDER_HOURS} hours). Free requests made before this change are still handled within {LIFETIME_PROMPT_DAYS} days: a blurred preview of the result is shown on that page, and the holder can unlock the prompt for {eur(CUSTOM_ORDER_PRICE)}, paid once, or leave it. As the prompt is made to their specifications, the right of withdrawal does not apply to its purchase (art. L221-28 of the French Consumer Code). Lifetime accesses bought on December 30 and 31, 2026, which were sold with one made-to-order prompt a month, keep that benefit at no extra cost and with no time limit: the prompt is delivered to them directly, and a request not made is neither carried over nor refunded. A request we cannot fulfil (unlawful content, someone else's brand or site copied as is…) is refused with its reason and can be made again at once. This benefit is personal and does not cover team members.</li>
          <li><strong className="text-white/80">Weekly vote</strong>: the <a href="/vote" className="underline underline-offset-4">Vote</a> page is open to everyone, free of charge. Each person votes once a week, and every vote counts for one. The result guides the choice of the next prompts. Movento may set aside an idea that cannot be made, is unlawful or uses someone else's brand, and several votes by one person.</li>
          <li>Several options in one payment: “We adapt the prompt” and “We find your clients” together for {eur(UPSELL_PAIR_PRICE)}; for a subscriber whose plan does not include Movento MCP, those two and Movento MCP together for {eur(UPSELL_ALL_PRICE)}.</li>
          <li>A one-off offer may propose a plan at a lower price, shown before payment and valid for the time displayed with it.</li>
        </ul>
        <p>Prices are in euros{DOLLARS_ON ? ", or in US dollars for visitors located in the United States, who then pay in that currency (the euro price, converted and rounded)" : ""}, all taxes included. The price that applies is the one shown when you order; a price change never applies to a period already paid.</p>
      </div>
      <div>
        <h2>4. Order and payment</h2>
        <p>Payment is made online by card or another method offered, through {PAYMENT_PROVIDER.name}. Movento never has access to card details.</p>
        <p>When you pay for lifetime access or a subscription, your card (or PayPal account) is saved with {PAYMENT_PROVIDER.name}, which tells you so at payment. It is used for the subscription's renewals and, if you ask for it, to pay in one tap for an option offered later: the amount and the card are shown on the button, and nothing is charged without that tap. You can ask for the saved card to be deleted at any time by writing to {mail}.</p>
      </div>
      <div>
        <h2>5. Access</h2>
        <p>Access opens as soon as the payment is confirmed and is tied to the email used to buy, which opens it again on any device. The library evolves: prompts are added regularly.</p>
      </div>
      <div>
        <h2>6. Subscription and cancellation</h2>
        <p>The subscription renews automatically at each term. You can cancel at any time from <a href="/subscription" className="underline underline-offset-4">My subscription</a> or by email to {mail}. Cancellation takes effect at the end of the period already paid, until which the access stays open; nothing is owed after that.</p>
      </div>
      <div>
        <h2>7. Withdrawal and refunds</h2>
        <p>As the content is digital and delivered at once, the legal 14-day right of withdrawal no longer applies once the access has been used (art. L221-28 of the French Consumer Code). Movento nonetheless refunds any first purchase on request within {LEGAL.refundDays} days, under the <a href="/remboursement" className="underline underline-offset-4">refund policy</a>.</p>
      </div>
      <div>
        <h2>8. Licence</h2>
        <p>Buying gives you the right to use the prompts to build sites, for yourself or for clients, commercial work included. It does not give the right to resell, publish or share the prompts themselves, or to share your access. A shared access or abusive use may be suspended.</p>
      </div>
      <div>
        <h2>9. Liability</h2>
        <p>The prompts are instructions for third-party tools, whose workings and results Movento does not control. Movento commits to providing the access described; its liability cannot exceed the amount paid for the current period.</p>
      </div>
      <div>
        <h2>10. Personal data</h2>
        <p>See the <a href="/confidentialite" className="underline underline-offset-4">privacy policy</a>.</p>
      </div>
      <div>
        <h2>11. Disputes</h2>
        <p>These terms are governed by French law. If something goes wrong, write to {mail} first: we always look for an amicable solution. Consumers may also turn to a consumer mediator, free of charge.</p>
      </div>
      </>,
    },

    remboursement: {
      title: ["Refund policy", "Politique de remboursement"],
      fr: () => <>
      <div>
        <h2>Satisfait ou remboursé {LEGAL.refundDays} jours</h2>
        <p>Si Movento ne te convient pas, tu peux demander le remboursement de ton premier achat (abonnement, accès à vie, pack ou prompt) dans les <strong className="text-white/80">{LEGAL.refundDays} jours</strong> qui suivent le paiement, sans avoir à te justifier. Une option achetée à part se rembourse de la même façon, dans les {LEGAL.refundDays} jours qui suivent son paiement.</p>
      </div>
      <div>
        <h2>Comment demander</h2>
        <p>Écris à <a href={`mailto:${LEGAL.email}`} className="underline underline-offset-4">{LEGAL.email}</a> depuis l'adresse utilisée lors de l'achat, en indiquant la date du paiement. Le remboursement est fait sur le moyen de paiement utilisé, sous 14 jours au plus tard ; l'accès au catalogue est fermé au même moment.</p>
      </div>
      <div>
        <h2>Renouvellements</h2>
        <p>Les périodes suivantes ne sont pas remboursées, mais l'abonnement se résilie à tout moment depuis <a href="/subscription" className="underline underline-offset-4">Mon abonnement</a> : aucun nouveau prélèvement n'a lieu et l'accès reste ouvert jusqu'à la fin de la période payée. Un renouvellement prélevé par erreur, après une résiliation par exemple, est remboursé sur demande.</p>
      </div>
      <div><h2>Vendeur</h2><SellerIdentity /></div>
    
      </>,
      en: () => <>
      <div>
        <h2>{LEGAL.refundDays}-day money back</h2>
        <p>If Movento is not for you, you can ask for a refund of your first purchase (subscription, lifetime access, pack or prompt) within <strong className="text-white/80">{LEGAL.refundDays} days</strong> of payment, without giving a reason. An option bought separately is refunded the same way, within {LEGAL.refundDays} days of its payment.</p>
      </div>
      <div>
        <h2>How to ask</h2>
        <p>Write to {mail} from the email you bought with, and give the date of the payment. The refund goes back to the payment method you used, within 14 days at most; the access to the library is closed at the same time.</p>
      </div>
      <div>
        <h2>Renewals</h2>
        <p>Later periods are not refunded, but you can cancel at any time from <a href="/subscription" className="underline underline-offset-4">My subscription</a>: nothing more is charged and the access stays open until the end of the period paid. A renewal charged by mistake, after a cancellation for example, is refunded on request.</p>
      </div>
      <div><h2>Seller</h2><SellerIdentity /></div>
      </>,
    },

    confidentialite: {
      title: ["Privacy policy", "Politique de confidentialité"],
      fr: () => <>
      <div><h2>Responsable du traitement</h2><SellerIdentity /></div>
      <div>
        <h2>Données collectées</h2>
        <ul>
          <li>Ton <strong className="text-white/80">adresse email</strong>, pour ouvrir et retrouver ton accès.</li>
          <li>Ton <strong className="text-white/80">mot de passe</strong>, conservé uniquement sous forme d'empreinte chiffrée irréversible : personne, pas même Movento, ne peut le lire. Un cookie de connexion, strictement nécessaire, te garde connecté sur ton navigateur pendant 90 jours.</li>
          <li>Les informations de ton <strong className="text-white/80">achat</strong> (offre, date, statut de l'abonnement), pour gérer ton accès et tes remboursements.</li>
          <li>Si ton paiement est refusé et que tu demandes de l'aide : ton <strong className="text-white/80">email</strong> et la raison du refus donnée par Mollie, pour te répondre.</li>
          <li>Si tu demandes un <strong className="text-white/80">prompt gratuit</strong> : ton email, le prompt pris, et si tu as accepté ou non de recevoir nos nouveautés et nos offres.</li>
          <li>Pour un <strong className="text-white/80">prompt sur mesure</strong> : ton email, la description et les images que tu envoies, pour réaliser et livrer ton prompt. Les images sont conservées 120 jours.</li>
          <li>Ton <strong className="text-white/80">vote de la semaine</strong> : tes réponses et le texte que tu écris, rattachés à une empreinte de ton compte ou d'un identifiant aléatoire gardé par ton navigateur, et une empreinte de ton adresse IP pendant 7 jours, pour ne compter chaque personne qu'une fois. Les votes sont effacés au bout d'un an.</li>
          <li>Des <strong className="text-white/80">statistiques de visite anonymes</strong> (Vercel Web Analytics, sans cookie ni profil).</li>
          <li>Si tu arrives par le <strong className="text-white/80">lien d'un partenaire</strong> (adresse en « ?ref= ») : le pays et la ville approximatifs, le type d'appareil, le navigateur, la langue, le site d'où tu viens, les étapes atteintes et l'achat éventuel, rattachés à un identifiant aléatoire, pour mesurer ce que ce lien apporte et rémunérer le partenaire, à qui ton email n'est pas transmis. Aucune adresse IP n'est conservée ; le détail par visiteur est effacé après 180 jours.</li>
          <li>Ton <strong className="text-white/80">prénom, ton email et ton mot de passe</strong> (chiffré, jamais lisible) quand tu crées ton compte au début du questionnaire d'accueil, pour te connecter et retrouver ton accès.</li>
          <li>Ton <strong className="text-white/80">parcours dans le questionnaire d'accueil</strong> : les écrans atteints, tes réponses et la source de ta visite, rattachés à un identifiant aléatoire gardé par ton navigateur, puis à ton compte et à ton achat, pour savoir ce qui t'a amené et améliorer le parcours. Aucune adresse IP n'est conservée.</li>
          <li>L'<strong className="text-white/80">historique de ton utilisation du Studio</strong> (connexions, pages ouvertes, recherches, prospects, sites créés et modifiés), rattaché à ton compte, pour te dépanner et améliorer le service.</li>
        </ul>
        <p>Les données de carte bancaire sont traitées uniquement par {PAYMENT_PROVIDER.name} ; Movento n'y a jamais accès.</p>
      </div>
      <div>
        <h2>Pourquoi</h2>
        <p>Pour exécuter la vente (te donner et gérer ton accès), répondre à tes demandes et t'écrire à propos de Movento : nouveautés et offres. Chaque email contient un lien pour ne plus en recevoir. Tes données ne sont jamais vendues ni utilisées pour de la publicité.</p>
      </div>
      <div>
        <h2>Prestataires</h2>
        <ul>
          <li>Vercel (hébergement du site et statistiques anonymes)</li>
          <li>Upstash (base de données des accès)</li>
          <li>Anthropic (intelligence artificielle de l'option « On adapte le prompt directement pour toi » : la demande que tu saisis et le prompt à adapter lui sont transmis pour produire le texte)</li>
          <li>{PAYMENT_PROVIDER.name} (paiement)</li>
          <li>Telegram (notification interne des ventes au vendeur)</li>
          <li>Brevo (envoi des emails de Movento)</li>
        </ul>
      </div>
      <div>
        <h2>Durée de conservation</h2>
        <p>Le temps de ton accès, puis jusqu'à 3 ans pour répondre à une éventuelle demande ; les données de facturation sont gardées 10 ans, comme la loi l'impose.</p>
      </div>
      <div>
        <h2>Tes droits</h2>
        <p>Tu peux demander l'accès à tes données, leur correction ou leur suppression, en écrivant à <a href={`mailto:${LEGAL.email}`} className="underline underline-offset-4">{LEGAL.email}</a>. Tu peux aussi saisir la CNIL (cnil.fr).</p>
      </div>
      <div>
        <h2>Stockage local</h2>
        <p>Le site enregistre ton email dans ton navigateur (localStorage) pour garder ton accès ouvert. Aucun cookie publicitaire n'est utilisé.</p>
      </div>
    
      </>,
      en: () => <>
      <div><h2>Who is responsible</h2><SellerIdentity /></div>
      <div>
        <h2>What we collect</h2>
        <ul>
          <li>Your <strong className="text-white/80">email</strong>, to open your access and find it again.</li>
          <li>Your <strong className="text-white/80">password</strong>, kept only as an irreversible hash: nobody, not even Movento, can read it. A sign-in cookie, strictly necessary, keeps you signed in on your browser for 90 days.</li>
          <li>The details of your <strong className="text-white/80">purchase</strong> (plan, date, subscription status), to manage your access and refunds.</li>
          <li>If your payment is refused and you ask for help: your <strong className="text-white/80">email</strong> and the reason Mollie gives, to write back to you.</li>
          <li>If you ask for a <strong className="text-white/80">free prompt</strong>: your email, the prompt taken, and whether or not you agreed to receive our news and offers.</li>
          <li>For a <strong className="text-white/80">made-to-order prompt</strong>: your email, the description and the pictures you send, to write and deliver it. Pictures are kept for 120 days.</li>
          <li>Your <strong className="text-white/80">weekly vote</strong>: your answers and what you write, tied to a fingerprint of your account or of a random identifier kept by your browser, and a fingerprint of your IP address for 7 days, so that each person is counted once. Votes are erased after a year.</li>
          <li><strong className="text-white/80">Anonymous visit statistics</strong> (Vercel Web Analytics, no cookie, no profile).</li>
          <li>If you come through a <strong className="text-white/80">partner's link</strong> (an address with “?ref=”): approximate country and city, type of device, browser, language, the site you came from, the steps reached and any purchase, tied to a random identifier, to measure what the link brings and pay the partner, who never receives your email. No IP address is kept; the detail per visitor is erased after 180 days.</li>
          <li>Your <strong className="text-white/80">first name, email and password</strong> (hashed, never readable) when you create your account at the start of the welcome questionnaire.</li>
          <li>Your <strong className="text-white/80">answers to the welcome questionnaire</strong>, the screens reached and where you came from, tied to a random identifier kept by your browser, then to your account and purchase, to understand what brought you and improve it. No IP address is kept.</li>
          <li>The <strong className="text-white/80">history of your use of the Studio</strong> (sign-ins, pages opened, searches, prospects, sites created and edited), tied to your account, to help you and improve the service.</li>
        </ul>
        <p>Card details are handled only by {PAYMENT_PROVIDER.name}; Movento never has access to them.</p>
      </div>
      <div>
        <h2>Why</h2>
        <p>To carry out the sale (open and manage your access), answer your requests and write to you about Movento: what is new and offers. Every email has a link to stop receiving them. Your data is never sold or used for advertising.</p>
      </div>
      <div>
        <h2>Service providers</h2>
        <ul>
          <li>Vercel (hosting and anonymous statistics)</li>
          <li>Upstash (access database)</li>
          <li>Anthropic (the AI behind the option “We adapt the prompt for you”: your request and the prompt to adapt are sent to it to produce the text)</li>
          <li>{PAYMENT_PROVIDER.name} (payment)</li>
          <li>Telegram (internal sale notices to the seller)</li>
          <li>Brevo (sending Movento's emails)</li>
        </ul>
      </div>
      <div>
        <h2>How long</h2>
        <p>For as long as your access lasts, then up to 3 years to answer any request; invoicing data is kept for 10 years, as French law requires.</p>
      </div>
      <div>
        <h2>Your rights</h2>
        <p>You can ask to see your data, have it corrected or deleted, by writing to {mail}. You can also contact the French data protection authority, the CNIL (cnil.fr).</p>
      </div>
      <div>
        <h2>Local storage</h2>
        <p>The site saves your email in your browser (localStorage) to keep your access open. No advertising cookie is used.</p>
      </div>
      </>,
    },

    "mentions-legales": {
      title: ["Legal notice", "Mentions légales"],
      fr: () => <>
      <div><h2>1. Éditeur du site</h2><p>Le site movento.dev est édité par :</p><SellerIdentity /></div>
      <div><h2>2. Hébergement</h2><p>Vercel Inc., 340 S Lemon Ave #4133, Walnut, CA 91789, États-Unis. vercel.com</p></div>
      <div><h2>3. Propriété intellectuelle</h2><p>Les contenus de Movento (textes, prompts, visuels, structure) appartiennent à l'éditeur et sont protégés par le droit de la propriété intellectuelle. Toute reproduction, même partielle, est interdite sans accord préalable. Ce que tu as le droit de faire des prompts achetés est décrit dans les <a href="/cgv" className="underline underline-offset-4">conditions générales de vente</a>.</p></div>
      <div><h2>4. Données personnelles et cookies</h2><p>Movento garde ton email dans ton navigateur pour laisser ton accès ouvert, et mesure sa fréquentation avec Vercel Web Analytics, sans cookie ni profil. Aucun cookie publicitaire. Le détail est dans la <a href="/confidentialite" className="underline underline-offset-4">politique de confidentialité</a>.</p></div>
      <div><h2>5. Paiement</h2><p>Les paiements sont traités par {PAYMENT_PROVIDER.name}. Movento n'a jamais accès aux données de carte. Un abonnement se résilie à tout moment depuis <a href="/subscription" className="underline underline-offset-4">Mon abonnement</a>.</p></div>
      <div><h2>6. Contact</h2><p>Pour toute question : {mail}</p></div>
      </>,
      en: () => <>
      <div><h2>1. Publisher</h2><p>The website movento.dev is published by:</p><SellerIdentity /></div>
      <div><h2>2. Hosting</h2><p>Vercel Inc., 340 S Lemon Ave #4133, Walnut, CA 91789, United States. vercel.com</p></div>
      <div><h2>3. Intellectual property</h2><p>The content of Movento (texts, prompts, visuals, structure) belongs to the publisher and is protected by intellectual property law. Any reproduction, even partial, is forbidden without prior agreement. What you may do with the prompts you buy is set out in the <a href="/cgv" className="underline underline-offset-4">terms of sale</a>.</p></div>
      <div><h2>4. Personal data and cookies</h2><p>Movento keeps your email in your browser to leave your access open, and measures its audience with Vercel Web Analytics, with no cookie and no profile. No advertising cookie. The detail is in the <a href="/confidentialite" className="underline underline-offset-4">privacy policy</a>.</p></div>
      <div><h2>5. Payment</h2><p>Payments are handled by {PAYMENT_PROVIDER.name}. Movento never has access to card details. A subscription can be cancelled at any time from <a href="/subscription" className="underline underline-offset-4">My subscription</a>.</p></div>
      <div><h2>6. Contact</h2><p>Any question: {mail}</p></div>
      </>,
    },
  };

  const { title, fr: French, en: English } = PAGES[page];
  return (
    <main className="min-h-screen bg-black text-[#FAFAFA]">
      {nav}
      <article className="relative z-10 mx-auto max-w-[720px] px-6 pb-16 pt-10 sm:pt-16">
        <h1 className="text-[clamp(2.1rem,5.4vw,3.4rem)] font-[380] leading-[1.02] tracking-[-0.05em] text-[#FAFAFA]">{title[fr ? 1 : 0]}</h1>
        <p className="mt-4 text-[14px] leading-6 text-white/55">{fr ? `Mis à jour le ${UPDATED.fr}.` : `Last updated ${UPDATED.en}. This is a translation: the French version is the one that applies.`}</p>
        <div className="mt-10 space-y-9 text-[15px] leading-7 text-white/65 [&_h2]:mb-2.5 [&_h2]:text-[17px] [&_h2]:font-medium [&_h2]:tracking-[-0.02em] [&_h2]:text-[#FAFAFA] [&_li+li]:mt-2 [&_li]:ml-5 [&_li]:list-disc [&_p+p]:mt-3">{fr ? <French /> : <English />}</div>
      </article>
      {footer}
    </main>
  );
}
