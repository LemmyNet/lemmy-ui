import { setIsoData, WithHead } from "@utils/app";
import { getQueryParams, resourcesSettled } from "@utils/helpers";
import { scrollMixin } from "./mixins/scroll-mixin";
import { RouteDataResponse } from "@utils/types";
import { Component } from "inferno";
import {
  CommunityId,
  CommunityResponse,
  LemmyHttp,
  ResolveObjectView,
} from "lemmy-js-client";
import { InitialFetchRequest } from "@utils/types";
import { FirstLoadService, HttpService, I18NextService } from "../services";
import {
  EMPTY_REQUEST,
  LOADING_REQUEST,
  RequestState,
  wrapClient,
} from "../services/HttpService";
import { htmlTags } from "./common/html-tags";
import { Spinner } from "./common/icon";
import { LoadingEllipses } from "./common/loading-ellipses";
import { PictrsImage } from "./common/pictrs-image";
import { SubscribeButton } from "./common/subscribe-button";
import { CommunityLink } from "./community/community-link";
import { getHttpBaseInternal } from "../utils/env";
import { RouteComponentProps, RouterContext } from "inferno-router";
import { IRoutePropsWithFetch } from "@utils/routes";
import { isBrowser } from "@utils/browser";
import { match } from "ts-pattern";

interface RemoteFetchProps {
  uri?: string;
}

type RemoteFetchData = RouteDataResponse<{
  resolveObjectRes: ResolveObjectView;
}>;

interface RemoteFetchState {
  resolveObjectRes: RequestState<ResolveObjectView>;
  followRes: RequestState<CommunityResponse>;
  isIsomorphic: boolean;
}

const getUriFromQuery = (uri?: string): string | undefined => uri;

export function getRemoteFetchQueryParams(source?: string): RemoteFetchProps {
  return getQueryParams<RemoteFetchProps>(
    {
      uri: getUriFromQuery,
    },
    source,
  );
}

function uriToQuery(uri: string) {
  const match = uri.match(/https?:\/\/(.+)\/c\/(.+)/);

  return match ? `!${match[2]}@${match[1]}` : "";
}

async function handleToggleFollow(
  i: RemoteFetch,
  community_id: CommunityId,
  follow: boolean,
) {
  i.setState({ followRes: LOADING_REQUEST });

  const followRes = await HttpService.client.followCommunity({
    community_id,
    follow,
  });
  i.setState({ followRes });
}

type RemoteFetchPathProps = Record<string, never>;
type RemoteFetchRouteProps = RouteComponentProps<RemoteFetchPathProps> &
  RemoteFetchProps &
  WithHead;
export type RemoteFetchFetchConfig = IRoutePropsWithFetch<
  RemoteFetchData,
  RemoteFetchPathProps,
  RemoteFetchProps
>;

@scrollMixin
export class RemoteFetch extends Component<
  RemoteFetchRouteProps,
  RemoteFetchState
> {
  private isoData = setIsoData<RemoteFetchData>(this.context);
  state: RemoteFetchState = {
    resolveObjectRes: EMPTY_REQUEST,
    followRes: EMPTY_REQUEST,
    isIsomorphic: false,
  };

  loadingSettled() {
    return resourcesSettled([this.state.resolveObjectRes]);
  }

  constructor(props: RemoteFetchRouteProps, context: object) {
    super(props, context);

    if (FirstLoadService.isFirstLoad) {
      const { resolveObjectRes } = this.isoData.routeData;

      this.state = {
        ...this.state,
        isIsomorphic: true,
        resolveObjectRes,
      };
    }
  }

  async componentWillMount() {
    if (!this.state.isIsomorphic && isBrowser()) {
      const { uri } = this.props;

      if (uri) {
        this.setState({ resolveObjectRes: LOADING_REQUEST });
        this.setState({
          resolveObjectRes: await HttpService.client.resolveObject({
            q: uriToQuery(uri),
          }),
        });
      }
    }
  }

  render() {
    htmlTags({
      head: this.props.head,
      title: this.documentTitle,
      context: this.context as RouterContext,
    });

    return (
      <div className="remote-fetch container-lg">
        <div className="row">
          <div className="col-12 col-lg-6 offset-lg-3 text-center">
            {this.content}
          </div>
        </div>
      </div>
    );
  }

  get content() {
    const { resolveObjectRes, followRes } = this.state;
    const { myUserInfo } = this.isoData;

    const { uri } = this.props;
    const remoteCommunityName = uri ? uriToQuery(uri) : "remote community";

    return match(resolveObjectRes)
      .with({ state: "loading" }, () => (
        <>
          <h1>
            {I18NextService.i18n.t("fetching_community", {
              community: remoteCommunityName,
            })}
            <LoadingEllipses />
          </h1>
          <h5>
            <Spinner large />
          </h5>
        </>
      ))
      .with({ state: "success" }, res =>
        match(res.data)
          .with({ type_: "community" }, communityView => (
            <>
              <h1>{I18NextService.i18n.t("community_federated")}</h1>
              <div className="card mt-5">
                {communityView.community.banner && (
                  <PictrsImage
                    src={communityView.community.banner}
                    type="card_top"
                  />
                )}
                <div className="card-body">
                  <h2 className="card-title">
                    <CommunityLink
                      community={communityView.community}
                      myUserInfo={myUserInfo}
                      muted={false}
                    />
                  </h2>
                  {communityView.community.sidebar && (
                    <div className="card-text mb-3 preview-lines">
                      {communityView.community.sidebar}
                    </div>
                  )}
                  <SubscribeButton
                    followState={communityView.community_actions?.follow_state}
                    visibility={communityView.community.visibility}
                    apId={communityView.community.ap_id}
                    onFollow={() =>
                      handleToggleFollow(this, communityView.community.id, true)
                    }
                    onUnFollow={() =>
                      handleToggleFollow(
                        this,
                        communityView.community.id,
                        false,
                      )
                    }
                    loading={followRes.state === "loading"}
                    showRemoteFetch={!myUserInfo}
                  />
                </div>
              </div>
            </>
          ))
          .otherwise(() => (
            <div className="card mt-5">
              <div className="card-body">
                <h2 className="card-title">
                  {I18NextService.i18n.t("could_not_fetch_community")}
                </h2>
              </div>
            </div>
          )),
      )
      .with({ state: "failed" }, () => (
        <h1>
          {I18NextService.i18n.t("could_not_fetch_community", {
            community: remoteCommunityName,
          })}
        </h1>
      ))
      .with({ state: "empty" }, () => {})
      .exhaustive();
  }

  get documentTitle(): string {
    const { uri } = this.props;
    const name = this.isoData.siteRes?.site_view.site.name;
    return `${I18NextService.i18n.t("remote_follow")} - ${
      uri ? `${uri} - ` : ""
    }${name}`;
  }

  static fetchInitialData = async ({
    headers,
    query: { uri },
  }: InitialFetchRequest<
    RemoteFetchPathProps,
    RemoteFetchProps
  >): Promise<RemoteFetchData> => {
    const client = wrapClient(
      new LemmyHttp(getHttpBaseInternal(), { headers }),
    );
    const data: RemoteFetchData = { resolveObjectRes: EMPTY_REQUEST };

    if (uri && headers["Authorization"]) {
      data.resolveObjectRes = await client.resolveObject({
        q: uriToQuery(uri),
      });
    }

    return data;
  };
}
