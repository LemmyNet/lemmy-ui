import { editCommunity, setIsoData, WithHead } from "@utils/app";
import {
  getQueryParams,
  getQueryString,
  resourcesSettled,
  numToSI,
} from "@utils/helpers";
import type { QueryParams } from "@utils/types";
import { RouteDataResponse } from "@utils/types";
import { Component, FormEvent, InfernoNode } from "inferno";
import {
  CommunityResponse,
  CommunitySortType,
  GetRandomCommunity,
  LemmyHttp,
  ListCommunities,
  PagedResponse,
  CommunityView,
  ListingType,
  PaginationCursor,
} from "lemmy-js-client";
import { InitialFetchRequest } from "@utils/types";
import { FirstLoadService } from "@services/FirstLoadService";
import { I18NextService } from "@services/I18NextService";

import {
  EMPTY_REQUEST,
  HttpService,
  LOADING_REQUEST,
  RequestState,
  wrapClient,
} from "@services/HttpService";
import { htmlTags } from "@components/common/html-tags";
import { Spinner } from "@components/common/icon";
import { SubscribeButton } from "@components/common/subscribe-button";
import { Icon } from "@components/common/icon";
import { communityLink, CommunityLink } from "./community-link";
import { communityLimit } from "@utils/config";
import { getHttpBaseInternal } from "@utils/env";
import { IRoutePropsWithFetch } from "@utils/routes";
import { RouteComponentProps, RouterContext } from "inferno-router";
import { scrollMixin } from "../mixins/scroll-mixin";
import { isBrowser } from "@utils/browser";
import { PaginatorCursor } from "@components/common/paginator-cursor";
import { ResponsiveTableRowHeader, TableHr } from "@components/common/tables";
import { CreateCommunityButton } from "@components/common/content-actions/create-item-buttons";
import { ListCommunitiesFilterBar } from "@components/common/list-communities-filter-bar";
import {
  Interval,
  intervalFromQuery,
  intervalToQuery,
  intervalToSeconds,
} from "@components/common/time-interval-filter";

type CommunitiesData = RouteDataResponse<{
  listCommunitiesResponse: PagedResponse<CommunityView>;
}>;

interface CommunitiesState {
  listCommunitiesResponse: RequestState<PagedResponse<CommunityView>>;
  searchText: string;
  isIsomorphic: boolean;
}

interface CommunitiesProps {
  listingType: ListingType;
  sort: CommunitySortType;
  time: Interval;
  cursor?: PaginationCursor;
}

function getListingTypeFromQuery(listingType?: string): ListingType {
  return listingType ? (listingType as ListingType) : "local";
}

function getSortTypeFromQuery(type?: string): CommunitySortType {
  return type ? (type as CommunitySortType) : "active_monthly";
}

export function getCommunitiesQueryParams(source?: string): CommunitiesProps {
  return getQueryParams<CommunitiesProps>(
    {
      listingType: getListingTypeFromQuery,
      sort: getSortTypeFromQuery,
      time: intervalFromQuery,
      cursor: (cursor?: string) => cursor,
    },
    source,
  );
}

type CommunitiesPathProps = Record<string, never>;
type CommunitiesRouteProps = RouteComponentProps<CommunitiesPathProps> &
  CommunitiesProps &
  WithHead;
export type CommunitiesFetchConfig = IRoutePropsWithFetch<
  CommunitiesData,
  CommunitiesPathProps,
  CommunitiesProps
>;

@scrollMixin
export class Communities extends Component<
  CommunitiesRouteProps,
  CommunitiesState
