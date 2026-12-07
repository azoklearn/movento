// The same choices drive the onboarding and the first actions in the Studio plan.
export const outreachChoices = {
  availability: [
    { id: "one", label: "Environ 1 h", action: "Réserve un créneau d’une heure cette semaine. Consacre la première moitié au repérage et la seconde aux prises de contact." },
    { id: "three", label: "Environ 3 h", action: "Bloque trois créneaux d’une heure cette semaine : un pour choisir les commerces, un pour préparer les aperçus et un pour les contacter." },
    { id: "five", label: "5 h ou plus", action: "Prévois une heure sur cinq jours cette semaine et garde le dernier créneau pour les relances." },
  ],
  obstacle: [
    { id: "leads", label: "Choisir les bons commerces", action: "Commence avec trois commerces de ta ville. Vérifie pour chacun s’il a déjà un site avant de préparer un aperçu." },
    { id: "message", label: "Engager la conversation", action: "Choisis une fiche prospect et prépare une première phrase qui mentionne un détail précis du commerce." },
    { id: "price", label: "Annoncer mon prix", action: "Prépare une offre écrite avec ton prix, les pages livrées et le délai. Garde-la sous la main pour ton premier échange." },
    { id: "ready", label: "Je suis prêt à démarrer" },
  ],
  channel: [
    { id: "visit", label: "Passer en boutique", action: "Passe au commerce à une heure calme avec l’aperçu sur ton téléphone." },
    { id: "phone", label: "Appeler", action: "Prépare le script d’appel et demande au responsable si tu peux lui envoyer l’aperçu." },
    { id: "written", label: "Écrire un message", action: "Personnalise le message de la fiche prospect et joins le lien vers l’aperçu." },
  ],
};

export function outreachChoice(key, value) {
  return outreachChoices[key].find((item) => item.id === value);
}
