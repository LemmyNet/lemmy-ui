import {
  commentsToFlatNodes,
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
import { CommunityBadges } from "./common/badges";
import { ListMultiCommunitiesFilterBar } from "./common/list-multi-communities-filter-bar";
import { MultiCommunityLink } from "./multi-community/multi-community-link";
import { ListPersonsFilterBar } from "./common/list-persons-filter-bar";
import { PersonListing } from "./person/person-listing";
import { UserBadges } from "./common/user-badges";

type ResAndFilterData =
  | PostResData
  | CommentResData
  | CommunityResData
  | MultiCommunityResData
  | PersonResData;

// TODO test paging for all these
type PostResData = {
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

const defaultPostData: PostResData = {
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

type CommentResData = {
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

const defaultCommentData: CommentResData = {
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

type CommunityResData = {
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

const defaultCommunityData: CommunityResData = {
  type_: "communities",
  res: {
    state: "empty",
  },
  listingType: "all",
  sort: "new",
  time: ALL_TIME_INTERVAL,
  titleOnly: false,
};

type MultiCommunityResData = {
  type_: "multi_communities";
  // TODO maybe change all these to res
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

const defaultMultiCommunityData: MultiCommunityResData = {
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

type SearchState = {
  type_: SearchTypeNoAll;
  data: ResAndFilterData;
};

// const Filter = ({
//   title,
//   options,
//   onChange,
//   onSearch,
//   value,
// }: {
//   title: NoOptionI18nKeys;
//   options: Choice[];
//   onSearch: (text: string) => void;
//   onChange: (choices: Choice[]) => void;
//   value?: number | null;
// }) => {
//   return (
//     <FilterChipSelect
//       label={title}
//       multiple={false}
//       allOptions={options}
//       selectedOptions={value ? [value.toString()] : []}
//       onSearch={onSearch}
//       onSelect={onChange}
//     />
//   );
// };

// const communityListing = (
//   communities: CommunityView[],
//   myUserInfo: MyUserInfo | undefined,
//   showHeader: boolean = true,
// ) => {
//   return (
//     communities.length > 0 && (
//       <>
//         {showHeader && <h3>{I18NextService.i18n.t("communities")}</h3>}
//         {communities.map(c => (
//           <div>
//             <CommunityLink
//               community={c.community}
//               myUserInfo={myUserInfo}
//               muted={false}
//             />
//             <CommunityBadges
//               className="ms-2 d-inline-flex"
//               community={c.community}
//               lessBadges
//             />
//           </div>
//         ))}
//         <hr className="border m-2" />
//       </>
//     )
//   );
// };

// const multiCommunityListing = (
//   multiCommunities: MultiCommunityView[],
//   myUserInfo: MyUserInfo | undefined,
//   showHeader: boolean = true,
// ) => {
//   return (
//     multiCommunities.length > 0 && (
//       <>
//         {showHeader && <h3>{I18NextService.i18n.t("multi_communities")}</h3>}
//         {multiCommunities.map(m => (
//           <div>
//             <MultiCommunityLink
//               multiCommunity={m.multi}
//               myUserInfo={myUserInfo}
//             />
//             <MultiCommunityBadges
//               className="ms-2 d-inline-flex"
//               multiCommunity={m.multi}
//               lessBadges
//             />
//           </div>
//         ))}
//         <hr className="border m-2" />
//       </>
//     )
//   );
// };

// const personListing = (
//   persons: PersonView[],
//   myUserInfo: MyUserInfo | undefined,
//   showHeader: boolean = true,
// ) => {
//   return (
//     persons.length > 0 && (
//       <>
//         {showHeader && <h3>{I18NextService.i18n.t("users")}</h3>}
//         {persons.map(p => (
//           <div>
//             <PersonListing
//               person={p.person}
//               banned={p.banned}
//               showApubName
//               myUserInfo={myUserInfo}
//               muted={false}
//             />
//             <UserBadges
//               classNames="ms-1"
//               isBanned={p.banned}
//               myUserInfo={myUserInfo}
//               personActions={p.person_actions}
//               creator={p.person}
//               showCounts
//             />
//           </div>
//         ))}
//         <hr className="border m-2" />
//       </>
//     )
//   );
// };

// const commentListing = (
//   comments: CommentView[],
//   isoData: IsoData,
//   showHeader: boolean = true,
// ) => {
//   return (
//     comments.length > 0 && (
//       <>
//         {showHeader && <h3>{I18NextService.i18n.t("comments")}</h3>}
//         {comments.map(c => (
//           <div>
//             <CommentNodes
//               key={c.comment.id}
//               nodes={[commentToFlatNode(c)]}
//               viewType={"flat"}
//               showMarkRead={"hide"}
//               showBadgeForPostCreator={false}
//               mutePersonName={false}
//               muteCommunityName
//               hideAvatar={false}
//               createLoading={undefined}
//               editLoading={undefined}
//               markReadLoading={undefined}
//               fetchChildrenLoading={undefined}
//               voteLoading={undefined}
//               viewOnly
//               postLockedOrRemovedOrDeleted
//               isTopLevel
//               noBorder
//               showCommunity
//               myUserInfo={isoData.myUserInfo}
//               localSite={isoData.siteRes.site_view.local_site}
//               allLanguages={isoData.siteRes.all_languages}
//               siteLanguages={isoData.siteRes.discussion_languages}
//               admins={isoData.siteRes.admins}
//               showContext={false}
//               hideImages={false}
//               // All of these are unused, since its viewonly
//               onSaveComment={() => {}}
//               onBlockPerson={() => {}}
//               onBlockCommunity={() => {}}
//               onDeleteComment={() => {}}
//               onRemoveComment={() => {}}
//               onCommentVote={() => {}}
//               onCommentReport={() => {}}
//               onDistinguishComment={() => {}}
//               onAddModToCommunity={() => {}}
//               onAddAdmin={() => {}}
//               onTransferCommunity={() => {}}
//               onPurgeComment={() => {}}
//               onPurgePerson={() => {}}
//               onBanPersonFromCommunity={() => {}}
//               onBanPerson={() => {}}
//               onCreateComment={() => {}}
//               onEditComment={() => {}}
//               onPersonNote={() => {}}
//               onLockComment={() => {}}
//               onWarnComment={form => handleWarnComment(form)}
//               onMarkRead={() => {}}
//               onFetchChildren={() => {}}
//             />
//           </div>
//         ))}
//         <hr className="border m-2" />
//       </>
//     )
//   );
// };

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
      </div>
    );
  }

  // displayResolve(): InfernoNode | void {
  //   const { postsRes: searchResponse } = this.state;
  //   if (searchResponse.state === "success" && searchResponse.data.resolve) {
  //     const resolve = searchResponse.data.resolve;
  //     switch (resolve.type_) {
  //       case "post":
  //         return postListing([resolve], this.isoData, false);
  //       case "comment":
  //         return commentListing([resolve], this.isoData, false);
  //       case "community":
  //         return communityListing([resolve], this.isoData.myUserInfo, false);
  //       case "person":
  //         return personListing([resolve], this.isoData.myUserInfo, false);
  //       case "multi_community":
  //         return multiCommunityListing(
  //           [resolve],
  //           this.isoData.myUserInfo,
  //           false,
  //         );
  //     }
  //   }
  // }

  // displayResults(type: SearchType) {
  //   switch (type) {
  //     case "all":
  //       return this.all;
  //     case "comments":
  //       return this.comments;
  //     case "posts":
  //       return this.posts;
  //     case "communities":
  //       return this.communities;
  //     case "users":
  //       return this.users;
  //     case "multi_communities":
  //       return this.multiCommunities;
  //   }
  // }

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
          {/* TODO tag and community filtering could potentially be added? */}
          {type_ === "posts" && data.type_ === "posts" && (
            <ListPostsFilterBar
              listingType={data.listingType}
              listingMode={data.listingMode}
              sort={data.sort}
              time={data.time}
              siteRes={siteRes}
              communityView={undefined}
              communityTagId={undefined}
              showSubscribedMobile={false}
              showSidebarMobile={false}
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
                onSearch: () => this.search(),
              }}
              onShowSubscribedMobile={() => {}}
              onShowSidebarMobile={() => {}}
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
              onCommunityTagIdChange={_tagId =>
                // TODO
                // handleCommunityTagIdChange(this, tagId)
                () => {}}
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
                onSearch: () => this.search(),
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
                onSearch: () => this.search(),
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
                  onSearch: () => this.search(),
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
                onSearch: () => this.search(),
              }}
              onSortChange={sort => handlePersonSortChange(this, sort)}
              onListingTypeChange={listingType =>
                handleListingTypeChange(this, listingType)
              }
            />
          )}
        </div>
      </>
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
          onPostEdit={() => {}}
          onPostModEdit={() => {}}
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
      // TODO replace this with the newer communities and multi-communities when those are done
      return communities.map(c => (
        <div>
          <CommunityLink
            community={c.community}
            myUserInfo={myUserInfo}
            muted={false}
          />
          <CommunityBadges
            className="ms-2 d-inline-flex"
            community={c.community}
            lessBadges
          />
        </div>
      ));
    } else if (data.type_ === "multi_communities") {
      const multis = data.res.state === "success" ? data.res.data.items : [];
      // TODO replace this with the newer communities and multi-communities when those are done
      return multis.map(m => (
        <div>
          <MultiCommunityLink
            multiCommunity={m.multi}
            myUserInfo={myUserInfo}
          />
        </div>
      ));
    } else if (data.type_ === "users") {
      const users = data.res.state === "success" ? data.res.data.items : [];
      // TODO replace this with the newer communities and multi-communities when those are done
      return users.map(u => (
        <div>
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
        </div>
      ));
    } else {
      return;
    }
  }

  searchToken?: symbol;
  async search() {
    const { data } = this.state;
    const token = (this.searchToken = Symbol());
    // Loading
    this.setState(s => {
      s.data.res = LOADING_REQUEST;
      return s;
    });

    // Setting data
    if (token === this.searchToken) {
      if (data.type_ === "posts") {
        // TODO add tags, creatorId, communityId
        const res = await HttpService.client.getPosts({
          // TODO add other terms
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
        this.setState(s => {
          s.data.res = res;
          return s;
        });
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
        this.setState(s => {
          s.data.res = res;
          return s;
        });
      } else if (data.type_ === "communities") {
        const res = await HttpService.client.listCommunities({
          search_term: data.searchTerm,
          type_: data.listingType,
          sort: data.sort,
          time_range_seconds: intervalToSeconds(data.time),
          search_title_only: data.titleOnly,
          page_cursor: data.cursor,
        });
        this.setState(s => {
          s.data.res = res;
          return s;
        });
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
        this.setState(s => {
          s.data.res = res;
          return s;
        });
      } else if (data.type_ === "users") {
        const res = await HttpService.client.listPersons({
          search_term: data.searchTerm,
          type_: data.listingType,
          sort: data.sort,
          search_title_only: data.titleOnly,
          page_cursor: data.cursor,
        });
        this.setState(s => {
          s.data.res = res;
          return s;
        });
      }
    }
  }
}

function isPostOrCommentType(
  resType: ResAndFilterData,
): resType is PostResData | CommentResData {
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

    i.setState(s => {
      if (isPostOrCommentType(s.data) || s.data.type_ === "multi_communities") {
        s.data.creatorSearchOptions = newOptions;
      }
      return s;
    });
  }
});

