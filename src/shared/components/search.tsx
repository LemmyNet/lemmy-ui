import {
  communityToChoice,
  enableNsfw,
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

type ResAndFilterData = PostResData;
type PostResData = {
  type_: "posts";
  postsRes: RequestState<PagedResponse<PostView>>;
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

type SearchState = {
  searchTerm?: string;
  type_: SearchTypeNoAll;
  data: ResAndFilterData;
  // TODO figure out how to handle top-level community / creator fetching
  selectedCommunityId?: number;
  selectedCreatorId?: number;
  cursor?: PaginationCursor;
  communitySearchOptions: Choice[];
  creatorSearchOptions: Choice[];
  // TODO loading here is messed up
  searchCommunitiesLoading: boolean;
  searchCreatorLoading: boolean;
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
    data: {
      type_: "posts",
      postsRes: {
        state: "empty",
      },
      listingMode: "list",
      listingType: "all",
      sort: "active",
      time: ALL_TIME_INTERVAL,
      showHidden: true,
      showRead: true,
      hidePostsWithMedia: false,
      selectButtonsHidden: true,
      titleOnly: false,
      postUrlOnly: false,
    },
    type_: "posts",
    creatorSearchOptions: [],
    communitySearchOptions: [],
    searchCreatorLoading: false,
    searchCommunitiesLoading: false,
  };

  // async componentWillMount() {
  //   if (!this.state.isIsomorphic && isBrowser()) {
  //     await this.fetchAll(this.props);
  //   }
  // }

  // componentDidMount() {
  //   if (this.props.history.action !== Action.Pop || this.state.isIsomorphic) {
  //     this.searchInput.current?.select();
  //   }
  // }

  // async componentWillReceiveProps(nextProps: any) {
  // if (nextProps.communityId !== this.props.communityId) {
  //   await this.fetchSelectedCommunity(nextProps);
  // }
  // if (nextProps.creatorId !== this.props.creatorId) {
  //   await this.fetchSelectedCreator(nextProps);
  // }
  // await this.search(nextProps);
  // }

  // fetchDefaultCommunitiesToken?: symbol;
  // async fetchDefaultCommunities({
  //   communityId,
  // }: Pick<SearchRouteProps, "communityId">) {
  //   const token = (this.fetchDefaultCommunitiesToken = Symbol());
  //   this.setState({
  //     searchCommunitiesLoading: true,
  //   });

  //   const res = await HttpService.client.listCommunities({
  //     type_: defaultListingType,
  //     sort: defaultCommunitySortType,
  //     limit: fetchLimit,
  //   });

  //   if (token !== this.fetchDefaultCommunitiesToken) {
  //     return;
  //   }

  //   if (res.state === "success") {
  //     const retainSelected: false | undefined | Choice =
  //       !res.data.items.some(cv => cv.community.id === communityId) &&
  //       this.state.communitySearchOptions.find(
  //         choice => choice.value === communityId?.toString(),
  //       );
  //     const choices = res.data.items.map(communityToChoice);
  //     this.setState({
  //       communitySearchOptions: retainSelected
  //         ? [retainSelected, ...choices]
  //         : choices,
  //     });
  //   }

  //   this.setState({
  //     searchCommunitiesLoading: false,
  //   });
  // }

  // fetchSelectedCommunityToken?: symbol;
  // async fetchSelectedCommunity({
  //   communityId,
  // }: Pick<SearchRouteProps, "communityId">) {
  //   const token = (this.fetchSelectedCommunityToken = Symbol());
  //   const needsSelectedCommunity = () => {
  //     return !this.state.communitySearchOptions.some(
  //       choice => choice.value === communityId?.toString(),
  //     );
  //   };
  //   if (communityId && needsSelectedCommunity()) {
  //     const res = await HttpService.client.getCommunity({ id: communityId });
  //     if (
  //       res.state === "success" &&
  //       needsSelectedCommunity() &&
  //       token === this.fetchSelectedCommunityToken
  //     ) {
  //       this.setState(prev => {
  //         prev.communitySearchOptions.unshift(
  //           communityToChoice(res.data.community_view),
  //         );
  //         return prev;
  //       });
  //     }
  //   }
  // }

  // fetchSelectedCreatorToken?: symbol;
  // async fetchSelectedCreator({
  //   creatorId,
  // }: Pick<SearchRouteProps, "creatorId">) {
  //   const token = (this.fetchSelectedCreatorToken = Symbol());
  //   const needsSelectedCreator = () => {
  //     return !this.state.creatorSearchOptions.some(
  //       choice => choice.value === creatorId?.toString(),
  //     );
  //   };

  //   if (!creatorId || !needsSelectedCreator()) {
  //     return;
  //   }

  //   this.setState({ searchCreatorLoading: true });

  //   const res = await HttpService.client.getPersonDetails({
  //     person_id: creatorId,
  //   });

  //   if (token !== this.fetchSelectedCreatorToken) {
  //     return;
  //   }

  //   if (res.state === "success" && needsSelectedCreator()) {
  //     this.setState(prev => {
  //       prev.creatorSearchOptions.push(personToChoice(res.data.person_view));
  //     });
  //   }

  //   this.setState({ searchCreatorLoading: false });
  // }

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

  get selects() {
    const {
      data,
      type_,
      searchTerm,
      communitySearchOptions,
      selectedCommunityId,
      creatorSearchOptions,
      selectedCreatorId,
    } = this.state;
    const { myUserInfo, siteRes } = this.isoData;

    return (
      <>
        <div className="row row-cols-auto align-items-center g-2 g-sm-3 mb-2 mb-sm-3">
          <div className="col">
            <SearchTypeDropdown
              currentOption={type_}
              onSelect={val => handleTypeChange(this, val)}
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
                searchTerm,
                titleOnly: data.titleOnly,
                urlOnly: data.postUrlOnly,
                communitySearchOptions,
                selectedCommunityId,
                creatorSearchOptions,
                selectedCreatorId,
                loading: data.postsRes.state === "loading",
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
                handlePostListingTypeChange(this, type_)
              }
              onListingModeChange={mode =>
                handlePostListingModeChange(this, mode, myUserInfo)
              }
              onTimeIntervalChange={time => handlePostTimeChange(this, time)}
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
    const { data, searchTerm } = this.state;
    const { siteRes, myUserInfo, showAdultConsentModal } = this.isoData;
    const posts =
      data.type_ === "posts" && data.postsRes.state === "success"
        ? data.postsRes.data.items
        : [];

    return (
      <PostListings
        posts={posts}
        showCrossPosts="show_separately"
        showCommunity
        showNoPosts={!!searchTerm && data.postsRes.state === "success"}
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
  async search() {
    const { data, searchTerm, selectedCommunityId, selectedCreatorId } =
      this.state;
    const token = (this.searchToken = Symbol());
    // Loading
    this.setState(s => {
      if (s.data.type_ === "posts") {
        s.data.postsRes = LOADING_REQUEST;
      }
      return s;
    });

    // Setting data
    if (token === this.searchToken) {
      // TODO type this
      let res: RequestState<PagedResponse<PostView>>;
      if (data.type_ === "posts") {
        // TODO add tags, creatorId, communityId
        res = await HttpService.client.getPosts({
          // TODO add other terms
          search_term: searchTerm,
          community_id: selectedCommunityId,
          creator_id: selectedCreatorId,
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
      }
      this.setState(s => {
        if (s.data.type_ === "posts") {
          s.data.postsRes = res;
        }
        return s;
      });
    }
  }
}

const handleCreatorSearch = debounce(async (i: Search, text: string) => {
  if (text.length > 0) {
    const { creatorSearchOptions, selectedCreatorId } = i.state;

    i.setState({ searchCreatorLoading: true });

    const newOptions = creatorSearchOptions
      .filter(choice => getIdFromString(choice.value) === selectedCreatorId)
      .concat((await searchUsers(text)).map(personToChoice));

    i.setState({
      searchCreatorLoading: false,
      creatorSearchOptions: newOptions,
    });
  }
});

// TODO these should probably be made to return the options and loading, instead of setting the top level state
const handleCommunitySearch = debounce(async (i: Search, text: string) => {
  if (text.length > 0) {
    const { communitySearchOptions, selectedCommunityId } = i.state;

    i.setState({
      searchCommunitiesLoading: true,
    });

    const newOptions = communitySearchOptions
      .filter(choice => getIdFromString(choice.value) === selectedCommunityId)
      .concat((await searchCommunities(text)).map(communityToChoice));

    i.setState({
      searchCommunitiesLoading: false,
      communitySearchOptions: newOptions,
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

function handlePostListingTypeChange(i: Search, val: ListingType) {
  i.setState(s => {
    if (s.data.type_ === "posts") {
      s.data.listingType = val;
    }
    return s;
  });
}

function handlePostSortChange(i: Search, val: PostSortType) {
  i.setState(s => {
    if (s.data.type_ === "posts") {
      s.data.sort = val;
    }
    return s;
  });
}

function handlePostTimeChange(i: Search, val: Interval) {
  i.setState(s => {
    if (s.data.type_ === "posts") {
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

function handleTypeChange(i: Search, type_: SearchTypeNoAll) {
  i.setState({ type_ });
}

function handleSearchTermChange(i: Search, searchTerm: string) {
  i.setState({ searchTerm });
}

function handleCommunitySelectChange(i: Search, choice: Choice) {
  i.setState({ selectedCommunityId: getIdFromString(choice.value) });
}

function handleCreatorSelectChange(i: Search, choice: Choice) {
  i.setState({ selectedCreatorId: getIdFromString(choice.value) });
}
