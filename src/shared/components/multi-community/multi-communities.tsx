import { editMultiCommunity, setIsoData, WithHead } from "@utils/app";
import {
  getQueryParams,
  getQueryString,
  resourcesSettled,
} from "@utils/helpers";
import type { ItemIdAndRes, QueryParams } from "@utils/types";
import { itemLoading, RouteDataResponse } from "@utils/types";
import { Component, InfernoNode } from "inferno";
import {
  LemmyHttp,
  ListMultiCommunities,
  PagedResponse,
  MultiCommunityView,
  MultiCommunityId,
  MultiCommunityListingType,
  MultiCommunityResponse,
  MultiCommunitySortType,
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
import { multiCommunityLimit } from "@utils/config";
import { getHttpBaseInternal } from "@utils/env";
import { IRoutePropsWithFetch } from "@utils/routes";
import { RouteComponentProps, RouterContext } from "inferno-router";
import { scrollMixin } from "../mixins/scroll-mixin";
import { isBrowser } from "@utils/browser";
import { PaginatorCursor } from "@components/common/paginator-cursor";
import { CreateMultiCommunityButton } from "@components/common/content-actions/create-item-buttons";
import { ListMultiCommunitiesFilterBar } from "@components/common/list-multi-communities-filter-bar";
import {
  Interval,
  intervalFromQuery,
  intervalToQuery,
  intervalToSeconds,
} from "@components/common/time-interval-filter";
import { MultiCommunityListItem } from "./multi-community-list-item";

type MultiCommunitiesData = RouteDataResponse<{
  listMultiCommunitiesRes: PagedResponse<MultiCommunityView>;
}>;

interface State {
  listMultiCommunitiesRes: RequestState<PagedResponse<MultiCommunityView>>;
  isIsomorphic: boolean;
  followRequest?: ItemIdAndRes<MultiCommunityId, MultiCommunityResponse>;
}

interface Props {
  listingType: MultiCommunityListingType;
  sort: MultiCommunitySortType;
  time: Interval;
  cursor?: PaginationCursor;
}

function getListingTypeFromQuery(
  listingType?: string,
): MultiCommunityListingType {
  return listingType ? (listingType as MultiCommunityListingType) : "local";
}

function getSortTypeFromQuery(type?: string): MultiCommunitySortType {
  return type ? (type as MultiCommunitySortType) : "subscribers";
}

export function getMultiCommunitiesQueryParams(source?: string): Props {
  return getQueryParams<Props>(
    {
      listingType: getListingTypeFromQuery,
      sort: getSortTypeFromQuery,
      time: intervalFromQuery,
      cursor: (cursor?: string) => cursor,
    },
    source,
  );
}

type PathProps = Record<string, never>;
type RouteProps = RouteComponentProps<PathProps> & Props & WithHead;
export type MultiCommunitiesFetchConfig = IRoutePropsWithFetch<
  MultiCommunitiesData,
  PathProps,
  Props
>;

@scrollMixin
export class MultiCommunities extends Component<RouteProps, State> {
  private isoData = setIsoData<MultiCommunitiesData>(this.context);
  state: State = {
    listMultiCommunitiesRes: EMPTY_REQUEST,
    isIsomorphic: false,
  };

  loadingSettled() {
    return resourcesSettled([this.state.listMultiCommunitiesRes]);
  }

  constructor(props: RouteProps, context: object) {
    super(props, context);

    // Only fetch the data if coming from another route
    if (FirstLoadService.isFirstLoad) {
      const { listMultiCommunitiesRes } = this.isoData.routeData;

      this.state = {
        ...this.state,
        listMultiCommunitiesRes,
        isIsomorphic: true,
      };
    }
  }

  async componentWillMount() {
    if (!this.state.isIsomorphic && isBrowser()) {
      await this.refetch(this.props);
    }
  }

  async componentWillReceiveProps(nextProps: RouteProps) {
    await this.refetch(nextProps);
  }

  get documentTitle(): string {
    return `${I18NextService.i18n.t("multi_communities")} - ${
      this.isoData.siteRes?.site_view.site.name
    }`;
  }

  renderListings(): InfernoNode | void {
    switch (this.state.listMultiCommunitiesRes.state) {
      case "loading":
        return (
          <h5>
            <Spinner large />
          </h5>
        );
      case "success": {
        const loadingId = this.state.followRequest
          ? itemLoading(this.state.followRequest)
          : undefined;
        return (
          <ul className="list-group list-group-flush">
            {this.state.listMultiCommunitiesRes.data.items.map(v => (
              <MultiCommunityListItem
                key={v.multi.id}
                multiCommunityView={v}
                myUserInfo={this.isoData.myUserInfo}
                loading={loadingId === v.multi.id}
                onFollow={(multiCommunityId, follow) =>
                  handleFollow(this, multiCommunityId, follow)
                }
              />
            ))}
          </ul>
        );
      }
    }
  }

  render() {
    const { listingType, sort, time } = this.props;
    const myUserInfo = this.isoData.myUserInfo;
    const siteRes = this.isoData.siteRes;
    htmlTags({
      head: this.props.head,
      title: this.documentTitle,
      context: this.context as RouterContext,
    });

    return (
      <div className="multi-communities container-lg">
        <div>
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h1 className="h4 mb-0">
              {I18NextService.i18n.t("multi_communities")}
            </h1>
            <CreateMultiCommunityButton
              myUserInfo={myUserInfo}
              blockButton={false}
            />
          </div>

          <div className="row align-items-center g-2 mb-3">
            <div className="col-12 col-md-auto d-flex flex-wrap align-items-center gap-2">
              <ListMultiCommunitiesFilterBar
                listingType={listingType}
                sort={sort}
                time={time}
                siteRes={siteRes}
                onSortChange={sort => handleSortChange(this, sort)}
                onListingTypeChange={listingType =>
                  handleListingTypeChange(this, listingType)
                }
                onTimeIntervalChange={time => handleTimeChange(this, time)}
              />
            </div>
          </div>

          <div>{this.renderListings()}</div>
          <PaginatorCursor
            current={this.props.cursor}
            resource={this.state.listMultiCommunitiesRes}
            onPageChange={cursor => handlePageChange(this, cursor)}
          />
        </div>
      </div>
    );
  }

  updateUrl(props: Partial<Props>) {
    const { listingType, sort, time, cursor } = { ...this.props, ...props };

    const queryParams: QueryParams<Props> = {
      listingType: listingType,
      sort: sort,
      time: intervalToQuery(time),
      cursor,
    };

    this.props.history.push(`/multi_communities${getQueryString(queryParams)}`);
  }

  static fetchInitialData = async ({
    headers,
    query: { listingType, sort, time, cursor },
  }: InitialFetchRequest<PathProps, Props>): Promise<MultiCommunitiesData> => {
    const client = wrapClient(
      new LemmyHttp(getHttpBaseInternal(), { headers }),
    );
    // TODO add time range picker
    const form: ListMultiCommunities = {
      type_: listingType,
      sort,
      time_range_seconds: intervalToSeconds(time),
      limit: multiCommunityLimit,
      page_cursor: cursor,
    };

    return {
      listMultiCommunitiesRes: await client.listMultiCommunities(form),
    };
  };

  fetchToken?: symbol;
  async refetch({ listingType, sort, time, cursor }: Props) {
    const token = (this.fetchToken = Symbol());
    this.setState({ listMultiCommunitiesRes: LOADING_REQUEST });
    const listMultiCommunitiesRes =
      await HttpService.client.listMultiCommunities({
        type_: listingType,
        sort: sort,
        time_range_seconds: intervalToSeconds(time),
        limit: multiCommunityLimit,
        page_cursor: cursor,
      });
    if (token === this.fetchToken) {
      this.setState({ listMultiCommunitiesRes });
    }
  }

  findAndUpdateMultiCommunity(res: RequestState<MultiCommunityResponse>) {
    this.setState(s => {
      if (
        s.listMultiCommunitiesRes.state === "success" &&
        res.state === "success"
      ) {
        s.listMultiCommunitiesRes.data.items = editMultiCommunity(
          res.data.multi_community_view,
          s.listMultiCommunitiesRes.data.items,
        );
      }
      return s;
    });
  }
}

function handlePageChange(i: MultiCommunities, cursor?: PaginationCursor) {
  i.updateUrl({ cursor });
}

function handleSortChange(i: MultiCommunities, val: MultiCommunitySortType) {
  i.updateUrl({ sort: val, cursor: undefined });
}

function handleTimeChange(i: MultiCommunities, val: Interval) {
  i.updateUrl({ time: val, cursor: undefined });
}

function handleListingTypeChange(
  i: MultiCommunities,
  val: MultiCommunityListingType,
) {
  i.updateUrl({
    listingType: val,
    cursor: undefined,
  });
}

async function handleFollow(
  i: MultiCommunities,
  multi_community_id: MultiCommunityId,
  follow: boolean,
) {
  i.setState({
    followRequest: { id: multi_community_id, res: LOADING_REQUEST },
  });
  const res = await HttpService.client.followMultiCommunity({
    multi_community_id,
    follow,
  });
  i.setState({ followRequest: undefined });
  i.findAndUpdateMultiCommunity(res);
}
