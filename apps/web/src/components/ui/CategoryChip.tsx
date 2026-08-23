import Link from "next/link";
import styles from "./ui.module.css";
import { CategoryIcon } from "./CategoryIcon";

export function CategoryChip({
  href,
  label,
  icon,
  active = false,
}: {
  href: string;
  label: string;
  icon?: string;
  active?: boolean;
}) {
  return (
    <Link href={href} className={`${styles.chip} ${active ? styles.chipActive : ""}`}>
      {icon && <CategoryIcon name={icon} size={14} />}
      {label}
    </Link>
  );
}
