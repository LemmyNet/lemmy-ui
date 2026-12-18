import { I18NextService } from "@services/I18NextService";
import { showLocal } from "@utils/app";
import { Choice, PostOrCommentType } from "@utils/types";
import {
  CommunityId,
  CommunityView,
  GetSiteResponse,
  ListingType,
  MyUserInfo,
  PersonId,
  PostListingMode,
  PostSortType,
} from "lemmy-js-client";
import { FeedFiltersDropdown } from "./feed-filters-dropdown";
import { FilterChipSelect } from "./filter-chip-select";
import { Icon, Spinner } from "./icon";
import { ListingTypeDropdown } from "./listing-type-dropdown";
import { PostListingModeDropdown } from "./post-listing-mode-dropdown";
import { RssAlternateLink } from "./rss-links";
import { PostSortDropdown } from "./sort-dropdown";
import { Interval } from "./time-interval-filter";

type SearchProps = {
  searchTerm: string | undefined;
  loading: boolean;
  titleOnly: boolean;
  urlOnly: boolean;
  communitySearchOptions: Choice[];
  selectedCommunityId: CommunityId | undefined;
  creatorSearchOptions: Choice[];
  selectedCreatorId: PersonId | undefined;
  onSearchTermChange: (val: string) => void;
  onTitleOnlyChange: (titleOnly: boolean) => void;
  onUrlOnlyChange: (urlOnly: boolean) => void;
  onCommunitySearch: (val: string) => Promise<void>;
  onCommunitySelect: (choice?: Choice) => void;
  onCreatorSearch: (val: string) => Promise<void>;
  onCreatorSelect: (choice?: Choice) => void;
  onSearch: () => Promise<void>;
};

type ListPostsFilterBarProps = {
  listingType: ListingType;
  listingMode: PostListingMode;
  sort: PostSortType;
  time: Interval;
  siteRes: GetSiteResponse;
  myUserInfo: MyUserInfo | undefined;
  // If this is passed, its a community type feed
  communityView: CommunityView | undefined;
  communityTagId: number | undefined;
  // If this is passed, its a search type
  search?: SearchProps;
  postOrCommentType?: PostOrCommentType;
  showHidden: boolean;
  showRead: boolean;
  hidePostsWithMedia?: boolean;
  defaultTime?: Interval;
  defaultShowHidden?: boolean;
  defaultShowRead?: boolean;
  defaultHidePostsWithMedia?: boolean;
  showFilters?: boolean;
  onSortChange: (sort: PostSortType) => void;
  onListingTypeChange: (listingType: ListingType) => void;
  onListingModeChange: (listingMode: PostListingMode) => void;
  onTimeIntervalChange: (interval: Interval) => void;
  onPostOrCommentTypeChange?: (val: PostOrCommentType) => void;
  onShowHiddenChange: (hidden: boolean) => void;
  onHideReadChange: (hideRead: boolean) => void;
  onHidePostsWithMediaChange: (hidePostsWithMedia: boolean) => void;
  onCommunityTagIdChange: (id: string) => void;
  onResetFilters: () => void;
};

export function ListPostsFilterBar({
  siteRes,
  myUserInfo,
  listingType,
  listingMode,
  sort,
  time,
  postOrCommentType,
  showHidden,
  showRead,
  communityView,
  communityTagId,
  search,
  hidePostsWithMedia,
  defaultTime,
  defaultShowHidden,
  defaultShowRead,
  defaultHidePostsWithMedia,
  showFilters = true,
  onSortChange,
  onListingTypeChange,
  onListingModeChange,
  onTimeIntervalChange,
  onPostOrCommentTypeChange,
  onShowHiddenChange,
  onHideReadChange,
  onHidePostsWithMediaChange,
  onCommunityTagIdChange,
  onResetFilters,
}: ListPostsFilterBarProps) {
  const hideTimeSelect = sort === "new" || sort === "old";
  const tags = communityView?.tags;
  // Lemmy does not support RSS feeds for search queries
  const showRssAlternate = !search;

  return (
    <>
      <div className="col">
        <PostSortDropdown
          currentOption={sort}
          onSelect={onSortChange}
          showLabel
        />
      </div>
      {/* No need to show the listing types for community feeds */}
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
      <div className="col">
        <PostListingModeDropdown
          currentOption={listingMode}
          onSelect={onListingModeChange}
          showLabel
        />
      </div>
      {showFilters && (
        <div className="col">
          <FeedFiltersDropdown
            postOrCommentType={postOrCommentType}
            onPostOrCommentTypeChange={onPostOrCommentTypeChange}
            tags={tags}
            communityTagId={communityTagId}
            onCommunityTagIdChange={onCommunityTagIdChange}
            time={time}
            hideTime={hideTimeSelect}
            onTimeIntervalChange={onTimeIntervalChange}
            myUserInfo={myUserInfo}
            showPostToggles
            showHidden={showHidden}
            onShowHiddenChange={onShowHiddenChange}
            showRead={showRead}
            onHideReadChange={onHideReadChange}
            hidePostsWithMedia={hidePostsWithMedia}
            onHidePostsWithMediaChange={onHidePostsWithMediaChange}
            searchTitleOnly={search?.titleOnly}
            onSearchTitleOnlyChange={search?.onTitleOnlyChange}
            searchUrlOnly={search?.urlOnly}
            onSearchUrlOnlyChange={search?.onUrlOnlyChange}
            onReset={onResetFilters}
            defaultTime={defaultTime}
            defaultShowHidden={defaultShowHidden}
            defaultShowRead={defaultShowRead}
            defaultHidePostsWithMedia={defaultHidePostsWithMedia}
          />
        </div>
      )}
      {showRssAlternate && (
        <RssAlternateLink
          listingType={listingType}
          sort={sort}
          community={communityView?.community}
          feedToken={myUserInfo?.my_feed_token}
        />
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
