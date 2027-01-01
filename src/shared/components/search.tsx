import {
  commentsToFlatNodes,
  commentToFlatNode,
  communityToChoice,
  enableNsfw,
  handleWarnComment,
  handleWarnPost,
  personToChoice,
  searchCommunities,
  searchUsers,
  setIsoData,
  WithHead,
} from "@utils/app";
import { debounce, getIdFromString } from "@utils/helpers";

import { Choice, RouteData } from "@utils/types";
import { Component } from "inferno";
import {
  ListingType,
  PostView,
  PaginationCursor,
  MyUserInfo,
  PostSortType,
  PostListingMode,
  PagedResponse,
  CommentView,
  CommentSortType,
  CommunityView,
  CommunitySortType,
  MultiCommunitySortType,
  MultiCommunityView,
  MultiCommunityListingType,
  PersonView,
  PersonListingType,
  PersonSortType,
  ResolveObjectView,
} from "lemmy-js-client";
import { I18NextService } from "../services";
import {
  HttpService,
  LOADING_REQUEST,
  RequestState,
} from "../services/HttpService";
import { htmlTags } from "./common/html-tags";
import { RouteComponentProps, RouterContext } from "inferno-router";
import {
  SearchTypeDropdown,
  SearchTypeNoAll,
} from "./common/search-type-dropdown";
import { ListPostsFilterBar } from "./common/list-posts-filter-bar";
import {
  ALL_TIME_INTERVAL,
  Interval,
  intervalToSeconds,
} from "./common/time-interval-filter";
import { IRoutePropsWithFetch } from "@utils/routes";
import { PostListings } from "./post/post-listings";
import { CommentNodes } from "./comment/comment-nodes";
import { ListCommentsFilterBar } from "./common/list-comments-filter-bar";
import { ListCommunitiesFilterBar } from "./common/list-communities-filter-bar";
import { CommunityLink } from "./community/community-link";
import { ListMultiCommunitiesFilterBar } from "./common/list-multi-communities-filter-bar";
import { MultiCommunityLink } from "./multi-community/multi-community-link";
import { ListPersonsFilterBar } from "./common/list-persons-filter-bar";
import { PersonListing } from "./person/person-listing";
import { UserBadges } from "./common/user-badges";
import { Icon, Spinner } from "./common/icon";
import { PostListing } from "./post/post-listing";
import { CommentNode } from "./comment/comment-node";
import { PaginatorCursor } from "./common/paginator-cursor";
import { MultiCommunityListItem } from "./multi-community/multi-community-list-item";
import { CommunityListItem } from "./community/community-list-item";
import { create } from "mutative";
import { match } from "ts-pattern";

type ResAndFilterData =
  | PostData
  | CommentData
  | CommunityData
  | MultiCommunityData
  | PersonResData
  | ResolveData;

type PostData = {
  type_: "posts";
  res: RequestState<PagedResponse<PostView>>;
  searchTerm?: string;
  selectedCommunityId?: number;
  selectedCreatorId?: number;
  communitySearchOptions: Choice[];
  creatorSearchOptions: Choice[];
  listingMode: PostListingMode;
  listingType: ListingType;
  sort: PostSortType;
  time: Interval;
  showHidden: boolean;
  showRead: boolean;
  hidePostsWithMedia: boolean;
  selectButtonsHidden: boolean;
  titleOnly: boolean;
  postUrlOnly: boolean;
  cursor?: PaginationCursor;
};

const defaultPostData: PostData = {
  type_: "posts",
  res: {
    state: "empty",
  },
  listingMode: "list",
  listingType: "all",
  sort: "new",
  time: ALL_TIME_INTERVAL,
  showHidden: true,
  showRead: true,
  hidePostsWithMedia: false,
  selectButtonsHidden: true,
  titleOnly: false,
  postUrlOnly: false,
  communitySearchOptions: [],
  creatorSearchOptions: [],
};

type CommentData = {
  type_: "comments";
  res: RequestState<PagedResponse<CommentView>>;
  searchTerm?: string;
  selectedCommunityId?: number;
  selectedCreatorId?: number;
  communitySearchOptions: Choice[];
  creatorSearchOptions: Choice[];
  listingType: ListingType;
  sort: CommentSortType;
  time: Interval;
  cursor?: PaginationCursor;
};

