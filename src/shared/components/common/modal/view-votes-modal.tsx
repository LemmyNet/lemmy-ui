import { Component, InfernoNode, RefObject, createRef } from "inferno";
import { I18NextService } from "../../../services";
import type { Modal } from "bootstrap";
import { Icon, Spinner } from "../icon";
import {
  PagedResponse,
  MyUserInfo,
  VoteView,
  PaginationCursor,
} from "lemmy-js-client";
import {
  EMPTY_REQUEST,
  HttpService,
  LOADING_REQUEST,
  RequestState,
} from "../../../services/HttpService";
import { fetchLimit } from "@utils/config";
import { PersonListing } from "../../person/person-listing";
import { modalMixin } from "../../mixins/modal-mixin";
import { UserBadges } from "../user-badges";
import { isBrowser } from "@utils/browser";
import { PaginatorCursor } from "../paginator-cursor";
import { Separator } from "../separators";
import classNames from "classnames";
import { match } from "ts-pattern";
import { ListView } from "../list-view";
import { PostOrCommentType } from "@utils/types";

type ViewVotesModalProps = {
  children?: InfernoNode;
  type: PostOrCommentType;
  id: number;
  show: boolean;
  myUserInfo: MyUserInfo | undefined;
  onCancel: () => void;
};

interface ViewVotesModalState {
  postLikesRes: RequestState<PagedResponse<VoteView>>;
  commentLikesRes: RequestState<PagedResponse<VoteView>>;
  cursor?: PaginationCursor;
}

type VoteViewTableProps = {
  votes: VoteView[];
  myUserInfo: MyUserInfo | undefined;
};
function VoteViewTable({ votes, myUserInfo }: VoteViewTableProps) {
  return (
    <div id="votes-table">
      {votes.map(v => (
        <>
          <div className="row" key={v.creator.id}>
            <div className="col-10">
              <PersonListing
                person={v.creator}
                banned={v.creator_banned || v.creator_banned_from_community}
                useApubName
                myUserInfo={myUserInfo}
                muted={false}
              />
              <UserBadges
                classNames="ms-1"
                creator={v.creator}
                isBanned={v.creator_banned}
                isBannedFromCommunity={v.creator_banned_from_community}
                myUserInfo={myUserInfo}
                showCounts
              />
            </div>
            <div className="col-2">{scoreToIcon(v.is_upvote)}</div>
          </div>
          <Separator />
        </>
      ))}
    </div>
  );
}

function scoreToIcon(isUpvote: boolean) {
  return (
    <Icon
      icon={isUpvote ? "arrow-up1" : "arrow-down1"}
      classes={classNames(
        "icon-inline small",
        isUpvote ? "text-info" : "text-danger",
      )}
    />
  );
}

@modalMixin
export default class ViewVotesModal extends Component<
  ViewVotesModalProps,
  ViewVotesModalState
> {
  readonly modalDivRef: RefObject<HTMLDivElement>;
  readonly yesButtonRef: RefObject<HTMLButtonElement>;
  modal?: Modal;
  state: ViewVotesModalState = {
    postLikesRes: EMPTY_REQUEST,
    commentLikesRes: EMPTY_REQUEST,
  };

  constructor(props: ViewVotesModalProps, context: object) {
    super(props, context);

    this.modalDivRef = createRef();
    this.yesButtonRef = createRef();
  }

  async componentWillMount() {
    if (this.props.show && isBrowser()) {
      await this.refetch();
    }
  }

  async componentWillReceiveProps({ show: nextShow }: ViewVotesModalProps) {
    if (nextShow !== this.props.show) {
      if (nextShow) {
        await this.refetch();
      }
    }
  }

  render() {
    return (
      <div
        className="modal fade"
        id="viewVotesModal"
        tabIndex={-1}
        aria-hidden
        aria-labelledby="#viewVotesModalTitle"
        data-bs-backdrop="static"
        ref={this.modalDivRef}
      >
        <div className="modal-dialog modal-fullscreen-sm-down">
          <div className="modal-content">
            <header className="modal-header">
              <h3 className="modal-title" id="viewVotesModalTitle">
                {I18NextService.i18n.t("votes")}
              </h3>
              <button
                type="button"
                className="btn-close"
                onClick={() => this.handleDismiss()}
                aria-label={I18NextService.i18n.t("cancel")}
              ></button>
            </header>
            <div className="modal-body text-center align-middle text-body">
              {this.likeList(
                match(this.props.type)
                  .with("post", () => this.state.postLikesRes)
                  .with("comment", () => this.state.commentLikesRes)
                  .exhaustive(),
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  likeList(res: RequestState<PagedResponse<VoteView>>): InfernoNode {
    return (
      <>
        <ListView
          state={res}
          loadingNode={<Spinner large />}
          renderItems={items => (
            <VoteViewTable votes={items} myUserInfo={this.props.myUserInfo} />
          )}
        />
        <PaginatorCursor
          resource={res}
          current={this.state.cursor}
          onPageChange={cursor => handlePageChange(this, cursor)}
        />
      </>
    );
  }

  handleDismiss() {
    this.props.onCancel();
    this.modal?.hide();
  }

  async refetch() {
    const cursor = this.state.cursor;
    const limit = fetchLimit;

    await match(this.props.type)
      .with("post", async () => {
        this.setState({ postLikesRes: LOADING_REQUEST });
        this.setState({
          postLikesRes: await HttpService.client.listPostLikes({
            post_id: this.props.id,
            page_cursor: cursor,
            limit,
          }),
        });
      })
      .with("comment", async () => {
        this.setState({ commentLikesRes: LOADING_REQUEST });
        this.setState({
          commentLikesRes: await HttpService.client.listCommentLikes({
            comment_id: this.props.id,
            page_cursor: cursor,
            limit,
          }),
        });
      })
      .exhaustive();
  }
}

async function handlePageChange(i: ViewVotesModal, cursor?: PaginationCursor) {
  i.setState({ cursor });
  await i.refetch();
}
