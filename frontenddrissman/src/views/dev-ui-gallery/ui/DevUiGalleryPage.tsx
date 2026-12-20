"use client";

import { useMemo, useState } from "react";
import { STATUS_TABLE } from "@/shared/theme";
import {
  Alert,
  Button,
  Card,
  Checkbox,
  DataTable,
  EmptyState,
  ErrorState,
  Field,
  FileUpload,
  Modal,
  Pagination,
  Select,
  Skeleton,
  StatusBadge,
  Stepper,
  Tabs,
  ToastProvider,
  useToast,
  type DataTableColumn,
  type SortState
} from "@/shared/ui";
import styles from "./DevUiGalleryPage.module.css";

type EnrollmentRow = { id: string; student: string; status: string; amount: number };

const FIRST_NAMES = ["Aïcha", "Brice", "Carine", "Didier", "Estelle", "Francis", "Gisèle", "Hervé"];
const ROW_STATUSES = ["ACTIVE", "PENDING", "INCOMPLETE", "REFUSED", "COMPLETE"];

// Données fictives. `serverPage` imite ce que fera le backend (tri, puis découpage) : le composant, lui,
// ne trie ni ne découpe jamais.
const ALL_ROWS: EnrollmentRow[] = Array.from({ length: 23 }, (_, index) => ({
  id: String(index + 1),
  student: `${FIRST_NAMES[index % FIRST_NAMES.length] ?? "Élève"} ${index + 1}`,
  status: ROW_STATUSES[index % ROW_STATUSES.length] ?? "PENDING",
  amount: 15000 + index * 5000
}));

function serverPage(sort: SortState | null, page: number, size: number): EnrollmentRow[] {
  const sorted = [...ALL_ROWS];
  if (sort) {
    const key = sort.field as keyof EnrollmentRow;
    sorted.sort((a, b) => (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * (sort.direction === "asc" ? 1 : -1));
  }
  return sorted.slice(page * size, page * size + size);
}

const amountFormat = new Intl.NumberFormat("fr-FR");

const COLUMNS: DataTableColumn<EnrollmentRow>[] = [
  { key: "student", header: "Élève", render: row => row.student, sortable: true },
  { key: "status", header: "Statut", render: row => <StatusBadge status={row.status} />, sortable: true },
  { key: "amount", header: "Montant dû", render: row => `${amountFormat.format(row.amount)} XAF`, sortable: true, align: "end" }
];

const SCENARIOS = [
  { value: "normal", label: "Données" },
  { value: "loading", label: "Chargement" },
  { value: "empty", label: "Aucun résultat" },
  { value: "error", label: "Erreur" }
];

const UPLOAD_ACCEPT = ["application/pdf", "image/jpeg", "image/png"];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      {children}
    </section>
  );
}

function TableDemo() {
  const [scenario, setScenario] = useState("normal");
  const [sort, setSort] = useState<SortState | null>(null);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const rows = useMemo(() => (scenario === "empty" ? [] : serverPage(sort, page, size)), [scenario, sort, page, size]);

  return (
    <div className={styles.stack}>
      <Select label="Scénario" options={SCENARIOS} value={scenario} onChange={event => setScenario(event.target.value)} />
      <DataTable
        caption="Inscriptions du site (exemple)"
        columns={COLUMNS}
        rows={rows}
        getRowId={row => row.id}
        sort={sort}
        onSortChange={next => {
          setSort(next);
          setPage(0);
        }}
        loading={scenario === "loading"}
        error={scenario === "error"}
        onRetry={() => setScenario("normal")}
        emptyTitle="Aucune inscription"
        emptyDescription="Les inscriptions des élèves apparaîtront ici."
        pagination={
          scenario === "error"
            ? undefined
            : {
                page,
                size,
                totalItems: scenario === "empty" ? 0 : ALL_ROWS.length,
                onPageChange: setPage,
                onSizeChange: nextSize => {
                  setSize(nextSize);
                  setPage(0);
                }
              }
        }
      />
    </div>
  );
}

