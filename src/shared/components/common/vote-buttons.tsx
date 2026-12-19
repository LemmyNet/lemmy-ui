import { calculateUpvotePct, newVoteIsUpvote } from "@utils/app";
import { numToSI } from "@utils/helpers";
import { InfernoNode } from "inferno";
import {
  Comment,
  Community,
  CreateCommentLike,
  CreatePostLike,
  LocalUser,
  MyUserInfo,
  PersonId,
  Post,
  VoteSettings,
} from "lemmy-js-client";
import { PostOrCommentType } from "@utils/types";
import { I18NextService } from "../../services";
import { Icon, IconType, Spinner } from "../common/icon";
import classNames from "classnames";
import { match } from "ts-pattern";

const UPVOTE_PCT_THRESHOLD = 90;

function showUpvotes(
  localUser: LocalUser | undefined,
  community: Community,
  myUserInfo: MyUserInfo | undefined,
  type: PostOrCommentType,
): boolean {
  return (
    enableUpvotes(community, myUserInfo, type) &&
    (localUser?.show_upvotes ?? true)
  );
}

function showDownvotes(
  localUser: LocalUser | undefined,
  community: Community,
  myUserInfo: MyUserInfo | undefined,
  type: PostOrCommentType,
  creatorId: PersonId,
): boolean {
  const show =
    localUser?.show_downvotes === "show" ||
    (localUser?.show_downvotes === "show_for_others" &&
      localUser?.person_id !== creatorId);
  return enableDownvotes(community, myUserInfo, type) && show;
}

function showScore(localUser: LocalUser | undefined): boolean {
  return !localUser || localUser?.show_score;
}

function showPercentage(
  localUser: LocalUser | undefined,
  community: Community,
  myUserInfo: MyUserInfo | undefined,
  type: PostOrCommentType,
): boolean {
  return (
    (localUser?.show_upvote_percentage ?? true) &&
    enableUpvotes(community, myUserInfo, type) &&
    enableDownvotes(community, myUserInfo, type)
  );
}

function votesEnabled(
  setting: VoteSettings,
  community: Community,
  myUserInfo: MyUserInfo | undefined,
): boolean {
  return match(setting)
    .with("disable", () => false)
    .with("all", "local", () => true)
    .with(
      "subscribed",
      () =>
        !!myUserInfo?.follows.some(cfv => cfv.community.id === community.id),
    )
    .exhaustive();
}

function enableDownvotes(
  community: Community,
  myUserInfo: MyUserInfo | undefined,
  type: PostOrCommentType,
): boolean {
  return match(type)
    .with("post", () =>
      votesEnabled(community.post_downvotes, community, myUserInfo),
    )
    .with("comment", () =>
      votesEnabled(community.comment_downvotes, community, myUserInfo),
    )
    .exhaustive();
}

function enableUpvotes(
  community: Community,
  myUserInfo: MyUserInfo | undefined,
  type: PostOrCommentType,
): boolean {
  return match(type)
    .with("post", () =>
      votesEnabled(community.post_upvotes, community, myUserInfo),
    )
    .with("comment", () =>
      votesEnabled(community.comment_upvotes, community, myUserInfo),
    )
    .exhaustive();
}

function tooltipText(
  localUser: LocalUser | undefined,
  community: Community,
  myUserInfo: MyUserInfo | undefined,
  counts: Comment | Post,
  type: PostOrCommentType,
  creatorId: PersonId,
): string {
  const scoreStr =
    localUser?.show_score &&
    I18NextService.i18n.t("number_of_points", {
      count: Number(counts.score),
      formattedCount: Number(counts.score),
    });

  const pct = calculateUpvotePct(counts.upvotes, counts.downvotes);
  const pctStr = `${pct.toFixed(0)}`;

  const upvotePctStr =
    showPercentage(localUser, community, myUserInfo, type) &&
    I18NextService.i18n.t("upvote_percentage", {
      count: Number(pct),
      formattedCount: pctStr,
    });

  const upvoteStr =
    showUpvotes(localUser, community, myUserInfo, type) &&
    I18NextService.i18n.t("number_of_upvotes", {
      count: Number(counts.upvotes),
      formattedCount: Number(counts.upvotes),
    });

  const downvoteStr =
    showDownvotes(localUser, community, myUserInfo, type, creatorId) &&
    I18NextService.i18n.t("number_of_downvotes", {
      count: Number(counts.downvotes),
      formattedCount: Number(counts.downvotes),
    });

  return [scoreStr, upvotePctStr, upvoteStr, downvoteStr]
    .filter(Boolean)
    .join(" · ");
}