const handleCommunitySearch = debounce(async (i: Search, text: string) => {
  const data = i.state.data;

  if (text.length > 0 && isPostOrCommentType(data)) {
    const { communitySearchOptions, selectedCommunityId } = data;

    const newOptions = communitySearchOptions
      .filter(choice => getIdFromString(choice.value) === selectedCommunityId)
      .concat((await searchCommunities(text)).map(communityToChoice));

    i.setState(s => {
      if (isPostOrCommentType(s.data)) {
        s.data.communitySearchOptions = newOptions;
      }
      return s;
    });
  }
});

async function handlePostListingModeChange(
  i: Search,
  val: PostListingMode,
  myUserInfo: MyUserInfo | undefined,
) {
  i.setState(s => {
    if (s.data.type_ === "posts") {
      s.data.listingMode = val;
    }
    return s;
  });

  // Also, save your user settings to this mode
  if (myUserInfo) {
    await HttpService.client.saveUserSettings({
      post_listing_mode: val,
    });
  }
}

function handleListingTypeChange(i: Search, val: ListingType) {
  i.setState(s => {
    s.data.listingType = val;
    return s;
  });
}

function handlePostSortChange(i: Search, val: PostSortType) {
  i.setState(s => {
    s.data.sort = val;
    return s;
  });
}