> {
  private isoData = setIsoData<CommunitiesData>(this.context);
  state: CommunitiesState = {
    listCommunitiesResponse: EMPTY_REQUEST,
    searchText: "",
    isIsomorphic: false,
  };

  loadingSettled() {
    return resourcesSettled([this.state.listCommunitiesResponse]);
  }

  constructor(props: CommunitiesRouteProps, context: object) {
    super(props, context);

    // Only fetch the data if coming from another route
    if (FirstLoadService.isFirstLoad) {
      const { listCommunitiesResponse } = this.isoData.routeData;

      this.state = {
        ...this.state,
        listCommunitiesResponse,
        isIsomorphic: true,
      };
    }
  }

  async componentWillMount() {
    if (!this.state.isIsomorphic && isBrowser()) {
      await this.refetch(this.props);
    }
  }

  async componentWillReceiveProps(nextProps: CommunitiesRouteProps) {
    await this.refetch(nextProps);
  }

  get documentTitle(): string {
    return `${I18NextService.i18n.t("communities")} - ${
      this.isoData.siteRes?.site_view.site.name
    }`;
  }

  renderListingsTable(): InfernoNode | void {
    const nameCols = "col-6 col-md-7";
    // 5 of these
    const countCols = "col-6 col-md-1";

    switch (this.state.listCommunitiesResponse.state) {
      case "loading":
        return (
          <h5>
            <Spinner large />
          </h5>
        );
      case "success": {
        return (
          <div id="community_table">
            <div className="d-none d-md-block">
              <div className="row">
                <div className={`${nameCols} fw-bold`}>
                  {I18NextService.i18n.t("name")}
                </div>
                <div className={`${countCols} fw-bold`}>
                  {I18NextService.i18n.t("community_visibility")}
                </div>
                <div className={`${countCols} fw-bold`}>
                  {I18NextService.i18n.t("users")} /{" "}
                  {I18NextService.i18n.t("month")}
                </div>
                <div className={`${countCols} fw-bold`}>
                  {I18NextService.i18n.t("posts")}
                </div>
                <div className={`${countCols} fw-bold`}>
                  {I18NextService.i18n.t("comments")}
                </div>
              </div>
              <TableHr />
            </div>
            {this.state.listCommunitiesResponse.data.items.map(cv => (
              <>
                <div className="row">
                  <ResponsiveTableRowHeader title={"name"} />
                  <div className={nameCols}>
                    <CommunityLink
                      community={cv.community}
                      myUserInfo={this.isoData.myUserInfo}
                      muted={false}
                    />
                  </div>
                  <ResponsiveTableRowHeader title={"community_visibility"} />
                  <div className={countCols}>
                    {I18NextService.i18n.t(
                      `community_visibility_${cv.community.visibility}`,
                    )}
                  </div>
                  <ResponsiveTableRowHeader title={"users"} />
                  <div className={countCols}>
                    {numToSI(cv.community.users_active_month)}
                  </div>
                  <ResponsiveTableRowHeader title={"posts"} />
                  <div className={countCols}>{numToSI(cv.community.posts)}</div>
                  <ResponsiveTableRowHeader title={"comments"} />
                  <div className={countCols}>
                    {numToSI(cv.community.comments)}
                  </div>
                  <div className={countCols}>
                    <SubscribeButton
                      followState={cv.community_actions?.follow_state}
                      apId={cv.community.ap_id}
                      onFollow={() => handleFollow(this, cv.community.id, true)}
                      onUnFollow={() =>
                        handleFollow(this, cv.community.id, false)
                      }
                      isLink
                      showRemoteFetch={!this.isoData.myUserInfo}
                    />
                  </div>
                </div>
                <hr />
              </>
            ))}
          </div>
        );
      }
    }
  }

  render() {
    const { listingType, sort, time, head } = this.props;
    const myUserInfo = this.isoData.myUserInfo;
    const siteRes = this.isoData.siteRes;
    const localSite = siteRes.site_view.local_site;

    htmlTags({
      head,
      title: this.documentTitle,
      context: this.context as RouterContext,
    });

    return (
      <div className="communities container-lg">
        <div>
          <h1 className="h4 mb-4">
            {I18NextService.i18n.t("list_of_communities")}
          </h1>
          <div className="row row-cols-auto align-items-center g-3 mb-2">
            <ListCommunitiesFilterBar
              listingType={listingType}
              sort={sort}
              time={time}
              siteRes={siteRes}
              myUserInfo={myUserInfo}
              onSortChange={sort => handleSortChange(this, sort)}
              onTimeIntervalChange={time => handleTimeChange(this, time)}
              onListingTypeChange={listingType =>
                handleListingTypeChange(this, listingType)
              }
            />
            <div className="col">
              <CreateCommunityButton
                localSite={localSite}
                myUserInfo={myUserInfo}
                blockButton={false}
              />
            </div>
            <div className="col me-auto">
              <button
                className="btn btn-sm btn-light border-outline-subtle"
                onClick={() => handleVisitRandomCommunity(this)}
                aria-label={I18NextService.i18n.t("visit_random_community")}
                data-tippy-content={I18NextService.i18n.t(
                  "visit_random_community",
                )}
              >
                <Icon icon="shuffle" />
              </button>
            </div>
            <div className="col">{this.searchForm()}</div>
          </div>
          <div>{this.renderListingsTable()}</div>
          <PaginatorCursor
            current={this.props.cursor}
            resource={this.state.listCommunitiesResponse}
            onPageChange={cursor => handlePageChange(this, cursor)}
          />
        </div>
      </div>
    );
  }

  searchForm() {
    return (
      <form className="d-flex col" onSubmit={e => handleSearchSubmit(this, e)}>
        <input
          type="text"
          id="communities-search"
          className="form-control"
          value={this.state.searchText}
          placeholder={`${I18NextService.i18n.t("search")}...`}
          onInput={e => handleSearchChange(this, e)}
          required
          minLength={3}
        />
        <label className="visually-hidden" htmlFor="communities-search">
          {I18NextService.i18n.t("search")}
        </label>
        <button
          type="submit"
          className="btn btn-light border-light-subtle ms-1"
          aria-label={I18NextService.i18n.t("search")}
        >
          <Icon icon="search" />
        </button>
      </form>
    );
  }

  updateUrl(props: Partial<CommunitiesProps>) {
    const { listingType, sort, time, cursor } = { ...this.props, ...props };

    const queryParams: QueryParams<CommunitiesProps> = {
      listingType: listingType,
      sort,
      time: intervalToQuery(time),
      cursor,
    };

    this.props.history.push({
      pathname: "/communities",
      search: getQueryString(queryParams),
    });
  }

  static fetchInitialData = async ({
    headers,
    query: { listingType, sort, time, cursor },
  }: InitialFetchRequest<
    CommunitiesPathProps,
    CommunitiesProps
  >): Promise<CommunitiesData> => {
    const client = wrapClient(
      new LemmyHttp(getHttpBaseInternal(), { headers }),
    );
    const listCommunitiesForm: ListCommunities = {
      type_: listingType,
      sort,
      time_range_seconds: intervalToSeconds(time),
      limit: communityLimit,
      page_cursor: cursor,
    };

    return {
      listCommunitiesResponse:
        await client.listCommunities(listCommunitiesForm),
    };
  };

  fetchToken?: symbol;
  async refetch({ listingType, sort, time, cursor }: CommunitiesProps) {
    const token = (this.fetchToken = Symbol());
    this.setState({ listCommunitiesResponse: LOADING_REQUEST });
    const listCommunitiesResponse = await HttpService.client.listCommunities({
      type_: listingType,
      sort: sort,
      time_range_seconds: intervalToSeconds(time),
      limit: communityLimit,
      page_cursor: cursor,
    });
    if (token === this.fetchToken) {
      this.setState({ listCommunitiesResponse });
    }
  }

  findAndUpdateCommunity(res: RequestState<CommunityResponse>) {
    this.setState(s => {
      if (
        s.listCommunitiesResponse.state === "success" &&
        res.state === "success"
      ) {
        s.listCommunitiesResponse.data.items = editCommunity(
          res.data.community_view,
          s.listCommunitiesResponse.data.items,
        );
      }
      return s;
    });
  }
}