function handleUpvote(props: VoteButtonsProps) {
  match(props)
    .with({ voteContentType: "comment" }, p =>
      p.onVote({
        comment_id: p.id,
        is_upvote: newVoteIsUpvote("upvote", p.myVoteIsUpvote),
      }),
    )
    .with({ voteContentType: "post" }, p =>
      p.onVote({
        post_id: p.id,
        is_upvote: newVoteIsUpvote("upvote", p.myVoteIsUpvote),
      }),
    )
    .exhaustive();
}

function handleDownvote(props: VoteButtonsProps) {
  match(props)
    .with({ voteContentType: "comment" }, p =>
      p.onVote({
        comment_id: p.id,
        is_upvote: newVoteIsUpvote("downvote", p.myVoteIsUpvote),
      }),
    )
    .with({ voteContentType: "post" }, p =>
      p.onVote({
        post_id: p.id,
        is_upvote: newVoteIsUpvote("downvote", p.myVoteIsUpvote),
      }),
    )
    .exhaustive();
}

type VoteButtonsProps = {
  voteContentType: PostOrCommentType;
  id: number;
  subject: Post | Comment;
  myUserInfo: MyUserInfo | undefined;
  community: Community;
  myVoteIsUpvote?: boolean;
  disabled: boolean;
  loading: boolean;
  onVote: (i: CreateCommentLike | CreatePostLike) => void;
};

export function VoteButtonsCompact(props: VoteButtonsProps) {
  const {
    voteContentType,
    subject,
    myUserInfo,
    community,
    myVoteIsUpvote,
    disabled,
    loading,
  } = props;

  const localUser = myUserInfo?.local_user_view.local_user;
  const noDownvotes = subject.downvotes === 0;
  const { upvotes, score, creator_id } = subject;
  const showScore_ = showScore(localUser);
  const showUpvotes_ = showUpvotes(
    localUser,
    community,
    myUserInfo,
    voteContentType,
  );
  const showPct = showPercentage(
    localUser,
    community,
    myUserInfo,
    voteContentType,
  );

  // If the score is the same as the upvotes,
  // and both score and upvotes are enabled,
  // only show the upvotes.
  const hideScore = !showScore_ || (showUpvotes_ && score === upvotes);

  return (
    <div className="btn-group" role="group">
      {loading ? (
        <button
          className="btn btn-sm border-light-subtle"
          type="button"
          disabled
        >
          <Spinner />
        </button>
      ) : (
        <>
          {showScore_ && !hideScore && (
            <Score myVoteIsUpvote={myVoteIsUpvote} score={score} />
          )}
          {showPct && <UpvotePct subject={subject} />}
          {enableUpvotes(community, myUserInfo, voteContentType) && (
            <button
              type="button"
              className={`btn btn-sm btn-animate border-light-subtle ${
                myVoteIsUpvote === true ? "text-primary" : "text-muted"
              }`}
              disabled={disabled || loading}
              onClick={() => handleUpvote(props)}
              aria-label={I18NextService.i18n.t("upvote")}
              aria-pressed={myVoteIsUpvote === true}
            >
              <Icon icon="arrow-up1" classes="icon-inline small" />
              {showUpvotes(
                localUser,
                community,
                myUserInfo,
                voteContentType,
              ) && <span className="ms-2">{numToSI(subject.upvotes)}</span>}
            </button>
          )}
          {enableDownvotes(community, myUserInfo, voteContentType) && (
            <button
              type="button"
              className={`btn btn-sm border-light-subtle btn-animate ${
                myVoteIsUpvote === false ? "text-danger" : "text-muted"
              }`}
              disabled={disabled || loading}
              onClick={() => handleDownvote(props)}
              aria-label={I18NextService.i18n.t("downvote")}
              aria-pressed={myVoteIsUpvote === false}
            >
              <Icon icon="arrow-down1" classes="icon-inline small" />
              {showDownvotes(
                localUser,
                community,
                myUserInfo,
                voteContentType,
                creator_id,
              ) &&
                !noDownvotes && (
                  <span className="ms-2">{numToSI(subject.downvotes)}</span>
                )}
            </button>
          )}
        </>
      )}
    </div>
  );
}