const defaultCommentData: CommentData = {
  type_: "comments",
  res: {
    state: "empty",
  },
  listingType: "all",
  sort: "new",
  time: ALL_TIME_INTERVAL,
  communitySearchOptions: [],
  creatorSearchOptions: [],
};

type CommunityData = {
  type_: "communities";
  res: RequestState<PagedResponse<CommunityView>>;
  searchTerm?: string;
  listingType: ListingType;
  sort: CommunitySortType;
  time: Interval;
  titleOnly: boolean;
  page_cursor?: PaginationCursor;
  cursor?: PaginationCursor;
};

const defaultCommunityData: CommunityData = {
  type_: "communities",
  res: {
    state: "empty",
  },
  listingType: "all",
  sort: "new",
  time: ALL_TIME_INTERVAL,
  titleOnly: false,
};

type MultiCommunityData = {
  type_: "multi_communities";
  res: RequestState<PagedResponse<MultiCommunityView>>;
  searchTerm?: string;
  listingType: MultiCommunityListingType;
  sort: MultiCommunitySortType;
  time: Interval;
  titleOnly: boolean;
  selectedCreatorId?: number;
  creatorSearchOptions: Choice[];
  cursor?: PaginationCursor;
};

const defaultMultiCommunityData: MultiCommunityData = {
  type_: "multi_communities",
  res: {
    state: "empty",
  },
  listingType: "all",
  sort: "new",
  time: ALL_TIME_INTERVAL,
  titleOnly: false,
  creatorSearchOptions: [],
};

type PersonResData = {
  type_: "users";
  res: RequestState<PagedResponse<PersonView>>;
  searchTerm?: string;
  listingType: PersonListingType;
  sort: PersonSortType;
  titleOnly: boolean;
  cursor?: PaginationCursor;
};

const defaultPersonData: PersonResData = {
  type_: "users",
  res: {
    state: "empty",
  },
  listingType: "all",
  sort: "new",
  titleOnly: false,
};

type ResolveData = {
  type_: "resolve";
  res: RequestState<ResolveObjectView>;
  searchTerm?: string;
};

const defaultResolveData: ResolveData = {
  type_: "resolve",
  res: {
    state: "empty",
  },
};

type SearchState = {
  type_: SearchTypeNoAll;
  data: ResAndFilterData;
};

type SearchRouteProps = RouteComponentProps<Record<string, never>> & WithHead;
export type SearchFetchConfig = IRoutePropsWithFetch<
  RouteData,
  Record<string, never>,
  object
>;

export class Search extends Component<SearchRouteProps, SearchState> {
  private isoData = setIsoData(this.context);
  state: SearchState = {
    data: defaultPostData,
    type_: "posts",
  };

  get documentTitle(): string {
    const siteName = this.isoData.siteRes.site_view.site.name;
    return `${I18NextService.i18n.t("search")} - ${siteName}`;
  }

  render() {
    htmlTags({
      head: this.props.head,
      title: this.documentTitle,
      context: this.context as RouterContext,
    });

    return (
      <div className="search container-lg">
        <h1 className="h4 mb-4">{I18NextService.i18n.t("search")}</h1>
        {this.selects}
        {this.results}
        {this.paginator}
      </div>
    );
  }

