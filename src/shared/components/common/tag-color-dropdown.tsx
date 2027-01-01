import { BADGE_VARIANT_CLASSES, BadgeVariant } from "@components/ui/badge";
import classNames from "classnames";
import { TagColor } from "lemmy-js-client";
import { FilterChipDropdown, FilterOption } from "./filter-chip-dropdown";
import { match } from "ts-pattern";

type TagColorDropdownProps = {
  currentOption: TagColor;
  onSelect: (val: TagColor) => void;
  className?: string;
};

// There are actually 10 color options in the back end, but squash these down
const tagColorOptions: FilterOption<TagColor>[] = [
  { noI18n: "1", value: "color01", className: BADGE_VARIANT_CLASSES.secondary },
  { noI18n: "2", value: "color02", className: BADGE_VARIANT_CLASSES.primary },
  { noI18n: "3", value: "color03", className: BADGE_VARIANT_CLASSES.info },
  { noI18n: "4", value: "color04", className: BADGE_VARIANT_CLASSES.success },
  { noI18n: "5", value: "color05", className: BADGE_VARIANT_CLASSES.warning },
  { noI18n: "6", value: "color06", className: BADGE_VARIANT_CLASSES.danger },
];

export function tagColorToBadgeVariant(tagColor: TagColor): BadgeVariant {
  return match(tagColor)
    .returnType<BadgeVariant>()
    .with("color02", () => "primary")
    .with("color03", () => "info")
    .with("color04", () => "success")
    .with("color05", () => "warning")
    .with("color06", () => "danger")
    .with(
      "color01",
      "color07",
      "color08",
      "color09",
      "color10",
      () => "secondary",
    )
    .exhaustive();
}

export function TagColorDropdown({
  currentOption,
  onSelect,
  className,
}: TagColorDropdownProps) {
  const variant = tagColorToBadgeVariant(currentOption);
  const classes = classNames(className, BADGE_VARIANT_CLASSES[variant]);

  return (
    <FilterChipDropdown
      allOptions={tagColorOptions}
      label={"color"}
      currentOption={tagColorOptions.find(t => t.value === currentOption)}
      onSelect={onSelect}
      className={classes}
    />
  );
}
