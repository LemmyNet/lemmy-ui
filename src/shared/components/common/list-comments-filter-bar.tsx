import { I18NextService } from "@services/I18NextService";
import { showLocal } from "@utils/app";
import { Choice, PostOrCommentType } from "@utils/types";
import {
  CommentSortType,
  CommunityId,
  CommunityView,
  GetSiteResponse,
  ListingType,
  MyUserInfo,
  PersonId,
} from "lemmy-js-client";
import { FeedFiltersDropdown } from "./feed-filters-dropdown";
import { FilterChipSelect } from "./filter-chip-select";
import { Icon, Spinner } from "./icon";
import { ListingTypeDropdown } from "./listing-type-dropdown";
import { CommentSortDropdown } from "./sort-dropdown";
import { Interval } from "./time-interval-filter";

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
  // If this is passed, its a community type feed
  communityView?: CommunityView;
  // If this is passed, its a search type
  search?: SearchProps;
  myUserInfo?: MyUserInfo;
  postOrCommentType?: PostOrCommentType;
  defaultTime?: Interval;
  showFilters?: boolean;
  onListingTypeChange: (listingType: ListingType) => void;
  onSortChange: (sort: CommentSortType) => void;
  onTimeIntervalChange: (interval: Interval) => void;
  onPostOrCommentTypeChange?: (val: PostOrCommentType) => void;
  onResetFilters: () => void;
};

export function ListCommentsFilterBar({
  listingType,
  sort,
  time,
  siteRes,
  communityView,
  search,
  myUserInfo,
  postOrCommentType,
  defaultTime,
  showFilters = true,
  onListingTypeChange,
  onSortChange,
  onTimeIntervalChange,
  onPostOrCommentTypeChange,
  onResetFilters,
}: ListCommentsFilterBarProps) {
  const hideTimeSelect = sort === "new" || sort === "old";
  const showFiltersButton =
    showFilters &&
    (!hideTimeSelect || !!(postOrCommentType && onPostOrCommentTypeChange));

  return (
    <>
      <div className="col">
        <CommentSortDropdown
          currentOption={sort}
          onSelect={onSortChange}
          showLabel
        />
      </div>
      {!communityView && (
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
      )}
      {showFiltersButton && (
        <div className="col">
          <FeedFiltersDropdown
            postOrCommentType={postOrCommentType}
            onPostOrCommentTypeChange={onPostOrCommentTypeChange}
            time={time}
            hideTime={hideTimeSelect}
            onTimeIntervalChange={onTimeIntervalChange}
            showPostToggles={false}
            onReset={onResetFilters}
            defaultTime={defaultTime}
          />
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
            <div className="input-group input-group-sm">
              <input
                type="text"
                className="form-control form-control-sm"
                defaultValue={search.searchTerm ?? ""}
                placeholder={`${I18NextService.i18n.t("search")}...`}
                aria-label={I18NextService.i18n.t("search")}
                required
                minLength={1}
                onInput={e => search.onSearchTermChange(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-sm btn-light btn-outline-secondary"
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
