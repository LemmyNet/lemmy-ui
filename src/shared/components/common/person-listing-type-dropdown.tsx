import { PersonListingType } from "lemmy-js-client";
import { FilterChipDropdown, FilterOption } from "./filter-chip-dropdown";

const options: FilterOption<PersonListingType>[] = [
  { value: "all", i18n: "all" },
  { value: "local", i18n: "local" },
];

type PersonListingTypeDropdownProps = {
  currentOption: PersonListingType;
  showLocal: boolean;
  onSelect: (val: PersonListingType) => void;
  className?: string;
};

export function PersonListingTypeDropdown({
  currentOption,
  showLocal,
  onSelect,
  className,
}: PersonListingTypeDropdownProps) {
  let filteredOptions = options;

  if (!showLocal) {
    filteredOptions = filteredOptions.filter(o => "local" !== o.value);
  }

  return (
    <FilterChipDropdown
      label={"type"}
      allOptions={filteredOptions}
      currentOption={filteredOptions.find(t => t.value === currentOption)}
      onSelect={onSelect}
      className={className}
    />
  );
}
