import { BADGE_VARIANT_CLASSES, BadgeVariant } from "@components/ui/badge";
import classNames from "classnames";
import { TagColor } from "lemmy-js-client";
import { FilterChipDropdown, FilterOption } from "./filter-chip-dropdown";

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
  switch (tagColor) {
    case "color02":
      return "primary";
    case "color03":
      return "info";
    case "color04":
      return "success";
    case "color05":
      return "warning";
    case "color06":
      return "danger";
    case "color01":
    case "color07":
    case "color08":
    case "color09":
    case "color10":
      return "secondary";
  }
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
