import {
  editMultiCommunity,
  setIsoData,
  showLocal,
  WithHead,
} from "@utils/app";
import {
  getQueryParams,
  getQueryString,
  resourcesSettled,
} from "@utils/helpers";
import type { ItemIdAndRes, QueryParams } from "@utils/types";
import { itemLoading, RouteDataResponse } from "@utils/types";
import { Component, FormEvent, InfernoNode } from "inferno";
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
import { Icon, Spinner } from "@components/common/icon";
import { MultiCommunitiesSortDropdown } from "@components/common/sort-dropdown";
import { displayNameMinLength, multiCommunityLimit } from "@utils/config";
import { getHttpBaseInternal } from "@utils/env";
import { IRoutePropsWithFetch } from "@utils/routes";
import { RouteComponentProps, RouterContext } from "inferno-router";
import { scrollMixin } from "../mixins/scroll-mixin";
import { isBrowser } from "@utils/browser";
import { PaginatorCursor } from "@components/common/paginator-cursor";
import { MultiCommunityListItem } from "./multi-community-list-item";
import { MultiCommunityListingTypeDropdown } from "@components/common/multi-community-listing-type-dropdown";
import { CreateMultiCommunityButton } from "@components/common/content-actions/create-item-buttons";

type MultiCommunitiesData = RouteDataResponse<{
  listMultiCommunitiesRes: PagedResponse<MultiCommunityView>;
}>;

interface State {
  listMultiCommunitiesRes: RequestState<PagedResponse<MultiCommunityView>>;
  searchText: string;
  isIsomorphic: boolean;
  followRequest?: ItemIdAndRes<MultiCommunityId, MultiCommunityResponse>;
}

interface Props {
  listingType: MultiCommunityListingType;
  sort: MultiCommunitySortType;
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
    searchText: "",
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
    const { listingType, sort } = this.props;
    const myUserInfo = this.isoData.myUserInfo;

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
              <MultiCommunityListingTypeDropdown
                currentOption={listingType}
                showLocal={showLocal(this.isoData)}
                showSubscribed
                onSelect={val => handleListingTypeChange(this, val)}
              />
              <MultiCommunitiesSortDropdown
                currentOption={sort}
                onSelect={val => handleSortChange(this, val)}
                showLabel
              />
            </div>
            <div className="col-12 col-md-5 col-lg-4 ms-md-auto">
              {this.searchForm()}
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

  searchForm() {
    return (
      <form
        className="d-flex gap-1"
        onSubmit={e => handleSearchSubmit(this, e)}
      >
        <label className="visually-hidden" htmlFor="multi-communities-search">
          {I18NextService.i18n.t("search")}
        </label>
        <input
          type="search"
          id="multi-communities-search"
          className="form-control form-control-sm"
          value={this.state.searchText}
          placeholder={`${I18NextService.i18n.t("search")}...`}
          onInput={e => handleSearchChange(this, e)}
          required
          minLength={displayNameMinLength}
        />
        <button
          type="submit"
          className="btn btn-sm btn-light border-light-subtle flex-shrink-0 d-inline-flex align-items-center justify-content-center"
          aria-label={I18NextService.i18n.t("search")}
        >
          <Icon icon="search" />
        </button>
      </form>
    );
  }

  updateUrl(props: Partial<Props>) {
    const { listingType, sort, cursor } = { ...this.props, ...props };

    const queryParams: QueryParams<Props> = {
      listingType: listingType,
      sort: sort,
      cursor,
    };

    this.props.history.push(`/multi_communities${getQueryString(queryParams)}`);
  }

  static fetchInitialData = async ({
    headers,
    query: { listingType, sort, cursor },
  }: InitialFetchRequest<PathProps, Props>): Promise<MultiCommunitiesData> => {
    const client = wrapClient(
      new LemmyHttp(getHttpBaseInternal(), { headers }),
    );
    // TODO add time range picker
    const form: ListMultiCommunities = {
      type_: listingType,
      sort,
      limit: multiCommunityLimit,
      page_cursor: cursor,
    };

    return {
      listMultiCommunitiesRes: await client.listMultiCommunities(form),
    };
  };

  fetchToken?: symbol;
  async refetch({ listingType, sort, cursor }: Props) {
    const token = (this.fetchToken = Symbol());
    this.setState({ listMultiCommunitiesRes: LOADING_REQUEST });
    const listMultiCommunitiesRes =
      await HttpService.client.listMultiCommunities({
        type_: listingType,
        sort: sort,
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

function handleListingTypeChange(
  i: MultiCommunities,
  val: MultiCommunityListingType,
) {
  i.updateUrl({
    listingType: val,
    cursor: undefined,
  });
}

function handleSearchChange(
  i: MultiCommunities,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState({ searchText: event.target.value });
}

function handleSearchSubmit(
  i: MultiCommunities,
  event: FormEvent<HTMLFormElement>,
) {
  event.preventDefault();
  const searchParamEncoded = i.state.searchText;
  const { listingType } = i.props;
  const context = i.context as RouterContext;
  context.router.history.push(
    `/search${getQueryString({ q: searchParamEncoded, type: "multi_communities", listingType })}`,
  );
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
