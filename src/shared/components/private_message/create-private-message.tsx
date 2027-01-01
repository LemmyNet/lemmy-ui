import { getRecipientIdFromProps, setIsoData, WithHead } from "@utils/app";
import { RouteDataResponse } from "@utils/types";
import { Component, InfernoNode } from "inferno";
import {
  CreatePrivateMessage as CreatePrivateMessageI,
  GetPersonDetails,
  GetPersonDetailsResponse,
  LemmyHttp,
  PrivateMessageResponse,
} from "lemmy-js-client";
import { InitialFetchRequest } from "@utils/types";
import { FirstLoadService, I18NextService } from "../../services";
import {
  EMPTY_REQUEST,
  HttpService,
  LOADING_REQUEST,
  RequestState,
  wrapClient,
} from "@services/HttpService";
import { toast } from "@utils/app";
import { htmlTags } from "../common/html-tags";
import { Spinner } from "../common/icon";
import { PrivateMessageForm } from "./private-message-form";
import { getHttpBaseInternal } from "../../utils/env";
import { RouteComponentProps, RouterContext } from "inferno-router";
import { IRoutePropsWithFetch } from "@utils/routes";
import { resourcesSettled } from "@utils/helpers";
import { scrollMixin } from "../mixins/scroll-mixin";
import { isBrowser } from "@utils/browser";
import { NoOptionI18nKeys } from "i18next";
import { match } from "ts-pattern";
import { ErrorComponent } from "@components/common/list-view";

type CreatePrivateMessageData = RouteDataResponse<{
  recipientDetailsResponse: GetPersonDetailsResponse;
}>;

interface CreatePrivateMessageState {
  recipientRes: RequestState<GetPersonDetailsResponse>;
  createMessageRes: RequestState<PrivateMessageResponse>;
  recipientId: number;
  isIsomorphic: boolean;
}

type CreatePrivateMessagePathProps = { recipient_id: string };
type CreatePrivateMessageRouteProps =
  RouteComponentProps<CreatePrivateMessagePathProps> &
    Record<string, never> &
    WithHead;
export type CreatePrivateMessageFetchConfig = IRoutePropsWithFetch<
  CreatePrivateMessageData,
  CreatePrivateMessagePathProps,
  Record<string, never>
>;

@scrollMixin
export class CreatePrivateMessage extends Component<
  CreatePrivateMessageRouteProps,
  CreatePrivateMessageState
> {
  private isoData = setIsoData<CreatePrivateMessageData>(this.context);
  state: CreatePrivateMessageState = {
    recipientRes: EMPTY_REQUEST,
    createMessageRes: EMPTY_REQUEST,
    recipientId: getRecipientIdFromProps(this.props),
    isIsomorphic: false,
  };

  loadingSettled() {
    return resourcesSettled([this.state.recipientRes]);
  }

  constructor(props: CreatePrivateMessageRouteProps, context: object) {
    super(props, context);

    // Only fetch the data if coming from another route
    if (FirstLoadService.isFirstLoad) {
      this.state = {
        ...this.state,
        recipientRes: this.isoData.routeData.recipientDetailsResponse,
        isIsomorphic: true,
      };
    }
  }

  async componentWillMount() {
    if (!this.state.isIsomorphic && isBrowser()) {
      await this.fetchPersonDetails();
    }
  }

  static fetchInitialData = async ({
    headers,
    match,
  }: InitialFetchRequest<CreatePrivateMessagePathProps>): Promise<CreatePrivateMessageData> => {
    const client = wrapClient(
      new LemmyHttp(getHttpBaseInternal(), { headers }),
    );
    const person_id = getRecipientIdFromProps({ match });

    const form: GetPersonDetails = {
      person_id,
    };

    return {
      recipientDetailsResponse: await client.getPersonDetails(form),
    };
  };

  async fetchPersonDetails() {
    this.setState({
      recipientRes: LOADING_REQUEST,
    });

    this.setState({
      recipientRes: await HttpService.client.getPersonDetails({
        person_id: this.state.recipientId,
      }),
    });
  }

  get documentTitle(): string {
    if (this.state.recipientRes.state === "success") {
      const name_ = this.state.recipientRes.data.person_view.person.name;
      return `${I18NextService.i18n.t("create_private_message")} - ${name_}`;
    } else {
      return "";
    }
  }

  renderRecipientRes(): InfernoNode {
    const imageUploadDisabled =
      this.isoData.siteRes.site_view.local_site.image_upload_disabled;

    return match(this.state.recipientRes)
      .with({ state: "loading" }, () => <Spinner large />)
      .with({ state: "empty" }, () => {})
      .with({ state: "failed" }, req => <ErrorComponent error={req.err} />)
      .with({ state: "success" }, res => (
        <div className="row">
          <div className="col-12 col-lg-6 offset-lg-3 mb-4">
            <h1 className="h4 mb-4">
              {I18NextService.i18n.t("create_private_message")}
            </h1>
            <PrivateMessageForm
              myUserInfo={this.isoData.myUserInfo}
              onCreate={(form, bypass) =>
                handlePrivateMessageCreate(this, form, bypass)
              }
              recipient={res.data.person_view.person}
              createOrEditLoading={
                this.state.createMessageRes.state === "loading"
              }
              imageUploadDisabled={imageUploadDisabled}
            />
          </div>
        </div>
      ))
      .exhaustive();
  }

  render() {
    htmlTags({
      head: this.props.head,
      title: this.documentTitle,
      context: this.context as RouterContext,
    });

    return (
      <div className="create-private-message container-lg">
        {this.renderRecipientRes()}
      </div>
    );
  }
}

async function handlePrivateMessageCreate(
  i: CreatePrivateMessage,
  form: CreatePrivateMessageI,
  bypassNavWarning: () => void,
) {
  i.setState({ createMessageRes: LOADING_REQUEST });
  const res = await HttpService.client.createPrivateMessage(form);
  i.setState({ createMessageRes: res });

  if (res.state === "success") {
    toast(I18NextService.i18n.t("message_sent"));

    bypassNavWarning();
    // Navigate to the front
    const context = i.context as RouterContext;
    context.router.history.push("/");
  } else if (res.state === "failed") {
    toast(I18NextService.i18n.t(res.err.name as NoOptionI18nKeys), "danger");
  }

  return res.state !== "failed";
}
