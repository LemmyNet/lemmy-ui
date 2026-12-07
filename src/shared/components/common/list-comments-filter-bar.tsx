import {
  CommentSortType,
  CommunityId,
  GetSiteResponse,
  ListingType,
  MyUserInfo,
  PersonId,
} from "lemmy-js-client";
import { Interval, TimeIntervalFilter } from "./time-interval-filter";
import { ListingTypeDropdown } from "./listing-type-dropdown";
import { showLocal } from "@utils/app";
import { CommentSortDropdown } from "./sort-dropdown";
import { Choice } from "@utils/types";
import { FilterChipSelect } from "./filter-chip-select";
import { I18NextService } from "@services/I18NextService";
import { Icon, Spinner } from "./icon";

type SearchProps = {
  searchTerm: string | undefined;
  loading: boolean;
  communitySearchOptions: Choice[];
  selectedCommunityId: CommunityId | undefined;
  creatorSearchOptions: Choice[];
  selectedCreatorId: PersonId | undefined;
  onSearchTermChange: (val: string) => void;
  onCommunitySearch: (val: string) => Promise<void>;
  onCommunitySelect: (choice?: Choice) => void;
  onCreatorSearch: (val: string) => Promise<void>;
  onCreatorSelect: (choice?: Choice) => void;
  onSearch: () => Promise<void>;
};

type ListCommentsFilterBarProps = {
  listingType: ListingType;
  sort: CommentSortType;
  time: Interval;
  siteRes: GetSiteResponse;
  // If this is passed, its a search type
  search?: SearchProps;
  myUserInfo?: MyUserInfo;
  onListingTypeChange: (listingType: ListingType) => void;
  onSortChange: (sort: CommentSortType) => void;
  onTimeIntervalChange: (interval: Interval) => void;
};
export function ListCommentsFilterBar({
  listingType,
  sort,
  time,
  siteRes,
  search,
  myUserInfo,
  onListingTypeChange,
  onSortChange,
  onTimeIntervalChange,
}: ListCommentsFilterBarProps) {
  const hideTimeSelect = sort === "new" || sort === "old";

  return (
    <>
      <div className="col">
        <CommentSortDropdown
          currentOption={sort}
          onSelect={onSortChange}
          showLabel
        />
      </div>
      <div className="col">
        <ListingTypeDropdown
          currentOption={listingType}
          showLocal={showLocal(siteRes)}
          showSubscribed
          showSuggested={
            !!siteRes.site_view.local_site.suggested_multi_community_id
          }
          showLabel
          myUserInfo={myUserInfo}
          onSelect={onListingTypeChange}
        />
      </div>
      {!hideTimeSelect && (
        <div className="col">
          <TimeIntervalFilter interval={time} onChange={onTimeIntervalChange} />
        </div>
      )}
      {/* The search-related things */}
      {search && (
        <>
          <div className="col">
            <FilterChipSelect
              label={"all_communities"}
              showSingleDeselect
              multiple={false}
              allOptions={search.communitySearchOptions}
              selectedOptions={
                search.selectedCommunityId
                  ? [search.selectedCommunityId.toString()]
                  : []
              }
              onSearch={search.onCommunitySearch}
              onSelect={val => search.onCommunitySelect(val.at(0))}
            />
          </div>
          <div className="col">
            <FilterChipSelect
              label={"all_creators"}
              showSingleDeselect
              multiple={false}
              allOptions={search.creatorSearchOptions}
              selectedOptions={
                search.selectedCreatorId
                  ? [search.selectedCreatorId.toString()]
                  : []
              }
              onSearch={search.onCreatorSearch}
              onSelect={val => search.onCreatorSelect(val.at(0))}
            />
          </div>
          <form
            className="col"
            onSubmit={async e => {
              e.preventDefault();
              await search.onSearch();
            }}
          >
            <div className="input-group">
              <input
                type="text"
                className="form-control"
                defaultValue={search.searchTerm ?? ""}
                placeholder={`${I18NextService.i18n.t("search")}...`}
                aria-label={I18NextService.i18n.t("search")}
                required
                minLength={1}
                onInput={e => search.onSearchTermChange(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-light btn-outline-secondary"
                aria-label={I18NextService.i18n.t("search")}
              >
                {search.loading ? <Spinner /> : <Icon icon="search" />}
              </button>
            </div>
          </form>
        </>
      )}
    </>
  );
}
