import { Icon } from "@components/common/icon";
import { MomentTime } from "@components/common/moment-time";
import { UserBadges } from "@components/common/user-badges";
import { VoteButtons } from "@components/common/vote-buttons";
import {
  CommunityLink,
  communityName,
} from "@components/community/community-link";
import { PersonListing } from "@components/person/person-listing";
import { I18NextService } from "@services/index";
import { unreadCommentsCount } from "@utils/helpers";
import { mdToHtmlInline } from "@utils/markdown";
import { ShowCrossPostsType } from "@utils/types";
import { Component } from "inferno";
import { Link } from "inferno-router";
import { PostView, MyUserInfo } from "lemmy-js-client";

type CrossPostsProps = {
  crossPosts?: PostView[];
  type_: ShowCrossPostsType;
  myUserInfo: MyUserInfo | undefined;
};
export function CrossPosts({ crossPosts, type_, myUserInfo }: CrossPostsProps) {
  switch (type_) {
    case "small":
      return <SmallCrossPosts crossPosts={crossPosts} />;
    case "expanded":
      return (
        <ExpandedCrossPosts crossPosts={crossPosts} myUserInfo={myUserInfo} />
      );
    case "show_separately":
      return <></>;
  }
}

type SmallCrossPostsProps = {
  crossPosts?: PostView[];
};
function SmallCrossPosts({ crossPosts }: SmallCrossPostsProps) {
  return crossPosts && crossPosts.length > 0 ? (
    <ul className="list-inline mb-1 small text-muted">
      <>
        <li className="list-inline-item me-2">
          {I18NextService.i18n.t("cross_posted_to")}
        </li>
        {crossPosts.map(pv => (
          <li key={pv.post.id} className="list-inline-item me-2">
            <Link to={`/post/${pv.post.id}`}>
              {communityName(pv.community)}
            </Link>
          </li>
        ))}
      </>
    </ul>
  ) : (
    <></>
  );
}

type ExpandedCrossPostsProps = {
  crossPosts?: PostView[];
  myUserInfo: MyUserInfo | undefined;
};

type ExpandedCrossPostsState = {
  showAll: boolean;
};

class ExpandedCrossPosts extends Component<
  ExpandedCrossPostsProps,
  ExpandedCrossPostsState
> {
  state: ExpandedCrossPostsState = { showAll: false };

  render() {
    const { crossPosts, myUserInfo } = this.props;

    // Top cross-posts first (most comments), show only the top 3 until
    // the user asks for the rest.
    const sorted = [...(crossPosts ?? [])].sort(
      (a, b) => Number(b.post.comments) - Number(a.post.comments),
    );
    const visible = this.state.showAll ? sorted : sorted.slice(0, 3);

    return crossPosts && crossPosts.length > 0 ? (
      <div>
        <div className="row mb-3">
          <div className="col">{I18NextService.i18n.t("cross_posts")}</div>
        </div>
        <div className="row">
          {visible.map(pv => {
            const title = I18NextService.i18n.t("number_of_comments", {
              count: Number(pv.post.comments),
              formattedCount: Number(pv.post.comments),
            });
            const unreadCount = unreadCommentsCount(pv);

            return (
              <div className="d-flex col-sm-12 col-md-6 col-lg-4 mb-3">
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
                    <h1 className="h5 d-inline text-break">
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
                      className="btn btn-sm btn-link text-muted ps-0"
                      title={title}
                      to={`/post/${pv.post.id}?scrollToComments=true`}
                      data-tippy-content={title}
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
                    <PersonListing
                      person={pv.creator}
                      myUserInfo={myUserInfo}
                      banned={
                        pv.creator_banned || pv.creator_banned_from_community
                      }
                      muted
                    />
                    <UserBadges
                      classNames="ms-1"
                      creator={pv.creator}
                      isBanned={pv.creator_banned}
                      isBannedFromCommunity={pv.creator_banned_from_community}
                      myUserInfo={myUserInfo}
                      personActions={pv.person_actions}
                    />
                    <>
                      {" "}
                      {I18NextService.i18n.t("to")}{" "}
                      <CommunityLink
                        community={pv.community}
                        myUserInfo={myUserInfo}
                        muted={false}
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
          })}
        </div>
        {crossPosts.length > 3 && !this.state.showAll && (
          <div className="row">
            <div className="col">
              <button
                className="btn btn-sm border-light-subtle text-muted"
                onClick={() => this.setState({ showAll: true })}
              >
                {I18NextService.i18n.t("more")}
              </button>
            </div>
          </div>
        )}
      </div>
    ) : (
      <></>
    );
  }
}