function ToastDemo() {
  const toast = useToast();
  return (
    <div className={styles.row}>
      <Button variant="tertiary" onClick={() => toast.show({ variant: "success", message: "Le paiement a été enregistré." })}>
        Succès
      </Button>
      <Button variant="tertiary" onClick={() => toast.show({ variant: "info", message: "Votre dossier est en cours d'examen." })}>
        Information
      </Button>
      <Button variant="tertiary" onClick={() => toast.show({ variant: "warning", message: "L'échéance arrive dans 3 jours." })}>
        Avertissement
      </Button>
      <Button variant="tertiary" onClick={() => toast.show({ variant: "error", message: "Le paiement a échoué. Réessayez." })}>
        Erreur
      </Button>
    </div>
  );
}

function ModalDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Ouvrir la fenêtre
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Confirmer le paiement"
        footer={
          <>
            <Button variant="tertiary" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button variant="primary" onClick={() => setOpen(false)}>
              Payer 45 000 XAF
            </Button>
          </>
        }
      >
        <p>Vous allez payer la deuxième échéance de votre formation. Cette action ne peut pas être annulée.</p>
      </Modal>
    </>
  );
}

export function DevUiGalleryPage() {
  const [tab, setTab] = useState("infos");
  const [paginationPage, setPaginationPage] = useState(4);
  const [checked, setChecked] = useState(true);

  return (
    <ToastProvider>
      <main className={styles.page}>
        <h1>Composants Drissman</h1>
        <p className={styles.intro}>Page de développement : tous les composants de <code>shared/ui</code> et leurs états. Elle n&apos;existe pas en production.</p>

        <Section id="buttons" title="Boutons">
          <p className={styles.note}>Un seul bouton orange par zone : l&apos;action principale.</p>
          <div className={styles.row}>
            <Button variant="primary">Valider l&apos;inscription</Button>
            <Button variant="secondary">Voir le dossier</Button>
            <Button variant="tertiary">Annuler</Button>
          </div>
          <h3 className={styles.subtitle}>États</h3>
          <div className={styles.row}>
            <Button variant="primary" loading>
              Enregistrement
            </Button>
            <Button variant="primary" disabled>
              Principal désactivé
            </Button>
            <Button variant="secondary" disabled>
              Secondaire désactivé
            </Button>
            <Button variant="tertiary" disabled>
              Tertiaire désactivé
            </Button>
          </div>
        </Section>

        <Section id="forms" title="Champs de formulaire">
          <div className={styles.grid}>
            <Field label="Nom complet" placeholder="Ex. Aïcha Ngono" help="Tel qu'il figure sur votre pièce d'identité." />
            <Field label="Téléphone" type="tel" required defaultValue="12" error="Le numéro doit contenir 9 chiffres." />
            <Field label="Adresse e-mail" type="email" defaultValue="aicha@example.com" validMessage="Adresse valide." />
            <Field label="Matricule" defaultValue="ENR-0042" disabled help="Attribué automatiquement." />
            <Select
              label="Catégorie de permis"
              placeholder="Choisir…"
              defaultValue=""
              options={[
                { value: "B", label: "Permis B (voiture)" },
                { value: "A", label: "Permis A (moto)" },
                { value: "C", label: "Permis C (poids lourd)" }
              ]}
              help="Une seule catégorie par inscription."
            />
            <Select label="Site" error="Choisissez un site." defaultValue="" placeholder="Choisir…" options={[{ value: "dla", label: "Douala – Akwa" }]} />
            <div className={styles.stack}>
              <Checkbox label="J'accepte les conditions générales" checked={checked} onChange={event => setChecked(event.target.checked)} help="Lien vers les conditions dans la version finale." />
              <Checkbox label="Recevoir les rappels par SMS" defaultChecked={false} />
              <Checkbox label="Option indisponible" disabled />
              <Checkbox label="J'ai lu le règlement" error="Vous devez accepter le règlement." />
            </div>
          </div>
        </Section>

        <Section id="alerts" title="Alertes">
          <div className={styles.stack}>
            <Alert variant="success" title="Inscription enregistrée">
              Votre dossier a été transmis au secrétariat.
            </Alert>
            <Alert variant="info" title="Information">
              Les séances sont planifiées par le gérant du site.
            </Alert>
            <Alert variant="warning" title="Action nécessaire">
              Il manque une photo d&apos;identité dans votre dossier.
            </Alert>
            <Alert variant="error" title="Paiement refusé" onDismiss={() => undefined}>
              L&apos;opérateur a refusé la transaction. Aucun montant n&apos;a été débité.
            </Alert>
          </div>
        </Section>

        <Section id="statuses" title="Statuts">
          <p className={styles.note}>Un statut est toujours dit par une icône et un libellé, jamais par la couleur seule. « Proposition » : valeur à valider (docs/DECISIONS.md).</p>
          <ul className={styles.statuses}>
            {Object.entries(STATUS_TABLE).map(([value, definition]) => (
              <li key={value}>
                <StatusBadge status={value} />
                <code>{value}</code>
                {definition.origin === "proposal" ? <span className={styles.proposal}>proposition</span> : null}
              </li>
            ))}
            <li>
              <StatusBadge status="VALEUR_INCONNUE" />
              <code>VALEUR_INCONNUE</code>
            </li>
          </ul>
        </Section>

        <Section id="cards" title="Cartes">
          <div className={styles.grid}>
            <Card as="article">
              <h3>Auto-école Horizon</h3>
              <p>Douala – Akwa. Permis B et A.</p>
              <StatusBadge status="ACTIVE" />
            </Card>
            <Card as="article" selected>
              <h3>Offre sélectionnée</h3>
              <p>Permis B – 24 séances de conduite.</p>
              <StatusBadge status="PUBLISHED" />
            </Card>
          </div>
        </Section>

        <Section id="tabs" title="Onglets">
          <Tabs
            label="Dossier de l'élève"
            value={tab}
            onValueChange={setTab}
            tabs={[
              { id: "infos", label: "Informations", content: <p>Identité, contact et pièces du dossier.</p> },
              { id: "payments", label: "Paiements", content: <p>Échéancier et reçus.</p> },
              { id: "lessons", label: "Séances", content: <p>Planning et quotas.</p> },
              { id: "history", label: "Historique (indisponible)", content: null, disabled: true }
            ]}
          />
        </Section>

        <Section id="stepper" title="Étapes">
          <div className={styles.stack}>
            <Stepper label="Étapes de l'inscription" current={1} steps={[{ label: "Identité", description: "Vos informations" }, { label: "Pièces", description: "Documents à fournir" }, { label: "Paiement", description: "Première échéance" }, { label: "Confirmation" }]} />
          </div>
        </Section>

        <Section id="table" title="Tableau de données et pagination">
          <p className={styles.note}>Tri et pagination demandés à un « serveur » simulé : le tableau ne trie ni ne découpe lui-même.</p>
          <TableDemo />
          <h3 className={styles.subtitle}>Pagination seule (beaucoup de pages)</h3>
          <Pagination page={paginationPage} size={20} totalItems={600} onPageChange={setPaginationPage} />
        </Section>

        <Section id="upload" title="Dépôt de fichier">
          <div className={styles.grid}>
            <FileUpload label="Pièce d'identité" accept={UPLOAD_ACCEPT} maxSizeBytes={5 * 1024 * 1024} onChange={() => undefined} />
            <FileUpload label="Justificatifs (plusieurs fichiers)" accept={UPLOAD_ACCEPT} maxSizeBytes={5 * 1024 * 1024} multiple maxFiles={3} help="3 fichiers au maximum." onChange={() => undefined} />
            <FileUpload label="Dépôt désactivé" accept={UPLOAD_ACCEPT} maxSizeBytes={5 * 1024 * 1024} disabled onChange={() => undefined} />
          </div>
        </Section>

        <Section id="states" title="États vide, erreur et chargement">
          <div className={styles.grid}>
            <EmptyState title="Aucun site" description="Ajoutez le premier site de votre auto-école pour commencer." action={<Button variant="primary">Ajouter un site</Button>} />
            <ErrorState onRetry={() => undefined} />
            <Card as="section" aria-busy="true" aria-label="Chargement d'une carte">
              <div className={styles.stack}>
                <Skeleton variant="circle" />
                <Skeleton width="60%" />
                <Skeleton />
                <Skeleton variant="rect" />
              </div>
            </Card>
          </div>
        </Section>

        <Section id="overlays" title="Fenêtre modale et notifications">
          <div className={styles.stack}>
            <div className={styles.row}>
              <ModalDemo />
            </div>
            <h3 className={styles.subtitle}>Notifications</h3>
            <ToastDemo />
          </div>
        </Section>
      </main>
    </ToastProvider>
  );
}
