import { Mail, MailOpen } from "lucide-react";
import Link from "next/link";
import { getNotifications } from "@/entities/notification/server";
import { MarkAllRead } from "@/features/mark-notifications-read";
import { formatRelative } from "@/shared/lib";
import { dashboardStyles, EmptyState, Pagination, pageStyles } from "@/shared/ui";
import styles from "./NotificationsPage.module.css";

const PAGE_SIZE = 10;

export async function NotificationsPage({ unreadOnly, page }: { unreadOnly: boolean; page: number }) {
  const [result, all, unread] = await Promise.all([getNotifications(unreadOnly, page, PAGE_SIZE), getNotifications(false, 0, 1), getNotifications(true, 0, 1)]);
  const href = (target: number) => `/notifications?${new URLSearchParams({ ...(unreadOnly ? { nonlues: "1" } : {}), ...(target ? { page: String(target) } : {}) })}`;
  return (
    <div className={pageStyles.page}>
      <header className={pageStyles.row}>
        <h1>Notifications</h1>
        {unread.totalItems > 0 ? <MarkAllRead /> : null}
      </header>
      <nav aria-label="Filtre des notifications">
        <ul className={dashboardStyles.tabs}>
          <li>
            <Link href="/notifications" aria-current={unreadOnly ? undefined : "page"}>
              Toutes ({all.totalItems})
            </Link>
          </li>
          <li>
            <Link href="/notifications?nonlues=1" aria-current={unreadOnly ? "page" : undefined}>
              Non lues ({unread.totalItems})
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
                <li key={item.id} className={item.readAt ? undefined : styles.unread}>
                  <Icon size={22} aria-hidden="true" focusable="false" />
                  <div>
                    <h2>{item.title}</h2>
                    <p>{item.body}</p>
                  </div>
                  <p className={styles.when}>
                    <time dateTime={item.createdAt}>{formatRelative(item.createdAt)}</time>
                    <span>{item.readAt ? "Lue" : "Non lue"}</span>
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