export function VoteButtons(props: VoteButtonsProps) {
  const {
    voteContentType,
    subject,
    myUserInfo,
    community,
    myVoteIsUpvote,
    disabled,
    loading,
  } = props;
  const localUser = myUserInfo?.local_user_view.local_user;
  const { creator_id } = subject;

  // For the post-listing view type, show the score either if showScore is true, or showUpvotes is true
  const showScore_ = showScore(localUser);
  const showUpvotes_ = showUpvotes(
    localUser,
    community,
    myUserInfo,
    voteContentType,
  );

  const showScores = showScore_ || showUpvotes_;

  return (
    <div className="vote-bar small text-center">
      {enableUpvotes(community, myUserInfo, voteContentType) && (
        <button
          type="button"
          className={`btn-animate btn btn-link p-0 ${
            myVoteIsUpvote === true ? "text-primary" : "text-muted"
          }`}
          disabled={disabled || loading}
          onClick={() => handleUpvote(props)}
          data-hint={tooltipText(
            localUser,
            community,
            myUserInfo,
            subject,
            voteContentType,
            creator_id,
          )}
          aria-label={I18NextService.i18n.t("upvote")}
          aria-pressed={myVoteIsUpvote === true}
        >
          <Icon icon="arrow-up1" classes="upvote" />
        </button>
      )}
      {showScores ? (
        <div className="text-muted post-score">
          {loading ? (
            <Spinner />
          ) : (
            <span
              className="hint--right"

              data-hint={tooltipText(
                localUser,
                community,
                myUserInfo,
                subject,
                voteContentType,
                creator_id,
              )}
            >
              {numToSI(subject.score)}
            </span>
          )}
        </div>
      ) : (
        <div className="p-1"></div>
      )}
      {enableDownvotes(community, myUserInfo, voteContentType) && (
        <button
          type="button"
          className={`btn-animate btn btn-link p-0 ${
            myVoteIsUpvote === false ? "text-danger" : "text-muted"
          }`}
          disabled={disabled || loading}
          onClick={() => handleDownvote(props)}
          aria-label={I18NextService.i18n.t("downvote")}
          aria-pressed={myVoteIsUpvote === false}
        >
          <Icon icon="arrow-down1" classes="downvote" />
        </button>
      )}
    </div>
  );
}

type ScoreProps = {
  myVoteIsUpvote?: boolean;
  score: number;
};
function Score({ myVoteIsUpvote, score }: ScoreProps) {
  const scoreStr = numToSI(score);

  const scoreTooltip = I18NextService.i18n.t("number_of_points", {
    count: Number(score),
    formattedCount: scoreStr,
  });

  return (
    <button
      className={classNames(
        "btn btn-sm border-light-subtle py-0 hint--right",
        scoreColor(myVoteIsUpvote),
      )}
      aria-label={scoreTooltip}
      disabled
    >
      <ScoreIcon score={score} />
      {scoreStr}
    </button>
  );
}

type UpvotePctProps = {
  subject: Post | Comment;
};
function UpvotePct(props: UpvotePctProps) {
  const { upvotes, downvotes } = props.subject;
  const pct = calculateUpvotePct(upvotes, downvotes);
  const pctStr = `${pct.toFixed(0)}%`;

  const thresholdCheck = pct < UPVOTE_PCT_THRESHOLD;

  const upvotesPctTooltip = I18NextService.i18n.t("upvote_percentage", {
    count: pct,
    formattedCount: pctStr,
  });

  return (
    thresholdCheck && (
      <button
        className={"btn btn-sm border-light-subtle py-0 hint--right"}
        aria-label={upvotesPctTooltip}
        disabled
      >
        {pctStr}
      </button>
    )
  );
}

function scoreColor(myVoteIsUpvote: boolean | undefined): string {
  if (myVoteIsUpvote === true) {
    return "text-info";
  } else if (myVoteIsUpvote === false) {
    return "text-danger";
  } else {
    return "text-muted";
  }
}

type ScoreIconProps = {
  score: number;
};
/**
 * Show a heart or a frowning face depending on the vote score.
 **/
function ScoreIcon({ score }: ScoreIconProps): InfernoNode {
  let icon: IconType;

  if (score >= 0) {
    icon = "heart";
  } else {
    icon = "frown";
  }
  return <Icon icon={icon} classes="me-1 icon-inline small" />;
}
