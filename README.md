
orité, différence exacte avec l'officiel |
| `docs/API-USAGE.md` | utiliser le client d'API généré |
| `docs/MAQUETTE-ECARTS.md` | écarts entre maquettes, contrat et
 interface |
| `docs/PARCOURS-INSCRIPTION.md` | parcours d'inscription et de
paiement |
| `docs/ARCHITECTURE.md` | arborescence et analyse du squelette
|
| `docs/maquettes/` | maquettes (images) et `INDEX.md` |
| `docs/charte/` | charte graphique |
| `docs/captures/` | captures d'écran de référence |

---

## Production Yowyob

`docker-compose.prod.yml` déploie uniquement le frontend sur le
réseau Traefik externe `yowyob`.
Le `.env` réel est installé sur le serveur par Ansible avec le m
ode `0600` et n'est jamais commité.
La clé Kernel reste côté serveur dans le BFF ; elle ne doit jama
is porter le préfixe `NEXT_PUBLIC_`.

**Avant toute mise en production** : ne pas définir `AUTH_PROVID
ER=fake` ni `ALLOW_FAKE_AUTH`, laisser `ENABLE_DEV_UI` vide, ren
seigner `DRISSMAN_API_URL`, trancher la question du `basePath`.
