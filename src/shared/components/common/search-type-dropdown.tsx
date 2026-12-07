import { FilterChipDropdown, FilterOption } from "./filter-chip-dropdown";

// Don't use SearchType from lemmy-js-client, because it includes all, and will be deprecated
export type SearchTypeNoAll =
  | "comments"
  | "posts"
  | "communities"
  | "users"
  | "multi_communities"
  | "resolve";

const options: FilterOption<SearchTypeNoAll>[] = [
  { value: "comments", i18n: "comments" },
  { value: "posts", i18n: "posts" },
  { value: "communities", i18n: "communities" },
  { value: "users", i18n: "users" },
  { value: "multi_communities", i18n: "multi_communities" },
  { value: "resolve", i18n: "remote_object" },
];

type SearchTypeDropdownProps = {
  currentOption: SearchTypeNoAll;
  onSelect: (val: SearchTypeNoAll) => void;
  className?: string;
};
export function SearchTypeDropdown({
  currentOption,
  onSelect,
  className,
}: SearchTypeDropdownProps) {
  return (
    <FilterChipDropdown
      allOptions={options}
      currentOption={options.find(t => t.value === currentOption)}
      onSelect={onSelect}
      className={className}
    />
  );
}
