import classNames from "classnames";
import { Icon, IconType } from "@components/common/icon";

export type BadgeVariant =
  "primary" | "secondary" | "success" | "danger" | "warning" | "info";

const BADGE_BASE_CLASSES = "badge rounded-pill fw-normal";

export const BADGE_VARIANT_CLASSES: Record<BadgeVariant, string> = {
  primary:
    "bg-primary-subtle text-primary-emphasis border border-primary-subtle",
  secondary:
    "bg-body-tertiary text-secondary-emphasis border border-light-subtle",
  success:
    "bg-success-subtle text-success-emphasis border border-success-subtle",
  danger: "bg-danger-subtle text-danger-emphasis border border-danger-subtle",
  warning:
    "bg-warning-subtle text-warning-emphasis border border-warning-subtle",
  info: "bg-info-subtle text-info-emphasis border border-info-subtle",
};

type BadgeProps = JSX.IntrinsicElements["span"] & {
  text: string;
  variant?: BadgeVariant;
  icon?: IconType;
  tooltip?: string;
};

export function Badge({
  text,
  variant = "secondary",
  icon,
  tooltip,
  className,
  ...rest
}: BadgeProps) {
  const showHint = Boolean(tooltip || rest["aria-label"]);

  return (
    <span
      {...rest}
      className={classNames(
        BADGE_BASE_CLASSES,
        BADGE_VARIANT_CLASSES[variant],
        {
          "d-inline-flex align-items-center gap-1": icon,
          "hint--bottom": showHint,
        },
        className,
      )}
      data-hint={tooltip}
    >
      {icon && <Icon icon={icon} inline />}
      {text}
    </span>
  );
}
