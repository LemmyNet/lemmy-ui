import {
  Community,
  CommunityId,
  CommunityView,
  GetSiteResponse,
  ListingType,
  MyUserInfo,
  PersonId,
  PostListingMode,
  PostSortType,
} from "lemmy-js-client";
import { Interval, TimeIntervalFilter } from "./time-interval-filter";
import { ExpandChipCheckbox, FilterChipCheckbox } from "./filter-chip-checkbox";
import { PostListingModeDropdown } from "./post-listing-mode-dropdown";
import { ListingTypeDropdown } from "./listing-type-dropdown";
import { PostSortDropdown } from "./sort-dropdown";
import {
  allRSSUrl,
  communityRSSUrl,
  hasFollows,
  localRSSUrl,
  showLocal,
  subscribedRSSUrl,
} from "@utils/app";
import { getQueryString } from "@utils/helpers";
import { relTags } from "@utils/config";
import { Icon, Spinner } from "./icon";
import { I18NextService } from "@services/I18NextService";
import { CommunityTagDropdown } from "./community-tag-dropdown";
import { FilterChipSelect } from "./filter-chip-select";
import { Choice } from "@utils/types";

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
  // If this is passed, it means its a community type feed
  communityView: CommunityView | undefined;
  communityTagId: number | undefined;
  // If this is passed, its a search type
  search?: SearchProps;
  showHidden: boolean;
  showRead: boolean;
  hidePostsWithMedia?: boolean;
  showSubscribedMobile: boolean;
  // If this it undefined, don't even show the button
  showSidebarMobile: boolean | undefined;
  selectButtonsHidden: boolean;
  onShowSubscribedMobile: (show: boolean) => void;
  onShowSidebarMobile: (show: boolean) => void;
  onSortChange: (sort: PostSortType) => void;
  onListingTypeChange: (listingType: ListingType) => void;
  onListingModeChange: (listingMode: PostListingMode) => void;
  onTimeIntervalChange: (interval: Interval) => void;
  onHideSelectButtons: () => void;
  onShowHiddenChange: (hidden: boolean) => void;
  onHideReadChange: (hideRead: boolean) => void;
  onHidePostsWithMediaChange: (hidePostsWithMedia: boolean) => void;
  onCommunityTagIdChange: (id: string) => void;
};
export function ListPostsFilterBar({
  siteRes,
  myUserInfo,
  listingType,
  listingMode,
  sort,
  time,
  showHidden,
  showRead,
  communityView,
  communityTagId,
  search,
  hidePostsWithMedia,
  showSubscribedMobile,
  showSidebarMobile,
  selectButtonsHidden,
  onShowSubscribedMobile,
  onShowSidebarMobile,
  onSortChange,
  onListingTypeChange,
  onListingModeChange,
  onTimeIntervalChange,
  onHideSelectButtons,
  onShowHiddenChange,
  onHideReadChange,
  onHidePostsWithMediaChange,
  onCommunityTagIdChange,
}: ListPostsFilterBarProps) {
  const hideTimeSelect = sort === "new" || sort === "old";
  const tags = communityView?.tags;

  return (
    <>
      {/* Only show these two selects on mobile */}
      {/* No need to show subscribed for community feeds */}
      {hasFollows(myUserInfo) && !communityView && (
        <div className="d-block d-md-none col">
          <ExpandChipCheckbox
            option="subscribed"
            isChecked={showSubscribedMobile}
            onCheck={onShowSubscribedMobile}
          />
        </div>
      )}
      {showSidebarMobile !== undefined && (
        <div className="d-block d-md-none col">
          <ExpandChipCheckbox
            option="sidebar"
            isChecked={showSidebarMobile}
            onCheck={onShowSidebarMobile}
          />
        </div>
      )}
      {/* The non-mobile selects */}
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
      {tags && tags.length > 0 && (
        <div className="col">
          <CommunityTagDropdown
            tags={tags}
            currentOption={communityTagId?.toString() ?? "0"}
            onSelect={onCommunityTagIdChange}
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
      {!hideTimeSelect && (
        <div className="col">
          <TimeIntervalFilter interval={time} onChange={onTimeIntervalChange} />
        </div>
      )}
      <div className="col">
        {getRss(
          listingType,
          sort,
          communityView?.community,
          siteRes.my_feed_token,
        )}
      </div>
      {myUserInfo && (
        <button
          className="col btn btn-ghost"
          aria-label={I18NextService.i18n.t(
            selectButtonsHidden ? "expand" : "collapse",
          )}
          onClick={onHideSelectButtons}
        >
          <Icon icon={`chevrons-${selectButtonsHidden ? "down" : "up"}`} />
        </button>
      )}
      {/* The search-related things */}
      {search && (
        <>
          <div className="col">
            <FilterChipCheckbox
              option={"title_only"}
              isChecked={search.titleOnly}
              onCheck={search.onTitleOnlyChange}
            />
          </div>
          <div className="col">
            <FilterChipCheckbox
              option={"url_only"}
              isChecked={search.urlOnly}
              onCheck={search.onUrlOnlyChange}
            />
          </div>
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
      {myUserInfo && !selectButtonsHidden && (
        <div className="row row-cols-auto align-items-center g-1">
          <div className="col">
            <FilterChipCheckbox
              option={"show_hidden_posts"}
              isChecked={showHidden ?? false}
              onCheck={onShowHiddenChange}
            />
          </div>
          <div className="col">
            <FilterChipCheckbox
              option={"hide_read_posts"}
              isChecked={!(showRead ?? false)}
              onCheck={onHideReadChange}
            />
          </div>
          <div
            className="col"
            data-tippy-content={I18NextService.i18n.t("hide_memes_description")}
          >
            <FilterChipCheckbox
              option={"hide_memes"}
              isChecked={hidePostsWithMedia ?? false}
              onCheck={onHidePostsWithMediaChange}
            />
          </div>
        </div>
      )}
    </>
  );
}

function getRss(
  listingType: ListingType,
  sort: PostSortType,
  community?: Community,
  feedToken?: string,
) {
  let rss: string | undefined = undefined;

  const queryString = getQueryString({ sort });
  if (community) {
    rss = communityRSSUrl(community, sort);
  } else {
    switch (listingType) {
      case "all": {
        rss = allRSSUrl(queryString);
        break;
      }
      case "local": {
        rss = localRSSUrl(queryString);
        break;
      }
      case "subscribed": {
        rss = feedToken ? subscribedRSSUrl(feedToken, queryString) : undefined;
        break;
      }
    }
  }

  return (
    rss && (
      <>
        <a href={rss} rel={relTags} title="RSS">
          <Icon icon="rss" classes="text-muted small" />
        </a>
        <link rel="alternate" type="application/atom+xml" href={rss} />
      </>
    )
  );
}
