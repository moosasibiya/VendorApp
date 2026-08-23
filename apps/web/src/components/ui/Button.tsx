import Link from "next/link";
import styles from "./ui.module.css";

type Variant = "primary" | "outline" | "ghost" | "icon";
type Size = "md" | "sm";

const VARIANT_CLASS: Record<Variant, string> = {
  primary: styles.btnPrimary,
  outline: styles.btnOutline,
  ghost: styles.btnGhost,
  icon: styles.btnIcon,
};

type CommonProps = {
  children: React.ReactNode;
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  className?: string;
  ariaLabel?: string;
};

type ButtonAsLink = CommonProps & {
  href: string;
  onClick?: never;
  type?: never;
  disabled?: never;
};

type ButtonAsButton = CommonProps & {
  href?: undefined;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
};

export function Button(props: ButtonAsLink | ButtonAsButton) {
  const { children, variant = "primary", size = "md", fullWidth = false, className, ariaLabel } = props;
  const classes = [
    styles.btn,
    VARIANT_CLASS[variant],
    size === "sm" ? styles.btnSm : "",
    fullWidth ? styles.btnFullWidth : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  if ("href" in props && props.href) {
    return (
      <Link href={props.href} className={classes} aria-label={ariaLabel}>
        {children}
      </Link>
    );
  }

  const buttonProps = props as ButtonAsButton;
  return (
    <button
      type={buttonProps.type ?? "button"}
      onClick={buttonProps.onClick}
      disabled={buttonProps.disabled}
      className={`${classes} ${buttonProps.disabled ? styles.btnDisabled : ""}`}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}
