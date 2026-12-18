import { PostListingMode } from "lemmy-js-client";
import { FilterChipDropdown, FilterOption } from "./filter-chip-dropdown";

const options: FilterOption<PostListingMode>[] = [
  { value: "list", i18n: "list", icon: "list" },
  { value: "card", i18n: "card", icon: "layout" },
  { value: "small_card", i18n: "small_card", icon: "align-justify" },
];

type PostListingModeDropdownProps = {
  currentOption: PostListingMode;
  onSelect: (val: PostListingMode) => void;
  showLabel: boolean;
  className?: string;
};
export function PostListingModeDropdown({
  currentOption,
  onSelect,
  showLabel,
  className,
}: PostListingModeDropdownProps) {
  return (
    <FilterChipDropdown
      label={showLabel ? "view" : undefined}
      header="view"
      hideButtonText
      allOptions={options}
      currentOption={options.find(t => t.value === currentOption)}
      onSelect={onSelect}
      className={className}
    />
  );
}
