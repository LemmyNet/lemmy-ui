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
  showLocal,
  WithHead,
} from "@utils/app";
import { scrollMixin } from "./mixins/scroll-mixin";
import {
  debounce,
  getIdFromString,
  getQueryParams,
  getQueryString,
  resourcesSettled,
} from "@utils/helpers";
import type { IsoData, QueryParams } from "@utils/types";
import { Choice, RouteDataResponse } from "@utils/types";
import { Component, createRef, FormEvent, InfernoNode } from "inferno";
import {
  CommunityView,
  GetCommunity,
  GetCommunityResponse,
  GetPersonDetails,
  GetPersonDetailsResponse,
  GetSiteResponse,
  LemmyHttp,
  PagedResponse,
  ListingType,
  PersonView,
  PostView,
  SearchType,
  PaginationCursor,
  MyUserInfo,
  CommentView,
  MultiCommunityView,
  CommunitySortType,
  GetPosts,
  PostSortType,
} from "lemmy-js-client";
import { fetchLimit } from "@utils/config";
import { InitialFetchRequest } from "@utils/types";
import { FirstLoadService, I18NextService } from "../services";
import {
  EMPTY_REQUEST,
  HttpService,
  LOADING_REQUEST,
  RequestState,
  wrapClient,
} from "../services/HttpService";
import { CommentNodes } from "./comment/comment-nodes";
import { htmlTags } from "./common/html-tags";
import { Icon, Spinner } from "./common/icon";
import { PersonListing } from "./person/person-listing";
import { PostListing } from "./post/post-listing";
import { getHttpBaseInternal } from "../utils/env";
import { RouteComponentProps, RouterContext } from "inferno-router";
import { IRoutePropsWithFetch } from "@utils/routes";
import { isBrowser } from "@utils/browser";
import { UserBadges } from "./common/user-badges";
import { CommunityBadges, MultiCommunityBadges } from "./common/badges";
import { CommunityLink } from "./community/community-link";
import { MultiCommunityLink } from "./multi-community/multi-community-link";
import { Action } from "history";
import { ListingTypeDropdown } from "./common/listing-type-dropdown";
import {
  SearchTypeDropdown,
  SearchTypeNoAll,
} from "./common/search-type-dropdown";
import { FilterChipCheckbox } from "./common/filter-chip-checkbox";
import { NoOptionI18nKeys } from "i18next";
import { FilterChipSelect } from "./common/filter-chip-select";
import { ListPostsFilterBar } from "./common/list-posts-filter-bar";
import { Interval } from "./common/time-interval-filter";

