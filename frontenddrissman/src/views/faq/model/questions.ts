// Réponses rédigées à partir des règles du contrat d'API : à faire valider avant mise en ligne.
export const THEMES = [
  { id: "general", label: "Général" },
  { id: "offres", label: "Offres" },
  { id: "paiements", label: "Paiements" },
  { id: "examens", label: "Examens" },
  { id: "auto-ecoles", label: "Auto-écoles" }
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

export const QUESTIONS: { theme: ThemeId; question: string; answer: string }[] = [
  { theme: "general", question: "Comment m’inscrire dans une auto-école ?", answer: "Cherchez une auto-école, choisissez une offre, demandez un devis, puis déposez vos pièces et soumettez votre dossier." },
  { theme: "general", question: "Quelles pièces dois-je fournir ?", answer: "La liste dépend de la catégorie de permis. Elle vous est indiquée pendant l’inscription, et le secrétariat vérifie chaque pièce." },
  { theme: "general", question: "Quand mon inscription devient-elle active ?", answer: "Lorsque votre dossier est complet et la première échéance payée, l’auto-école peut activer votre inscription." },
  { theme: "general", question: "Puis-je réserver moi-même une séance ?", answer: "Non. Le gérant de l’auto-école planifie les séances ; vous les consultez dans votre planning." },
  { theme: "general", question: "Que faire si je ne peux pas venir à une séance ?", answer: "Signalez votre absence depuis votre planning. Si vous prévenez au moins 24 h avant et déposez un justificatif dans les 48 h, vos heures vous sont rendues. Sinon, la retenue prévue par votre offre s’applique ; l’auto-école peut décider de vous rendre ces heures." },
  { theme: "general", question: "Comment changer mon mot de passe ?", answer: "Votre compte est géré par le service de connexion : le changement se fait depuis ce service." },
  { theme: "offres", question: "Comment comparer des offres ?", answer: "Ajoutez des offres au comparateur : le prix, les minutes de code et de conduite et l’échéancier s’affichent côte à côte." },
  { theme: "offres", question: "Combien de temps un devis reste-t-il valable ?", answer: "La date de fin de validité est écrite sur le devis. Passé cette date, demandez-en un nouveau." },
  { theme: "paiements", question: "Quand mon paiement est-il pris en compte ?", answer: "Seulement quand il est confirmé comme réussi. Revenir sur le site après le paiement ne suffit pas : le statut affiché fait foi." },
  { theme: "paiements", question: "Puis-je payer en plusieurs fois ?", answer: "Cela dépend de l’offre : son échéancier est affiché avant que vous vous engagiez." },
  { theme: "paiements", question: "Où trouver mon reçu ?", answer: "Dans « Paiements », chaque paiement réussi propose son reçu à télécharger." },
  { theme: "examens", question: "Les frais d’examen sont-ils compris dans le prix ?", answer: "Cela dépend de l’offre : sa fiche indique si les frais d’examen sont compris ou à prévoir en plus." },
  { theme: "auto-ecoles", question: "Comment inscrire mon auto-école ?", answer: "Depuis « Pour les auto-écoles », choisissez un forfait, renseignez votre établissement et déposez votre agrément. Notre équipe étudie la demande." },
  { theme: "auto-ecoles", question: "Puis-je changer d’auto-école ?", answer: "Adressez-vous d’abord à votre auto-école : les conditions d’annulation figurent dans votre contrat." }
];
