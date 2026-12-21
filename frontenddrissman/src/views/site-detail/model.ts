export const TABS = [
  { key: "a-propos", label: "À propos" },
  { key: "offres", label: "Offres" },
  { key: "sites", label: "Sites" },
  { key: "horaires", label: "Horaires et contacts" },
  { key: "equipe", label: "Équipe" },
  { key: "vehicules", label: "Véhicules" },
  { key: "avis", label: "Avis" },
  { key: "faq", label: "FAQ" }
] as const;

export type SiteTab = (typeof TABS)[number]["key"];

export const parseTab = (value: unknown): SiteTab => TABS.find(tab => tab.key === value)?.key ?? "a-propos";