type SearchState = {
  q?: string;
  type: SearchTypeNoAll;
  post: {
    q: string;
    postsRes: RequestState<PagedResponse<PostView>>;
    listingType?: ListingType;
    sort: PostSortType;
    time: Interval;
    showHidden?: boolean;
    showRead?: boolean;
    hidePostsWithMedia?: boolean;
    titleOnly: boolean;
    postUrlOnly: boolean;
    cursor?: PaginationCursor;
  };
  // TODO figure out how to handle top-level community / creator fetching
  communityId?: number;
  creatorId?: number;
  cursor?: PaginationCursor;
  communitySearchOptions: Choice[];
  creatorSearchOptions: Choice[];
  searchCreatorLoading: boolean;
  searchCommunitiesLoading: boolean;
  isIsomorphic: boolean;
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

@scrollMixin
export class Search extends Component<SearchRouteProps, SearchState> {
  private isoData = setIsoData<SearchData>(this.context);
  searchInput = createRef<HTMLInputElement>();

  state: SearchState = {
    siteRes: this.isoData.siteRes,
    creatorSearchOptions: [],
    communitySearchOptions: [],
    postsRes: EMPTY_REQUEST,
    searchCreatorLoading: false,
    searchCommunitiesLoading: false,
    isIsomorphic: false,
  };

  loadingSettled() {
    return resourcesSettled([this.state.postsRes]);
  }

  constructor(props: SearchRouteProps, context: object) {
    super(props, context);

    // Only fetch the data if coming from another route
    if (FirstLoadService.isFirstLoad) {
      const {
        // communityResponse: communityRes,
        // creatorDetailsResponse: creatorDetailsRes,
        // listCommunitiesResponse: communitiesRes,
        postsRes,
      } = this.isoData.routeData;

      this.state.isIsomorphic = true;

      // if (creatorDetailsRes?.state === "success") {
      //   this.state.creatorSearchOptions =
      //     creatorDetailsRes.state === "success"
      //       ? [personToChoice(creatorDetailsRes.data.person_view)]
      //       : [];
      // }

      // if (communitiesRes?.state === "success") {
      //   this.state.communitySearchOptions =
      //     communitiesRes.data.items.map(communityToChoice);
      // }

      // if (communityRes?.state === "success") {
      //   this.state.communitySearchOptions.unshift(
      //     communityToChoice(communityRes.data.community_view),
      //   );
      // }

      if (postsRes?.state === "success") {
        this.state.postsRes = postsRes;
      }
    }
  }

  async componentWillMount() {
    if (!this.state.isIsomorphic && isBrowser()) {
      await this.fetchAll(this.props);
    }
  }

  componentDidMount() {
    if (this.props.history.action !== Action.Pop || this.state.isIsomorphic) {
      this.searchInput.current?.select();
    }
  }

  async componentWillReceiveProps(nextProps: SearchRouteProps) {
    if (nextProps.communityId !== this.props.communityId) {
      await this.fetchSelectedCommunity(nextProps);
    }
    if (nextProps.creatorId !== this.props.creatorId) {
      await this.fetchSelectedCreator(nextProps);
    }
    await this.search(nextProps);
  }

  fetchDefaultCommunitiesToken?: symbol;
  async fetchDefaultCommunities({
    communityId,
  }: Pick<SearchRouteProps, "communityId">) {
    const token = (this.fetchDefaultCommunitiesToken = Symbol());
    this.setState({
      searchCommunitiesLoading: true,
    });

    const res = await HttpService.client.listCommunities({
      type_: defaultListingType,
      sort: defaultCommunitySortType,
      limit: fetchLimit,
    });

    if (token !== this.fetchDefaultCommunitiesToken) {
      return;
    }

    if (res.state === "success") {
      const retainSelected: false | undefined | Choice =
        !res.data.items.some(cv => cv.community.id === communityId) &&
        this.state.communitySearchOptions.find(
          choice => choice.value === communityId?.toString(),
        );
      const choices = res.data.items.map(communityToChoice);
      this.setState({
        communitySearchOptions: retainSelected
          ? [retainSelected, ...choices]
          : choices,
      });
    }

    this.setState({
      searchCommunitiesLoading: false,
    });
  }

  fetchSelectedCommunityToken?: symbol;
  async fetchSelectedCommunity({
    communityId,
  }: Pick<SearchRouteProps, "communityId">) {
    const token = (this.fetchSelectedCommunityToken = Symbol());
    const needsSelectedCommunity = () => {
      return !this.state.communitySearchOptions.some(
        choice => choice.value === communityId?.toString(),
      );
    };
    if (communityId && needsSelectedCommunity()) {
      const res = await HttpService.client.getCommunity({ id: communityId });
      if (
        res.state === "success" &&
        needsSelectedCommunity() &&
        token === this.fetchSelectedCommunityToken
      ) {
        this.setState(prev => {
          prev.communitySearchOptions.unshift(
            communityToChoice(res.data.community_view),
          );
          return prev;
        });
      }
    }
  }

  fetchSelectedCreatorToken?: symbol;
  async fetchSelectedCreator({
    creatorId,
  }: Pick<SearchRouteProps, "creatorId">) {
    const token = (this.fetchSelectedCreatorToken = Symbol());
    const needsSelectedCreator = () => {
      return !this.state.creatorSearchOptions.some(
        choice => choice.value === creatorId?.toString(),
      );
    };

    if (!creatorId || !needsSelectedCreator()) {
      return;
    }

    this.setState({ searchCreatorLoading: true });

    const res = await HttpService.client.getPersonDetails({
      person_id: creatorId,
    });

    if (token !== this.fetchSelectedCreatorToken) {
      return;
    }

    if (res.state === "success" && needsSelectedCreator()) {
      this.setState(prev => {
        prev.creatorSearchOptions.push(personToChoice(res.data.person_view));
      });
    }

    this.setState({ searchCreatorLoading: false });
  }

  async fetchAll(props: SearchRouteProps) {
    await Promise.all([
      this.fetchDefaultCommunities(props),
      this.fetchSelectedCommunity(props),
      this.fetchSelectedCreator(props),
      this.search(props),
    ]);
  }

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
        {
          //this.searchForm
        }
        {
          //this.displayResolve()
        }
        {
          //this.displayResults(type)
        }
        {
          //this.resultsCount === 0 && this.state.postsRes.state === "success" && (
          // <span>{I18NextService.i18n.t("no_results")}</span>
          // )
        }
        {this.posts}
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

  get searchForm() {
    const context = this.context as RouterContext;
    return (
      <form
        className="row gx-2 gy-3"
        onSubmit={e => handleSearchSubmit(this, e)}
      >
        <div className="col-auto flex-grow-1 flex-sm-grow-0">
          {/* key is necessary for defaultValue to update when props.q changes,
              e.g. back button. */}
          <input
            key={context.router.history.location.key}
            type="text"
            className="form-control me-2 mb-2 col-sm-8"
            defaultValue={this.props.q ?? ""}
            placeholder={`${I18NextService.i18n.t("search")}...`}
            aria-label={I18NextService.i18n.t("search")}
            required
            minLength={1}
            ref={this.searchInput}
          />
        </div>
        <div className="col-auto">
          <button
            type="submit"
            className="btn btn-light border-light-subtle mb-2"
            aria-label={I18NextService.i18n.t("search")}
          >
            {this.state.postsRes.state === "loading" ? (
              <Spinner />
            ) : (
              <Icon icon="search" />
            )}
          </button>
        </div>
      </form>
    );
  }

  get selects() {
    const { communitySearchOptions, creatorSearchOptions, type } = this.state;
    const { myUserInfo, siteRes } = this.isoData;

    return (
      <>
        <div className="row row-cols-auto align-items-center g-2 g-sm-3 mb-2 mb-sm-3">
          <div className="col">
            <SearchTypeDropdown
              currentOption={type}
              onSelect={val => handleTypeChange(this, val)}
            />
          </div>
          {type === "posts" && (
            <ListPostsFilterBar
              listingType={"all"}
              listingMode={postListingMode}
              sort={sort}
              time={time}
              siteRes={siteRes}
              communityView={communityView}
              communityTagId={tagId}
              showSubscribedMobile={false}
              showSidebarMobile={false}
              myUserInfo={myUserInfo}
              showHidden={showHidden || true}
              showRead={showRead || true}
              hidePostsWithMedia={hidePostsWithMedia}
              selectButtonsHidden={selectButtonsHidden}
              onShowSubscribedMobile={() => {}}
              onShowSidebarMobile={show => handleShowSidebarMobile(this, show)}
              onSortChange={sort => handleSortChange(this, sort)}
              onListingTypeChange={() => {}}
              onListingModeChange={listingMode =>
                handlePostListingModeChange(this, listingMode, myUserInfo)
              }
              onTimeIntervalChange={time => handleTimeChange(this, time)}
              onHideSelectButtons={() => handleHideSelectButtons(this)}
              onShowHiddenChange={hidden =>
                handleShowHiddenChange(this, hidden)
              }
              onHideReadChange={hideRead =>
                handleHideReadChange(this, hideRead)
              }
              onHidePostsWithMediaChange={hidePostsWithMedia =>
                handleHidePostsWithMediaChange(this, hidePostsWithMedia)
              }
              onCommunityTagIdChange={tagId =>
                handleCommunityTagIdChange(this, tagId)
              }
            />
          )}
        </div>
      </>
    );
  }

  // get all() {
  //   const { searchRes: searchResponse } = this.state;
  //   if (searchResponse.state === "success") {
  //     return (
  //       <>
  //         {communityListing(
  //           searchResponse.data.communities,
  //           this.isoData.myUserInfo,
  //         )}
  //         {multiCommunityListing(
  //           searchResponse.data.multi_communities,
  //           this.isoData.myUserInfo,
  //         )}
  //         {personListing(searchResponse.data.persons, this.isoData.myUserInfo)}
  //         {postListing(searchResponse.data.posts, this.isoData)}
  //         {commentListing(searchResponse.data.comments, this.isoData)}
  //       </>
  //     );
  //   } else {
  //     return <></>;
  //   }
  // }

  // get comments() {
  //   const { searchRes: searchResponse, siteRes } = this.state;
  //   const comments =
  //     searchResponse.state === "success" ? searchResponse.data.comments : [];

  //   return (
  //     <CommentNodes
  //       nodes={commentsToFlatNodes(comments)}
  //       viewType={"flat"}
  //       createLoading={undefined}
  //       editLoading={undefined}
  //       fetchChildrenLoading={undefined}
  //       voteLoading={undefined}
  //       viewOnly
  //       postLockedOrRemovedOrDeleted
  //       isTopLevel
  //       showCommunity
  //       showMarkRead={"hide"}
  //       showBadgeForPostCreator={false}
  //       mutePersonName={false}
  //       muteCommunityName
  //       hideAvatar={false}
  //       markReadLoading={undefined}
  //       allLanguages={siteRes.all_languages}
  //       siteLanguages={siteRes.discussion_languages}
  //       myUserInfo={this.isoData.myUserInfo}
  //       localSite={siteRes.site_view.local_site}
  //       admins={this.isoData.siteRes.admins}
  //       showContext={false}
  //       hideImages={false}
  //       // All of these are unused, since its viewonly
  //       onSaveComment={() => {}}
  //       onBlockPerson={() => {}}
  //       onBlockCommunity={() => {}}
  //       onDeleteComment={() => {}}
  //       onRemoveComment={() => {}}
  //       onCommentVote={() => {}}
  //       onCommentReport={() => {}}
  //       onDistinguishComment={() => {}}
  //       onAddModToCommunity={() => {}}
  //       onAddAdmin={() => {}}
  //       onTransferCommunity={() => {}}
  //       onPurgeComment={() => {}}
  //       onPurgePerson={() => {}}
  //       onBanPersonFromCommunity={() => {}}
  //       onBanPerson={() => {}}
  //       onCreateComment={() => {}}
  //       onEditComment={() => {}}
  //       onPersonNote={() => {}}
  //       onLockComment={() => {}}
  //       onWarnComment={form => handleWarnComment(form)}
  //       onMarkRead={() => {}}
  //       onFetchChildren={() => {}}
  //     />
  //   );
  // }

  get posts() {
    const { postsRes, siteRes } = this.state;
    const posts = postsRes.state === "success" ? postsRes.data.items : [];

    return (
      <>
        {posts.map(pv => (
          <div key={pv.post.id} className="row">
            <div className="col-12">
              <PostListing
                postView={pv}
                showCrossPosts="show_separately"
                showCommunity
                enableNsfw={enableNsfw(siteRes)}
                showAdultConsentModal={this.isoData.showAdultConsentModal}
                allLanguages={siteRes.all_languages}
                siteLanguages={siteRes.discussion_languages}
                viewOnly
                topBorder={false}
                myUserInfo={this.isoData.myUserInfo}
                localSite={siteRes.site_view.local_site}
                admins={this.isoData.siteRes.admins}
                postListingMode="list"
                showBody={"hidden"}
                crossPosts={[]}
                communityTags={[]}
                hideImage={false}
                showMarkRead="hide"
                disableAutoMarkAsRead={false}
                editLoading={false}
                markReadLoading={false}
                voteLoading={false}
                mutePersonName={false}
                muteCommunityName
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
            </div>
          </div>
        ))}
      </>
    );
  }

  // get communities() {
  //   const { searchRes: searchResponse } = this.state;
  //   const communities =
  //     searchResponse.state === "success" ? searchResponse.data.communities : [];

  //   return (
  //     <>
  //       <div className="col-12">
  //         {communityListing(communities, this.isoData.myUserInfo)}
  //       </div>
  //     </>
  //   );
  // }

  // get multiCommunities() {
  //   const { searchRes: searchResponse } = this.state;
  //   const multiCommunities =
  //     searchResponse.state === "success"
  //       ? searchResponse.data.multi_communities
  //       : [];

  //   return (
  //     <>
  //       <div className="col-12">
  //         {multiCommunityListing(multiCommunities, this.isoData.myUserInfo)}
  //       </div>
  //     </>
  //   );
  // }

  // get users() {
  //   const { searchRes: searchResponse } = this.state;
  //   const users =
  //     searchResponse.state === "success" ? searchResponse.data.persons : [];

  //   return (
  //     <>
  //       <div className="col-12">
  //         {personListing(users, this.isoData.myUserInfo)}
  //       </div>
  //     </>
  //   );
  // }

  // get resultsCount(): number {
  //   const { searchRes: r } = this.state;

  //   if (r.state === "success") {
  //     const resolveCount = r.data.resolve !== undefined ? 1 : 0;
  //     return (
  //       r.data.posts.length +
  //       r.data.comments.length +
  //       r.data.communities.length +
  //       r.data.persons.length +
  //       r.data.multi_communities.length +
  //       resolveCount
  //     );
  //   } else {
  //     return 0;
  //   }
  // }

  searchToken?: symbol;
  async search(props: SearchRouteProps) {
    const token = (this.searchToken = Symbol());
    const {
      q,
      communityId,
      type,
      listingType,
      titleOnly,
      postUrlOnly,
      creatorId,
    } = props;

    if (q) {
      this.setState({ postsRes: LOADING_REQUEST });
      const postsRes = await HttpService.client.getPosts({ search_term: q });
      this.setState({ postsRes });
    } else {
      this.setState({ postsRes: EMPTY_REQUEST });
    }

    //   this.setState({ searchRes: LOADING_REQUEST });
    //   const searchRes = await HttpService.client.search({
    //     search_term: q,
    //     community_id: communityId ?? undefined,
    //     creator_id: creatorId ?? undefined,
    //     type_: type,
    //     listing_type: listingType,
    //     title_only: titleOnly,
    //     post_url_only: postUrlOnly,
    //     limit: fetchLimit,
    //   });
    //   if (token !== this.searchToken) {
    //     return;
    //   }
    //   this.setState({ searchRes });
    // } else {
    //   this.setState({ searchRes: EMPTY_REQUEST });
    // }
  }

  getQ(): string | undefined {
    return this.searchInput.current?.value ?? this.props.q;
  }

  updateUrl(props: Partial<SearchProps>) {
    const {
      q,
      type,
      listingType,
      titleOnly,
      postUrlOnly,
      communityId,
      creatorId,
      cursor,
    } = {
      ...this.props,
      ...props,
    };

    const queryParams: QueryParams<SearchProps> = {
      q,
      type,
      listingType,
      titleOnly: titleOnly?.toString(),
      postUrlOnly: postUrlOnly?.toString(),
      communityId: communityId?.toString(),
      creatorId: creatorId?.toString(),
      cursor,
    };

    this.props.history.push(`/search${getQueryString(queryParams)}`);
  }
}

const handleCreatorSearch = debounce(async (i: Search, text: string) => {
  if (text.length > 0) {
    const { creatorId } = i.props;
    const { creatorSearchOptions } = i.state;

    i.setState({ searchCreatorLoading: true });

    const newOptions = creatorSearchOptions
      .filter(choice => getIdFromString(choice.value) === creatorId)
      .concat((await searchUsers(text)).map(personToChoice));

    i.setState({
      searchCreatorLoading: false,
      creatorSearchOptions: newOptions,
    });
  }
});

const handleCommunitySearch = debounce(async (i: Search, text: string) => {
  if (text.length > 0) {
    const { communityId } = i.props;
    const { communitySearchOptions } = i.state;

    i.setState({
      searchCommunitiesLoading: true,
    });

    const newOptions = communitySearchOptions
      .filter(choice => getIdFromString(choice.value) === communityId)
      .concat((await searchCommunities(text)).map(communityToChoice));

    i.setState({
      searchCommunitiesLoading: false,
      communitySearchOptions: newOptions,
    });
  }
});

function handleTitleOnlyChange(i: Search, titleOnly: boolean) {
  // Don't allow post url and post title only to be checked at the same time
  i.updateUrl({ titleOnly, q: i.getQ(), postUrlOnly: false });
}

function handlePostUrlOnlyChange(i: Search, postUrlOnly: boolean) {
  // Don't allow post url and post title only to be checked at the same time
  i.updateUrl({ postUrlOnly, q: i.getQ(), titleOnly: false });
}

function handleTypeChange(i: Search, type: SearchTypeNoAll) {
  i.updateUrl({
    type,
    cursor: undefined,
    q: i.getQ(),
  });
}

function handleListingTypeChange(i: Search, listingType: ListingType) {
  i.updateUrl({
    listingType,
    cursor: undefined,
    q: i.getQ(),
  });
}

function handleCommunityFilterChange(i: Search, choices: Choice[]) {
  i.updateUrl({
    communityId: getIdFromString(choices[0].value),
    cursor: undefined,
    q: i.getQ(),
  });
}

function handleCreatorFilterChange(i: Search, choices: Choice[]) {
  i.updateUrl({
    creatorId: getIdFromString(choices[0].value),
    cursor: undefined,
    q: i.getQ(),
  });
}

function handleSearchSubmit(i: Search, event: FormEvent<HTMLFormElement>) {
  event.preventDefault();

  i.updateUrl({
    q: i.getQ(),
    cursor: undefined,
  });
}