  get selects() {
    const { data, type_ } = this.state;
    const { myUserInfo, siteRes } = this.isoData;

    return (
      <>
        <div className="row row-cols-auto align-items-center g-2 g-sm-3 mb-2 mb-sm-3">
          <div className="col">
            <SearchTypeDropdown
              currentOption={type_}
              onSelect={val => handleSearchTypeChange(this, val)}
            />
          </div>
          {type_ === "posts" && data.type_ === "posts" && (
            <ListPostsFilterBar
              listingType={data.listingType}
              listingMode={data.listingMode}
              sort={data.sort}
              time={data.time}
              siteRes={siteRes}
              communityView={undefined}
              communityTagId={undefined}
              myUserInfo={myUserInfo}
              showHidden={data.showHidden || true}
              showRead={data.showRead || true}
              hidePostsWithMedia={data.hidePostsWithMedia}
              selectButtonsHidden={data.selectButtonsHidden}
              search={{
                searchTerm: data.searchTerm,
                titleOnly: data.titleOnly,
                urlOnly: data.postUrlOnly,
                communitySearchOptions: data.communitySearchOptions,
                selectedCommunityId: data.selectedCommunityId,
                creatorSearchOptions: data.creatorSearchOptions,
                selectedCreatorId: data.selectedCreatorId,
                loading: data.res.state === "loading",
                onSearchTermChange: searchTerm =>
                  handleSearchTermChange(this, searchTerm),
                onTitleOnlyChange: titleOnly =>
                  handlePostTitleOnlyChange(this, titleOnly),
                onUrlOnlyChange: urlOnly =>
                  handlePostUrlOnlyChange(this, urlOnly),
                onCommunitySearch: val => handleCommunitySearch(this, val),
                onCommunitySelect: choice =>
                  handleCommunitySelectChange(this, choice),
                onCreatorSearch: val => handleCreatorSearch(this, val),
                onCreatorSelect: choice =>
                  handleCreatorSelectChange(this, choice),
                onSearch: () => handleSearch(this),
              }}
              onSortChange={sort => handlePostSortChange(this, sort)}
              onListingTypeChange={type_ =>
                handleListingTypeChange(this, type_)
              }
              onListingModeChange={mode =>
                handlePostListingModeChange(this, mode, myUserInfo)
              }
              onTimeIntervalChange={time =>
                handleTimeIntervalChange(this, time)
              }
              onHideSelectButtons={() => handlePostHideSelectButtons(this)}
              onShowHiddenChange={hidden =>
                handlePostHideShowHiddenChange(this, hidden)
              }
              onHideReadChange={hideRead =>
                handlePostHideReadChange(this, hideRead)
              }
              onHidePostsWithMediaChange={hidePostsWithMedia =>
                handlePostHidePostsWithMediaChange(this, hidePostsWithMedia)
              }
              onCommunityTagIdChange={() => {}}
            />
          )}
          {type_ === "comments" && data.type_ === "comments" && (
            <ListCommentsFilterBar
              listingType={data.listingType}
              sort={data.sort}
              time={data.time}
              siteRes={siteRes}
              myUserInfo={myUserInfo}
              search={{
                searchTerm: data.searchTerm,
                communitySearchOptions: data.communitySearchOptions,
                selectedCommunityId: data.selectedCommunityId,
                creatorSearchOptions: data.creatorSearchOptions,
                selectedCreatorId: data.selectedCreatorId,
                loading: data.res.state === "loading",
                onSearchTermChange: searchTerm =>
                  handleSearchTermChange(this, searchTerm),
                onCommunitySearch: val => handleCommunitySearch(this, val),
                onCommunitySelect: choice =>
                  handleCommunitySelectChange(this, choice),
                onCreatorSearch: val => handleCreatorSearch(this, val),
                onCreatorSelect: choice =>
                  handleCreatorSelectChange(this, choice),
                onSearch: () => handleSearch(this),
              }}
              onSortChange={sort => handleCommentSortChange(this, sort)}
              onListingTypeChange={listingType =>
                handleListingTypeChange(this, listingType)
              }
              onTimeIntervalChange={time =>
                handleTimeIntervalChange(this, time)
              }
            />
          )}
          {type_ === "communities" && data.type_ === "communities" && (
            <ListCommunitiesFilterBar
              listingType={data.listingType}
              sort={data.sort}
              time={data.time}
              siteRes={siteRes}
              myUserInfo={myUserInfo}
              search={{
                searchTerm: data.searchTerm,
                titleOnly: data.titleOnly,
                loading: data.res.state === "loading",
                onSearchTermChange: searchTerm =>
                  handleSearchTermChange(this, searchTerm),
                onTitleOnlyChange: titleOnly =>
                  handlePostTitleOnlyChange(this, titleOnly),
                onSearch: () => handleSearch(this),
              }}
              onSortChange={sort => handleCommunitySortChange(this, sort)}
              onTimeIntervalChange={time =>
                handleTimeIntervalChange(this, time)
              }
              onListingTypeChange={listingType =>
                handleListingTypeChange(this, listingType)
              }
            />
          )}
          {type_ === "multi_communities" &&
            data.type_ === "multi_communities" && (
              <ListMultiCommunitiesFilterBar
                listingType={data.listingType}
                sort={data.sort}
                time={data.time}
                siteRes={siteRes}
                search={{
                  searchTerm: data.searchTerm,
                  titleOnly: data.titleOnly,
                  creatorSearchOptions: data.creatorSearchOptions,
                  selectedCreatorId: data.selectedCreatorId,
                  loading: data.res.state === "loading",
                  onSearchTermChange: searchTerm =>
                    handleSearchTermChange(this, searchTerm),
                  onTitleOnlyChange: titleOnly =>
                    handlePostTitleOnlyChange(this, titleOnly),
                  onCreatorSearch: val => handleCreatorSearch(this, val),
                  onCreatorSelect: choice =>
                    handleCreatorSelectChange(this, choice),
                  onSearch: () => handleSearch(this),
                }}
                onSortChange={sort =>
                  handleMultiCommunitySortChange(this, sort)
                }
                onTimeIntervalChange={time =>
                  handleTimeIntervalChange(this, time)
                }
                onListingTypeChange={listingType =>
                  handleListingTypeChange(this, listingType)
                }
              />
            )}
          {type_ === "users" && data.type_ === "users" && (
            <ListPersonsFilterBar
              listingType={data.listingType}
              sort={data.sort}
              siteRes={siteRes}
              search={{
                searchTerm: data.searchTerm,
                titleOnly: data.titleOnly,
                loading: data.res.state === "loading",
                onSearchTermChange: searchTerm =>
                  handleSearchTermChange(this, searchTerm),
                onTitleOnlyChange: titleOnly =>
                  handlePostTitleOnlyChange(this, titleOnly),
                onSearch: () => handleSearch(this),
              }}
              onSortChange={sort => handlePersonSortChange(this, sort)}
              onListingTypeChange={listingType =>
                handleListingTypeChange(this, listingType)
              }
            />
          )}
          {type_ === "resolve" && data.type_ === "resolve" && (
            <form
              className="col"
              onSubmit={async e => {
                e.preventDefault();
                await handleSearch(this);
              }}
            >
              <div className="input-group">
                <input
                  type="text"
                  className="form-control"
                  defaultValue={data.searchTerm}
                  placeholder={"!fediverse@lemmy.ml"}
                  aria-label={I18NextService.i18n.t("search")}
                  required
                  minLength={1}
                  onInput={e => handleSearchTermChange(this, e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-light btn-outline-secondary"
                  aria-label={I18NextService.i18n.t("search")}
                >
                  {data.res.state === "loading" ? (
                    <Spinner />
                  ) : (
                    <Icon icon="search" />
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </>
    );
  }

  get paginator() {
    const { data } = this.state;
    return (
      data.res.state === "success" &&
      data.type_ !== "resolve" && (
        <PaginatorCursor
          current={data.cursor}
          resource={data.res}
          onPageChange={cursor => handlePageChange(this, cursor)}
        />
      )
    );
  }

  get results() {
    const { data } = this.state;
    const { siteRes, myUserInfo, showAdultConsentModal } = this.isoData;

    if (data.type_ === "posts") {
      const posts = data.res.state === "success" ? data.res.data.items : [];

      return (
        <PostListings
          posts={posts}
          showCrossPosts="show_separately"
          showCommunity
          showNoPosts={!!data.searchTerm && data.res.state === "success"}
          showSubscribe={false}
          enableNsfw={enableNsfw(siteRes)}
          showAdultConsentModal={showAdultConsentModal}
          allLanguages={siteRes.all_languages}
          siteLanguages={siteRes.discussion_languages}
          viewOnly
          myUserInfo={myUserInfo}
          localSite={siteRes.site_view.local_site}
          admins={siteRes.admins}
          postListingMode={data.listingMode}
          showMarkRead="hide"
          voteLoading={undefined}
          mutePersonName={false}
          muteCommunityName={false}
          hideAvatar={false}
          // All of these are unused, since its view only
          onPostVote={() => {}}
          onPostReport={() => {}}
          onBlockPerson={() => {}}
          onBlockCommunity={() => {}}
          onLockPost={() => {}}
          onWarnPost={form => handleWarnPost(form)}
          onDeletePost={() => {}}
          onRemovePost={() => {}}
          onSavePost={() => {}}
          onFeaturePost={() => {}}
          onPurgePerson={() => {}}
          onPurgePost={() => {}}
          onBanPersonFromCommunity={() => {}}
          onBanPerson={() => {}}
          onAddModToCommunity={() => {}}
          onAddAdmin={() => {}}
          onTransferCommunity={() => {}}
          onMarkPostAsRead={() => {}}
          onHidePost={() => {}}
          onPersonNote={() => {}}
          onScrollIntoCommentsClick={() => {}}
        />
      );
    } else if (data.type_ === "comments") {
      const comments = data.res.state === "success" ? data.res.data.items : [];
      return (
        <CommentNodes
          nodes={commentsToFlatNodes(comments)}
          viewType={"flat"}
          admins={siteRes.admins}
          showCommunity
          showContext
          showMarkRead={"hide"}
          showBadgeForPostCreator={false}
          mutePersonName={false}
          muteCommunityName={false}
          hideAvatar={false}
          markReadLoading={undefined}
          fetchChildrenLoading={undefined}
          createLoading={undefined}
          editLoading={undefined}
          voteLoading={undefined}
          hideImages={false}
          allLanguages={siteRes.all_languages}
          siteLanguages={siteRes.discussion_languages}
          myUserInfo={myUserInfo}
          localSite={siteRes.site_view.local_site}
          onCreateComment={() => {}}
          onEditComment={() => {}}
          onCommentVote={() => {}}
          onBlockPerson={() => {}}
          onBlockCommunity={() => {}}
          onSaveComment={() => {}}
          onDeleteComment={() => {}}
          onRemoveComment={() => {}}
          onDistinguishComment={() => {}}
          onAddModToCommunity={() => {}}
          onAddAdmin={() => {}}
          onBanPersonFromCommunity={() => {}}
          onBanPerson={() => {}}
          onTransferCommunity={() => {}}
          onFetchChildren={() => {}}
          onCommentReport={() => {}}
          onPurgePerson={() => {}}
          onPurgeComment={() => {}}
          onPersonNote={() => {}}
          onLockComment={() => {}}
          onWarnComment={handleWarnComment}
          onMarkRead={() => {}}
        />
      );
    } else if (data.type_ === "communities") {
      const communities =
        data.res.state === "success" ? data.res.data.items : [];
      return (
        <ul className="list-group list-group-flush">
          {communities.map(cv => (
            <CommunityListItem
              key={cv.community.id}
              communityView={cv}
              myUserInfo={myUserInfo}
              loading={undefined}
              onFollow={() => {}}
            />
          ))}
        </ul>
      );
    } else if (data.type_ === "multi_communities") {
      const multis = data.res.state === "success" ? data.res.data.items : [];
      return (
        <ul className="list-group list-group-flush">
          {multis.map(v => (
            <MultiCommunityListItem
              key={v.multi.id}
              multiCommunityView={v}
              myUserInfo={myUserInfo}
              loading={undefined}
              onFollow={() => {}}
            />
          ))}
        </ul>
      );
    } else if (data.type_ === "users") {
      const users = data.res.state === "success" ? data.res.data.items : [];
      return users.map(u => (
        <div>
          <PersonListing
            person={u.person}
            banned={u.banned}
            showApubName
            myUserInfo={myUserInfo}
            muted={false}
          />
          <UserBadges
            classNames="ms-1"
            isBanned={u.banned}
            myUserInfo={myUserInfo}
            personActions={u.person_actions}
            creator={u.person}
            showCounts
          />
        </div>
      ));
    } else if (data.type_ === "resolve") {
      const resolve = data.res.state === "success" ? data.res.data : undefined;

      if (resolve?.type_ === "post") {
        return (
          <PostListing
            postView={resolve}
            showCrossPosts="show_separately"
            showCommunity
            enableNsfw={enableNsfw(siteRes)}
            showAdultConsentModal={showAdultConsentModal}
            allLanguages={siteRes.all_languages}
            siteLanguages={siteRes.discussion_languages}
            viewOnly
            myUserInfo={myUserInfo}
            localSite={siteRes.site_view.local_site}
            admins={siteRes.admins}
            postListingMode={"list"}
            showMarkRead="hide"
            showBody={"preview"}
            hideImage={false}
            disableAutoMarkAsRead={false}
            markReadLoading={false}
            topBorder={false}
            voteLoading={false}
            mutePersonName={false}
            muteCommunityName={false}
            hideAvatar={false}
            // All of these are unused, since its view only
            onPostVote={() => {}}
            onPostReport={() => {}}
            onBlockPerson={() => {}}
            onBlockCommunity={() => {}}
            onLockPost={() => {}}
            onWarnPost={form => handleWarnPost(form)}
            onDeletePost={() => {}}
            onRemovePost={() => {}}
            onSavePost={() => {}}
            onFeaturePost={() => {}}
            onPurgePerson={() => {}}
            onPurgePost={() => {}}
            onBanPersonFromCommunity={() => {}}
            onBanPerson={() => {}}
            onAddModToCommunity={() => {}}
            onAddAdmin={() => {}}
            onTransferCommunity={() => {}}
            onMarkPostAsRead={() => {}}
            onHidePost={() => {}}
            onPersonNote={() => {}}
            onScrollIntoCommentsClick={() => {}}
            crossPosts={[]}
          />
        );
      } else if (resolve?.type_ === "comment") {
        return (
          <CommentNode
            node={commentToFlatNode(resolve)}
            viewType={"flat"}
            admins={siteRes.admins}
            showCommunity
            showContext
            showMarkRead={"hide"}
            showBadgeForPostCreator={false}
            mutePersonName={false}
            muteCommunityName={false}
            hideAvatar={false}
            markReadLoading={undefined}
            fetchChildrenLoading={undefined}
            createLoading={undefined}
            editLoading={undefined}
            voteLoading={undefined}
            hideImages={false}
            allLanguages={siteRes.all_languages}
            siteLanguages={siteRes.discussion_languages}
            myUserInfo={myUserInfo}
            localSite={siteRes.site_view.local_site}
            onCreateComment={() => {}}
            onEditComment={() => {}}
            onCommentVote={() => {}}
            onBlockPerson={() => {}}
            onBlockCommunity={() => {}}
            onSaveComment={() => {}}
            onDeleteComment={() => {}}
            onRemoveComment={() => {}}
            onDistinguishComment={() => {}}
            onAddModToCommunity={() => {}}
            onAddAdmin={() => {}}
            onBanPersonFromCommunity={() => {}}
            onBanPerson={() => {}}
            onTransferCommunity={() => {}}
            onFetchChildren={() => {}}
            onCommentReport={() => {}}
            onPurgePerson={() => {}}
            onPurgeComment={() => {}}
            onPersonNote={() => {}}
            onLockComment={() => {}}
            onWarnComment={handleWarnComment}
            onMarkRead={() => {}}
          />
        );
      } else if (resolve?.type_ === "community") {
        return (
          <div>
            <CommunityLink
              community={resolve.community}
              myUserInfo={myUserInfo}
              muted={false}
            />
          </div>
        );
      } else if (resolve?.type_ === "multi_community") {
        return (
          <MultiCommunityLink
            multiCommunity={resolve.multi}
            myUserInfo={myUserInfo}
          />
        );
      } else if (resolve?.type_ === "person") {
        return (
          <div>
            <PersonListing
              person={resolve.person}
              banned={resolve.banned}
              showApubName
              myUserInfo={myUserInfo}
              muted={false}
            />
            <UserBadges
              classNames="ms-1"
              isBanned={resolve.banned}
              myUserInfo={myUserInfo}
              personActions={resolve.person_actions}
              creator={resolve.person}
              showCounts
            />
          </div>
        );
      } else {
        // An undefined resolve
        return;
      }
    } else {
      // An undefined / failed search
      return;
    }
  }

  searchToken?: symbol;
  async search() {
    const { data } = this.state;
    const token = (this.searchToken = Symbol());
    // Loading
    this.setState(
      create(draft => {
        draft.data.res = LOADING_REQUEST;
      }),
    );

    // Setting data
    if (token === this.searchToken) {
      if (data.type_ === "posts") {
        const res = await HttpService.client.getPosts({
          search_term: data.searchTerm,
          community_id: data.selectedCommunityId,
          creator_id: data.selectedCreatorId,
          type_: data.listingType,
          sort: data.sort,
          time_range_seconds: intervalToSeconds(data.time),
          show_hidden: data.showHidden,
          show_read: data.showRead,
          hide_posts_with_media: data.hidePostsWithMedia,
          search_title_only: data.titleOnly,
          search_url_only: data.postUrlOnly,
          page_cursor: data.cursor,
        });
        this.setState(
          create(draft => {
            draft.data.res = res;
          }),
        );
      } else if (data.type_ === "comments") {
        const res = await HttpService.client.getComments({
          search_term: data.searchTerm,
          community_id: data.selectedCommunityId,
          creator_id: data.selectedCreatorId,
          type_: data.listingType,
          sort: data.sort,
          time_range_seconds: intervalToSeconds(data.time),
          page_cursor: data.cursor,
        });
        this.setState(
          create(draft => {
            draft.data.res = res;
          }),
        );
      } else if (data.type_ === "communities") {
        const res = await HttpService.client.listCommunities({
          search_term: data.searchTerm,
          type_: data.listingType,
          sort: data.sort,
          time_range_seconds: intervalToSeconds(data.time),
          search_title_only: data.titleOnly,
          page_cursor: data.cursor,
        });
        this.setState(
          create(draft => {
            draft.data.res = res;
          }),
        );
      } else if (data.type_ === "multi_communities") {
        const res = await HttpService.client.listMultiCommunities({
          search_term: data.searchTerm,
          type_: data.listingType,
          sort: data.sort,
          time_range_seconds: intervalToSeconds(data.time),
          creator_id: data.selectedCreatorId,
          search_title_only: data.titleOnly,
          page_cursor: data.cursor,
        });
        this.setState(
          create(draft => {
            draft.data.res = res;
          }),
        );
      } else if (data.type_ === "users") {
        const res = await HttpService.client.listPersons({
          search_term: data.searchTerm,
          type_: data.listingType,
          sort: data.sort,
          search_title_only: data.titleOnly,
          page_cursor: data.cursor,
        });
        this.setState(
          create(draft => {
            draft.data.res = res;
          }),
        );
      } else if (data.type_ === "resolve") {
        const res = await HttpService.client.resolveObject({
          q: data.searchTerm ?? "",
        });
        this.setState(
          create(draft => {
            draft.data.res = res;
          }),
        );
      }
    }
  }
}

function isPostOrCommentType(
  resType: ResAndFilterData,
): resType is PostData | CommentData {
  return resType.type_ === "posts" || resType.type_ === "comments";
}

const handleCreatorSearch = debounce(async (i: Search, text: string) => {
  const data = i.state.data;

  if (
    text.length > 0 &&
    (isPostOrCommentType(data) || data.type_ === "multi_communities")
  ) {
    const { creatorSearchOptions, selectedCreatorId } = data;

    const newOptions = creatorSearchOptions
      .filter(choice => getIdFromString(choice.value) === selectedCreatorId)
      .concat((await searchUsers(text)).map(personToChoice));

    i.setState(
      create(draft => {
        if (
          isPostOrCommentType(draft.data) ||
          draft.data.type_ === "multi_communities"
        ) {
          draft.data.creatorSearchOptions = newOptions;
        }
      }),
    );
  }
});

const handleCommunitySearch = debounce(async (i: Search, text: string) => {
  const data = i.state.data;

  if (text.length > 0 && isPostOrCommentType(data)) {
    const { communitySearchOptions, selectedCommunityId } = data;

    const newOptions = communitySearchOptions
      .filter(choice => getIdFromString(choice.value) === selectedCommunityId)
      .concat((await searchCommunities(text)).map(communityToChoice));

    i.setState(
      create(draft => {
        if (isPostOrCommentType(draft.data)) {
          draft.data.communitySearchOptions = newOptions;
        }
      }),
    );
  }
});

async function handlePostListingModeChange(
  i: Search,
  val: PostListingMode,
  myUserInfo: MyUserInfo | undefined,
) {
  i.setState(
    create(draft => {
      if (draft.data.type_ === "posts") {
        draft.data.listingMode = val;
      }
    }),
  );

  // Also, save your user settings to this mode
  if (myUserInfo) {
    await HttpService.client.saveUserSettings({
      post_listing_mode: val,
    });
  }
}

function handleListingTypeChange(i: Search, val: ListingType) {
  i.setState(
    create(draft => {
      if (draft.data.type_ !== "resolve") {
        draft.data.listingType = val;
      }
    }),
  );
}

function handlePostSortChange(i: Search, val: PostSortType) {
  i.setState(
    create(draft => {
      if (draft.data.type_ === "posts") {
        draft.data.sort = val;
      }
    }),
  );
}

function handleCommentSortChange(i: Search, val: CommentSortType) {
  i.setState(
    create(draft => {
      if (draft.data.type_ === "comments") {
        draft.data.sort = val;
      }
    }),
  );
}

function handleCommunitySortChange(i: Search, val: CommunitySortType) {
  i.setState(
    create(draft => {
      if (draft.data.type_ === "communities") {
        draft.data.sort = val;
      }
    }),
  );
}

function handleMultiCommunitySortChange(
  i: Search,
  val: MultiCommunitySortType,
) {
  i.setState(
    create(draft => {
      if (draft.data.type_ === "multi_communities") {
        draft.data.sort = val;
      }
    }),
  );
}

function handlePersonSortChange(i: Search, val: PersonSortType) {
  i.setState(
    create(draft => {
      if (draft.data.type_ === "users") {
        draft.data.sort = val;
      }
    }),
  );
}

function handleTimeIntervalChange(i: Search, val: Interval) {
  i.setState(
    create(draft => {
      if (draft.data.type_ !== "users" && draft.data.type_ !== "resolve") {
        draft.data.time = val;
      }
    }),
  );
}

function handlePostHideSelectButtons(i: Search) {
  i.setState(
    create(draft => {
      if (draft.data.type_ === "posts") {
        draft.data.selectButtonsHidden = !draft.data.selectButtonsHidden;
      }
    }),
  );
}

function handlePostHideShowHiddenChange(i: Search, val: boolean) {
  i.setState(
    create(draft => {
      if (draft.data.type_ === "posts") {
        draft.data.showHidden = val;
      }
    }),
  );
}

function handlePostHideReadChange(i: Search, hideRead: boolean) {
  i.setState(
    create(draft => {
      if (draft.data.type_ === "posts") {
        draft.data.showRead = !hideRead;
      }
    }),
  );
}

function handlePostHidePostsWithMediaChange(i: Search, val: boolean) {
  i.setState(
    create(draft => {
      if (draft.data.type_ === "posts") {
        draft.data.hidePostsWithMedia = val;
      }
    }),
  );
}

function handlePostTitleOnlyChange(i: Search, val: boolean) {
  i.setState(
    create(draft => {
      if (draft.data.type_ === "posts") {
        draft.data.titleOnly = val;
      }
    }),
  );
}

function handlePostUrlOnlyChange(i: Search, val: boolean) {
  i.setState(
    create(draft => {
      if (draft.data.type_ === "posts") {
        draft.data.titleOnly = val;
      }
    }),
  );
}

function handleSearchTermChange(i: Search, searchTerm: string) {
  i.setState(
    create(draft => {
      draft.data.searchTerm = searchTerm;
    }),
  );
}

async function handleSearch(i: Search) {
  i.setState(
    create(draft => {
      // Reset the cursor on new searches
      if (draft.data.type_ !== "resolve") {
        draft.data.cursor = undefined;
      }
    }),
  );
  await i.search();
}

function handleCommunitySelectChange(i: Search, choice?: Choice) {
  i.setState(
    create(draft => {
      if (isPostOrCommentType(draft.data)) {
        draft.data.selectedCommunityId = choice
          ? getIdFromString(choice.value)
          : undefined;
      }
    }),
  );
}

function handleCreatorSelectChange(i: Search, choice?: Choice) {
  i.setState(
    create(draft => {
      if (isPostOrCommentType(draft.data)) {
        draft.data.selectedCreatorId = choice
          ? getIdFromString(choice.value)
          : undefined;
      }
    }),
  );
}

async function handlePageChange(i: Search, cursor: string | undefined) {
  i.setState(
    create(draft => {
      if (draft.data.type_ !== "resolve") {
        draft.data.cursor = cursor;
      }
    }),
  );
  await i.search();
}

function handleSearchTypeChange(i: Search, type_: SearchTypeNoAll) {
  const data = match(type_)
    .with("posts", () => defaultPostData)
    .with("comments", () => defaultCommentData)
    .with("communities", () => defaultCommunityData)
    .with("multi_communities", () => defaultMultiCommunityData)
    .with("users", () => defaultPersonData)
    .with("resolve", () => defaultResolveData)
    .exhaustive();

  i.setState({ type_, data });
}
