import {
  CommunitySortType,
  GetSiteResponse,
  ListingType,
  MyUserInfo,
} from "lemmy-js-client";
import { ListingTypeDropdown } from "./listing-type-dropdown";
import { showLocal } from "@utils/app";
import { CommunitiesSortDropdown } from "./sort-dropdown";

type GetCommunitiesFilterBarProps = {
  listingType: ListingType;
  sort: CommunitySortType;
  siteRes: GetSiteResponse;
  myUserInfo?: MyUserInfo;
  onListingTypeChange: (listingType: ListingType) => void;
  onSortChange: (sort: CommunitySortType) => void;
};
export function GetCommunitiesFilterBar({
  listingType,
  sort,
  siteRes,
  myUserInfo,
  onListingTypeChange,
  onSortChange,
}: GetCommunitiesFilterBarProps) {
  return (
    <>
      <div className="col">
        <ListingTypeDropdown
          currentOption={listingType}
          showLocal={showLocal(siteRes)}
          showSubscribed
          showSuggested={
            !!siteRes.site_view.local_site.suggested_multi_community_id
          }
          myUserInfo={myUserInfo}
          showLabel
          onSelect={onListingTypeChange}
        />
      </div>
      <div className="col">
        <CommunitiesSortDropdown
          currentOption={sort}
          onSelect={onSortChange}

          showLabel
        />
      </div>
    </>
  );
}
