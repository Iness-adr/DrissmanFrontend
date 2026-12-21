import { Mail, MailOpen } from "lucide-react";
import Link from "next/link";
import { getNotifications } from "@/entities/notification/server";
import { formatDateTime } from "@/shared/lib";
import { EmptyState, Pagination, pageStyles as styles } from "@/shared/ui";

const PAGE_SIZE = 10;

export async function NotificationsPage({ unreadOnly, page }: { unreadOnly: boolean; page: number }) {
  const result = await getNotifications(unreadOnly, page, PAGE_SIZE);
  const href = (target: number) => `/notifications?${new URLSearchParams({ ...(unreadOnly ? { nonlues: "1" } : {}), ...(target ? { page: String(target) } : {}) })}`;
  return (
    <div className={styles.page}>
      <h1>Notifications</h1>
      <nav aria-label="Filtre des notifications">
        <ul className={styles.row}>
          <li>
            <Link href="/notifications" aria-current={unreadOnly ? undefined : "page"}>
              Toutes
            </Link>
          </li>
          <li>
            <Link href="/notifications?nonlues=1" aria-current={unreadOnly ? "page" : undefined}>
              Non lues
            </Link>
          </li>
        </ul>
      </nav>
      {result.items.length === 0 ? (
        <EmptyState title="Aucune notification" description={unreadOnly ? "Vous avez tout lu." : "Vos notifications apparaîtront ici."} />
      ) : (
        <>
          <ul className={styles.list} aria-label="Liste des notifications">
            {result.items.map(item => {
              const Icon = item.readAt ? MailOpen : Mail;
              return (
                <li key={item.id} className={styles.panel}>
                  <h2>{item.title}</h2>
                  <p>{item.body}</p>
                  <p>
                    <Icon size={16} aria-hidden="true" focusable="false" /> {item.readAt ? "Lue" : "Non lue"} • {formatDateTime(item.createdAt)}
                  </p>
                </li>
              );
            })}
          </ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={result.totalItems} hrefFor={href} />
        </>
      )}
    </div>
  );
}
