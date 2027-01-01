import { Icon } from "@components/common/icon";
import { MomentTime } from "@components/common/moment-time";
import { Separator } from "@components/common/separators";
import { UserBadges } from "@components/common/user-badges";
import { VoteButtons } from "@components/common/vote-buttons";
import {
  CommunityLink,
  communityName,
} from "@components/community/community-link";
import { PersonListing } from "@components/person/person-listing";
import { I18NextService } from "@services/index";
import { numToSI, unreadCommentsCount } from "@utils/helpers";
import { mdToHtmlInline } from "@utils/markdown";
import { ShowCrossPostsType } from "@utils/types";
import { Component } from "inferno";
import { Link } from "inferno-router";
import { PostView, MyUserInfo } from "lemmy-js-client";
import { Badge } from "@components/ui/badge";
import { masonryUpdatePostListings } from "@utils/browser";
import { match } from "ts-pattern";

const INITIAL_SMALL_CROSS_POSTS = 2;

type CrossPostsProps = {
  crossPosts?: PostView[];
  type_: ShowCrossPostsType;
  myUserInfo: MyUserInfo | undefined;
};
export function CrossPosts({ crossPosts, type_, myUserInfo }: CrossPostsProps) {
  return match(type_)
    .with("small", () => <SmallCrossPosts crossPosts={crossPosts} />)
    .with("expanded", () => (
      <ExpandedCrossPosts crossPosts={crossPosts} myUserInfo={myUserInfo} />
    ))
    .with("show_separately", () => {})
    .exhaustive();
}

type SmallCrossPostsProps = {
  crossPosts?: PostView[];
};
type SmallCrossPostsState = {
  expanded: boolean;
};
class SmallCrossPosts extends Component<
  SmallCrossPostsProps,
  SmallCrossPostsState
> {
  state: SmallCrossPostsState = {
    expanded: false,
  };

  render() {
    const { crossPosts } = this.props;

    if (crossPosts && crossPosts.length > 0) {
      const visibleCrossPosts = this.state.expanded
        ? crossPosts
        : crossPosts.slice(0, INITIAL_SMALL_CROSS_POSTS);
      const remainingCount = crossPosts.length - visibleCrossPosts.length;

      return (
        <ul className="list-inline mb-1 small text-muted">
          <li className="list-inline-item me-2">
            {I18NextService.i18n.t("cross_posted_to")}
          </li>
          {visibleCrossPosts.map(pv => (
            <li key={pv.post.id} className="list-inline-item me-2">
              <Link
                className="overflow-wrap-anywhere"
                to={`/post/${pv.post.id}`}
              >
                {communityName(pv.community)}
              </Link>
            </li>
          ))}
          {remainingCount > 0 && (
            <li className="list-inline-item">
              <button
                type="button"
                className="btn btn-sm btn-link p-0 border-0 align-baseline"
                aria-label={I18NextService.i18n.t("show_x_cross_posts", {
                  count: remainingCount,
                  formattedCount: numToSI(remainingCount),
                })}
                onClick={() => handleExpandSmallCrossPosts(this)}
              >
                <Badge text={`+${numToSI(remainingCount)}`} />
              </button>
            </li>
          )}
        </ul>
      );
    } else {
      return <></>;
    }
  }
}

type ExpandedCrossPostsProps = {
  crossPosts?: PostView[];
  myUserInfo: MyUserInfo | undefined;
};
type ExpandedCrossPostsState = {
  collapsed: boolean;
};
export class ExpandedCrossPosts extends Component<
  ExpandedCrossPostsProps,
  ExpandedCrossPostsState
> {
  state: ExpandedCrossPostsState = {
    collapsed: true,
  };

  render() {
    const { crossPosts, myUserInfo } = this.props;
    const collapsed = this.state.collapsed;
    const count = crossPosts?.length ?? 0;

    return crossPosts && count > 0 ? (
      <>
        <div className="row mb-2">
          <div className="col">
            <button
              className={`btn btn-sm d-flex`}
              onClick={() => handleCollapse(this)}
              aria-expanded={!collapsed}
            >
              <h6 className="mb-0 me-2">
                {I18NextService.i18n.t(
                  collapsed ? "show_x_cross_posts" : "hide_x_cross_posts",
                  {
                    count,
                    formattedCount: numToSI(count),
                  },
                )}
              </h6>
              <Icon
                icon={collapsed ? "chevrons-down" : "chevrons-up"}
                classes="icon-inline text-muted"
              />
            </button>
          </div>
        </div>
        {!collapsed && (
          <>
            {crossPosts.map(postView => (
              <CrossPostItem postView={postView} myUserInfo={myUserInfo} />
            ))}
            <Separator />
          </>
        )}
      </>
    ) : (
      <></>
    );
  }
}

function handleCollapse(i: ExpandedCrossPosts) {
  i.setState({ collapsed: !i.state.collapsed });
}

type CrossPostItemProps = {
  postView: PostView;
  myUserInfo: MyUserInfo | undefined;
};
function CrossPostItem({ postView: pv, myUserInfo }: CrossPostItemProps) {
  const title = I18NextService.i18n.t("number_of_comments", {
    count: Number(pv.post.comments),
    formattedCount: Number(pv.post.comments),
  });
  const unreadCount = unreadCommentsCount(pv);

  return (
    <div className="d-flex mb-2">
      <VoteButtons
        voteContentType={"post"}
        id={pv.post.id}
        subject={pv.post}
        myVoteIsUpvote={pv.post_actions?.vote_is_upvote}
        myUserInfo={myUserInfo}
        community={pv.community}
        disabled
        onVote={() => null}
        loading={false}
      />
      <div className="col">
        <div className="post-title">
          <h1 className="h6 d-inline text-break">
            <Link
              className="d-inline text-body"
              to={`/post/${pv.post.id}`}
              title={I18NextService.i18n.t("comments")}
            >
              <span
                className="d-inline"
                dangerouslySetInnerHTML={mdToHtmlInline(pv.post.name)}
              />
            </Link>
          </h1>
        </div>

        <div className="small mb-1 mb-md-0">
          <Link
            className="btn btn-sm btn-link text-muted ps-0 py-0 hint--bottom"
            title={title}
            to={`/post/${pv.post.id}?scrollToComments=true`}
            aria-label={title}
          >
            <Icon icon="message-square" classes="me-1" inline />
            {pv.post.comments}
            {unreadCount && (
              <>
                {" "}
                <span className="fst-italic">
                  ({unreadCount} {I18NextService.i18n.t("new")})
                </span>
              </>
            )}
          </Link>
          <CommunityLink
            community={pv.community}
            myUserInfo={myUserInfo}
            muted={false}
          />
          <>
            {" "}
            {I18NextService.i18n.t("by")}{" "}
            <PersonListing
              person={pv.creator}
              myUserInfo={myUserInfo}
              banned={pv.creator_banned || pv.creator_banned_from_community}
              muted={false}
            />
            <UserBadges
              classNames="ms-1"
              creator={pv.creator}
              isBanned={pv.creator_banned}
              isBannedFromCommunity={pv.creator_banned_from_community}
              myUserInfo={myUserInfo}
              personActions={pv.person_actions}
            />
          </>
          {" · "}
          <MomentTime
            published={pv.post.published_at}
            updated={pv.post.updated_at}
            showAgo={false}
          />
        </div>
      </div>
    </div>
  );
}

async function handleExpandSmallCrossPosts(i: SmallCrossPosts) {
  i.setState({ expanded: true });
  await masonryUpdatePostListings();
}
