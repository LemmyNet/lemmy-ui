import { CommunityVisibility } from "lemmy-js-client";
import { FilterChipDropdown, FilterOption } from "./filter-chip-dropdown";
import { Icon } from "./icon";
import { communityVisibilityHelpUrl, relTags } from "@utils/config";
import { I18NextService } from "@services/I18NextService";

const options: FilterOption<CommunityVisibility>[] = [
  { value: "public", i18n: "community_visibility_public" },
  { value: "unlisted", i18n: "community_visibility_unlisted" },
  {
    value: "local_only_public",
    i18n: "community_visibility_local_only_public",
  },
  {
    value: "local_only_private",
    i18n: "community_visibility_local_only_private",
  },
  { value: "private", i18n: "community_visibility_private" },
];

type CommunityVisibilityDropdownProps = {
  currentOption: CommunityVisibility;
  onSelect: (val: CommunityVisibility) => void;
  className?: string;
};
export function CommunityVisibilityDropdown({
  currentOption,
  onSelect,
  className,
}: CommunityVisibilityDropdownProps) {
  return (
    <div className="d-flex align-items-center">
      <FilterChipDropdown
        allOptions={options}
        currentOption={options.find(t => t.value === currentOption)}
        onSelect={onSelect}
        className={className}
      >
        <VisibilityHelp />
      </FilterChipDropdown>
    </div>
  );
}

function VisibilityHelp() {
  return (
    <a
      className="dropdown-item text-xs d-flex align-items-center justify-content-between gap-2"
      href={communityVisibilityHelpUrl}
      rel={relTags}
    >
      <span>{I18NextService.i18n.t("community_visibility_help")}</span>
      <Icon icon="help-circle" classes="icon-inline flex-shrink-0" />
    </a>
  );
}
