import {
  GetSiteResponse,
  MultiCommunityListingType,
  MultiCommunitySortType,
} from "lemmy-js-client";
import { showLocal } from "@utils/app";
import { MultiCommunitiesSortDropdown } from "./sort-dropdown";
import { MultiCommunityListingTypeDropdown } from "./multi-community-listing-type-dropdown";

type ListMultiCommunitiesFilterBarProps = {
  listingType: MultiCommunityListingType;
  sort: MultiCommunitySortType;
  siteRes: GetSiteResponse;
  onListingTypeChange: (listingType: MultiCommunityListingType) => void;
  onSortChange: (sort: MultiCommunitySortType) => void;
};
export function ListMultiCommunitiesFilterBar({
  listingType,
  sort,
  siteRes,
  onListingTypeChange,
  onSortChange,
}: ListMultiCommunitiesFilterBarProps) {
  return (
    <>
      <div className="col">
        <MultiCommunityListingTypeDropdown
          currentOption={listingType}
          showLocal={showLocal(siteRes)}
          showSubscribed
          onSelect={onListingTypeChange}
        />
      </div>
      <div className="col">
        <MultiCommunitiesSortDropdown
          currentOption={sort}
          onSelect={onSortChange}
          showLabel
        />
      </div>
    </>
  );
}
