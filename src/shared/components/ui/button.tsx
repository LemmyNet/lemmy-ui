import classNames from "classnames";
import { RefObject } from "inferno";
import { Icon, IconType, Spinner } from "@components/common/icon";
import { Badge, BadgeVariant } from "@components/ui/badge";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "success"
  | "danger"
  | "warning"
  | "info"
  | "light"
  | "dark"
  | "link";

const BUTTON_BASE_CLASSES = "btn btn-sm";

export const BUTTON_VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  success: "btn-success",
  danger: "btn-danger",
  warning: "btn-warning",
  info: "btn-info",
  light: "btn-light border-light-subtle",
  dark: "btn-dark",
  link: "btn-link",
};

type ButtonProps = Omit<JSX.IntrinsicElements["button"], "children" | "ref"> & {
  text?: string;
  variant?: ButtonVariant;
  icon?: IconType;
  secondaryText?: string;
  trailingIcon?: IconType;
  loading?: boolean;
  textClassName?: string;
  badgeText?: string;
  badgeVariant?: BadgeVariant;
  buttonRef?: RefObject<HTMLButtonElement>;
};

export function Button({
  text,
  variant = "secondary",
  icon,
  secondaryText,
  trailingIcon,
  loading = false,
  textClassName,
  badgeText,
  badgeVariant = "secondary",
  type = "button",
  disabled,
  className,
  buttonRef,
  ...rest
}: ButtonProps) {
  const hasTrailing = !!(secondaryText || trailingIcon);
  const hasMultipleItems = !!(
    (text && (icon || badgeText || hasTrailing)) ||
    (icon && (badgeText || hasTrailing)) ||
    (secondaryText && trailingIcon)
  );

  return (
    <button
      {...rest}
      ref={buttonRef}
      type={type}
      disabled={disabled || loading}
      className={classNames(
        BUTTON_BASE_CLASSES,
        BUTTON_VARIANT_CLASSES[variant],
        {
          "d-inline-flex align-items-center gap-1": hasMultipleItems,
          "overflow-hidden": hasTrailing,
        },
        className,
      )}
    >
      {loading ? (
        <Spinner />
      ) : (
        <>
          {icon && <Icon icon={icon} inline />}
          {text && (
            <span
              className={classNames(
                { "flex-shrink-0": hasTrailing },
                textClassName,
              )}
            >
              {text}
            </span>
          )}
          {badgeText && <Badge text={badgeText} variant={badgeVariant} />}
          {hasTrailing && (
            <span className="d-inline-flex align-items-center gap-1 ms-auto text-body-secondary overflow-hidden">
              {secondaryText && (
                <span className="text-truncate">{secondaryText}</span>
              )}
              {trailingIcon && (
                <Icon icon={trailingIcon} inline classes="flex-shrink-0" />
              )}
            </span>
          )}
        </>
      )}
    </button>
  );
}