function handlePageChange(i: Communities, cursor?: PaginationCursor) {
  i.updateUrl({ cursor });
}

function handleSortChange(i: Communities, val: CommunitySortType) {
  i.updateUrl({ sort: val, cursor: undefined });
}

function handleTimeChange(i: Communities, val: Interval) {
  i.updateUrl({ time: val, cursor: undefined });
}

function handleListingTypeChange(i: Communities, val: ListingType) {
  i.updateUrl({
    listingType: val,
    cursor: undefined,
  });
}

function handleSearchChange(
  i: Communities,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState({ searchText: event.target.value });
}

function handleSearchSubmit(i: Communities, event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const searchParamEncoded = i.state.searchText;
  const { listingType } = i.props;
  const context = i.context as RouterContext;
  context.router.history.push(
    `/search${getQueryString({ q: searchParamEncoded, type: "communities", listingType })}`,
  );
}

async function handleVisitRandomCommunity(i: Communities) {
  const form: GetRandomCommunity = {
    type_: i.props.listingType,
  };

  const res = await HttpService.client.getRandomCommunity(form);

  if (res.state === "success") {
    const link = communityLink(res.data.community_view.community).link;
    const context = i.context as RouterContext;
    context.router.history.push(link);
  }
}

async function handleFollow(
  i: Communities,
  communityId: number,
  follow: boolean,
) {
  const res = await HttpService.client.followCommunity({
    community_id: communityId,
    follow: follow,
  });
  i.findAndUpdateCommunity(res);
}
