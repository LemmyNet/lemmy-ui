import classNames from "classnames";
import { Badge, BadgeVariant } from "@components/ui/badge";
import { Icon, IconType } from "@components/common/icon";

const LABEL_BASE_CLASSES = "form-label small fw-medium mb-1";

type LabelProps = Omit<JSX.IntrinsicElements["label"], "children"> & {
  text: string;
  icon?: IconType;
  infoText?: string;
  badgeText?: string;
  badgeVariant?: BadgeVariant;
};

export function Label({
  text,
  icon,
  infoText,
  badgeText,
  badgeVariant = "secondary",
  className,
  ...rest
}: LabelProps) {
  const hasAddon = !!(icon || infoText || badgeText);
  return (
    <label
      {...rest}
      className={classNames(LABEL_BASE_CLASSES, className, {
        "d-inline-flex align-items-center gap-1": hasAddon,
      })}
    >
      {icon && <Icon icon={icon} inline />}
      {text}
      {infoText && (
        <span className="hint--bottom" data-hint={infoText}>
          <Icon icon="info" inline />
        </span>
      )}
      {badgeText && <Badge text={badgeText} variant={badgeVariant} />}
    </label>
  );
}
