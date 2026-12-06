import {
  CommunitySortType,
  GetSiteResponse,
  ListingType,
  MyUserInfo,
} from "lemmy-js-client";
import { ListingTypeDropdown } from "./listing-type-dropdown";
import { showLocal } from "@utils/app";
import { CommunitiesSortDropdown } from "./sort-dropdown";
import { FilterChipCheckbox } from "./filter-chip-checkbox";
import { I18NextService } from "@services/I18NextService";
import { Icon, Spinner } from "./icon";
import { Interval, TimeIntervalFilter } from "./time-interval-filter";

type SearchProps = {
  searchTerm: string | undefined;
  loading: boolean;
  titleOnly: boolean;
  onSearchTermChange: (val: string) => void;
  onTitleOnlyChange: (titleOnly: boolean) => void;
  onSearch: () => Promise<void>;
};

type ListCommunitiesFilterBarProps = {
  listingType: ListingType;
  sort: CommunitySortType;
  time: Interval;
  siteRes: GetSiteResponse;
  myUserInfo?: MyUserInfo;
  // If this is passed, its a search type
  search?: SearchProps;
  onListingTypeChange: (listingType: ListingType) => void;
  onTimeIntervalChange: (interval: Interval) => void;
  onSortChange: (sort: CommunitySortType) => void;
};
export function ListCommunitiesFilterBar({
  listingType,
  sort,
  time,
  siteRes,
  myUserInfo,
  search,
  onListingTypeChange,
  onSortChange,
  onTimeIntervalChange,
}: ListCommunitiesFilterBarProps) {
  const hideTimeSelect = sort === "new" || sort === "old";

  return (
    <>
      <div className="col">
        <CommunitiesSortDropdown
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
          myUserInfo={myUserInfo}
          showLabel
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
            <FilterChipCheckbox
              option={"community_title_only"}
              isChecked={search.titleOnly}
              onCheck={search.onTitleOnlyChange}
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
