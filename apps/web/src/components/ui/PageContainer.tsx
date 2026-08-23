import styles from "./ui.module.css";

export function PageContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`${styles.container} ${className ?? ""}`}>{children}</div>;
}
