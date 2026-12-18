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
  light: "btn-light",
  dark: "btn-dark",
  link: "btn-link",
};

type ButtonProps = Omit<JSX.IntrinsicElements["button"], "children" | "ref"> & {
  text?: string;
  variant?: ButtonVariant;
  icon?: IconType;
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
  const hasMultipleItems = !!(
    (text && (icon || badgeText)) ||
    (icon && badgeText)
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
        },
        className,
      )}
    >
      {loading ? (
        <Spinner />
      ) : (
        <>
          {icon && <Icon icon={icon} inline />}
          {text && <span className={textClassName}>{text}</span>}
          {badgeText && <Badge text={badgeText} variant={badgeVariant} />}
        </>
      )}
    </button>
  );
}
