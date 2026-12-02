import {
  GetSiteResponse,
  MyUserInfo,
  PersonListingType,
  PersonSortType,
} from "lemmy-js-client";
import { showLocal } from "@utils/app";
import { PersonSortDropdown } from "./sort-dropdown";
import { PersonListingTypeDropdown } from "./person-listing-type-dropdown";

type ListPersonsFilterBarProps = {
  listingType: PersonListingType;
  sort: PersonSortType;
  siteRes: GetSiteResponse;
  myUserInfo?: MyUserInfo;
  onListingTypeChange: (listingType: PersonListingType) => void;
  onSortChange: (sort: PersonSortType) => void;
};
export function ListPersonsFilterBar({
  listingType,
  sort,
  siteRes,
  onListingTypeChange,
  onSortChange,
}: ListPersonsFilterBarProps) {
  return (
    <>
      <div className="col">
        <PersonListingTypeDropdown
          currentOption={listingType}
          showLocal={showLocal(siteRes)}
          onSelect={onListingTypeChange}
        />
      </div>
      <div className="col">
        <PersonSortDropdown
          currentOption={sort}
          onSelect={onSortChange}

          showLabel
        />
      </div>
    </>
  );
}