function handleCommentSortChange(i: Search, val: CommentSortType) {
  i.setState(s => {
    s.data.sort = val;
    return s;
  });
}

function handleCommunitySortChange(i: Search, val: CommunitySortType) {
  i.setState(s => {
    s.data.sort = val;
    return s;
  });
}

function handleMultiCommunitySortChange(
  i: Search,
  val: MultiCommunitySortType,
) {
  i.setState(s => {
    s.data.sort = val;
    return s;
  });
}

function handlePersonSortChange(i: Search, val: PersonSortType) {
  i.setState(s => {
    s.data.sort = val;
    return s;
  });
}

function handleTimeIntervalChange(i: Search, val: Interval) {
  i.setState(s => {
    if (s.data.type_ !== "users") {
      s.data.time = val;
    }
    return s;
  });
}

function handlePostHideSelectButtons(i: Search) {
  i.setState(s => {
    if (s.data.type_ === "posts") {
      s.data.selectButtonsHidden = !s.data.selectButtonsHidden;
    }
    return s;
  });
}

function handlePostHideShowHiddenChange(i: Search, val: boolean) {
  i.setState(s => {
    if (s.data.type_ === "posts") {
      s.data.showHidden = val;
    }
    return s;
  });
}

function handlePostHideReadChange(i: Search, hideRead: boolean) {
  i.setState(s => {
    if (s.data.type_ === "posts") {
      s.data.showRead = !hideRead;
    }
    return s;
  });
}

