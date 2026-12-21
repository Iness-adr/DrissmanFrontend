import styles from "./PageBanner.module.css";

/** Bandeau des pages d'aide (maquettes 08, 09) : titre sur une photo, assombrie pour rester lisible. */
export function PageBanner({ title, text, image }: { title: string; text: string; image: string }) {
  return (
    <header className={styles.banner} style={{ "--banner-image": `url("${image}")` } as React.CSSProperties}>
      <h1>{title}</h1>
      <p>{text}</p>
    </header>
  );
}