function handlePostHidePostsWithMediaChange(i: Search, val: boolean) {
  i.setState(s => {
    if (s.data.type_ === "posts") {
      s.data.hidePostsWithMedia = val;
    }
    return s;
  });
}

function handlePostTitleOnlyChange(i: Search, val: boolean) {
  i.setState(s => {
    if (s.data.type_ === "posts") {
      s.data.titleOnly = val;
    }
    return s;
  });
}

function handlePostUrlOnlyChange(i: Search, val: boolean) {
  i.setState(s => {
    if (s.data.type_ === "posts") {
      s.data.titleOnly = val;
    }
    return s;
  });
}

function handleSearchTermChange(i: Search, searchTerm: string) {
  i.setState(s => {
    s.data.searchTerm = searchTerm;
    return s;
  });
}

function handleCommunitySelectChange(i: Search, choice: Choice) {
  i.setState(s => {
    if (isPostOrCommentType(s.data)) {
      s.data.selectedCommunityId = getIdFromString(choice.value);
    }
    return s;
  });
}

function handleCreatorSelectChange(i: Search, choice: Choice) {
  i.setState(s => {
    if (isPostOrCommentType(s.data)) {
      s.data.selectedCreatorId = getIdFromString(choice.value);
    }
    return s;
  });
}

function handleSearchTypeChange(i: Search, type_: SearchTypeNoAll) {
  let data: ResAndFilterData = defaultPostData;
  if (type_ === "posts") {
    data = defaultPostData;
  } else if (type_ === "comments") {
    data = defaultCommentData;
  } else if (type_ === "communities") {
    data = defaultCommunityData;
  } else if (type_ === "multi_communities") {
    data = defaultMultiCommunityData;
  } else if (type_ === "users") {
    data = defaultPersonData;
  }
  i.setState({ type_, data });
}
