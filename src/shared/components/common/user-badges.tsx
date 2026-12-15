import classNames from "classnames";
import { Component } from "inferno";
import { I18NextService } from "../../services";
import { MyUserInfo, Person, PersonActions } from "lemmy-js-client";
import { isWeekOld } from "@utils/date";
import { numToSI } from "@utils/helpers";
import { Icon } from "./icon";
import { Badge } from "@components/ui/badge";

interface UserBadgesProps {
  isBanned?: boolean;
  isBannedFromCommunity?: boolean;
  isModerator?: boolean;
  isAdmin?: boolean;
  creator: Person;
  myUserInfo?: MyUserInfo;
  personActions?: PersonActions;
  classNames?: string;
  showCounts?: boolean;
}

function RoleLabelIcon({
  icon,
  tooltip,
  classes,
}: {
  icon: string;
  tooltip?: string;
  classes?: string;
}) {
  return (
    <span className="hint--bottom" aria-label={tooltip}>
      <Icon icon={icon} classes={classes} />
    </span>
  );
}

export class UserBadges extends Component<UserBadgesProps> {
  render() {
    const isBot = this.props.creator?.bot_account;
    const isDeleted = this.props.creator?.deleted;
    const isNewAccount = !isWeekOld(new Date(this.props.creator.published_at));
    const showCounts = this.props.showCounts ?? false;

    const localUserView = this.props.myUserInfo?.local_user_view;
    // Only show the person votes if:
    const showPersonVotes =
      // the setting is turned on,
      localUserView?.local_user.show_person_votes &&
      // for other users,
      localUserView.person?.id !== this.props.creator?.id &&
      // and theres at least one up or downvote
      (this.props.personActions?.upvotes !== 0 ||
        this.props.personActions?.downvotes !== 0);

    const personNote = this.props.personActions?.note;

    return (
      (this.props.isBanned ||
        this.props.isBannedFromCommunity ||
        isDeleted ||
        this.props.isModerator ||
        this.props.isAdmin ||
        isBot ||
        isNewAccount ||
        showCounts ||
        showPersonVotes ||
        personNote) && (
        <span
          className={classNames(
            "row d-inline-flex gx-1",
            this.props.classNames,
          )}
        >
          {this.props.isBanned && (
            <span className="col-auto">
              <Badge
                variant="danger"
                tooltip={I18NextService.i18n.t("banned")}
                text={I18NextService.i18n.t("banned")}
              />
            </span>
          )}
          {this.props.isBannedFromCommunity && (
            <span className="col-auto">
              <Badge
                variant="danger"
                tooltip={I18NextService.i18n.t("banned_from_community_badge")}
                text={I18NextService.i18n.t("banned_from_community_badge")}
              />
            </span>
          )}
          {isDeleted && (
            <span className="col-auto">
              <Badge
                tooltip={I18NextService.i18n.t("user_deleted")}
                text={I18NextService.i18n.t("user_deleted")}
              />
            </span>
          )}

          {this.props.isModerator && (
            <span className="col-auto">
              <RoleLabelIcon
                icon="shield"
                tooltip={I18NextService.i18n.t("mod")}
                classes="text-primary"
              />
            </span>
          )}
          {this.props.isAdmin && (
            <span className="col-auto">
              <RoleLabelIcon
                icon="shield"
                tooltip={I18NextService.i18n.t("admin")}
                classes="text-danger"
              />
            </span>
          )}
          {isBot && (
            <span className="col-auto">
              <Badge
                tooltip={I18NextService.i18n.t("bot_account")}
                text={I18NextService.i18n.t("bot_account").toLowerCase()}
              />
            </span>
          )}
          {showPersonVotes && (
            <span className="col-auto">
              <Badge
                tooltip={I18NextService.i18n.t("vote_totals_for_user")}
                aria-label={I18NextService.i18n.t("vote_totals_for_user")}
                text={personVotesLabel(this.props.personActions)}
              />
            </span>
          )}
          {personNote && (
            <span className="col">
              <Badge
                className="text-wrap"
                tooltip={I18NextService.i18n.t("note_for_user")}
                text={personNote}
              />
            </span>
          )}
          {isNewAccount && (
            <span className="col-auto">
              <Badge
                tooltip={I18NextService.i18n.t("new_account_label")}
                aria-label={I18NextService.i18n.t("new_account_label")}
              >
                🌱
              </Badge>
            </span>
          )}
          {showCounts && (
            <>
              <span className="col-auto">
                <Badge>
                  {I18NextService.i18n.t("number_of_posts", {
                    count: Number(this.props.creator.post_count),
                    formattedCount: numToSI(this.props.creator.post_count),
                  })}
                </Badge>
              </span>
              <span className="col-auto">
                <Badge>
                  {I18NextService.i18n.t("number_of_comments", {
                    count: Number(this.props.creator.comment_count),
                    formattedCount: numToSI(this.props.creator.comment_count),
                  })}
                </Badge>
              </span>
            </>
          )}
        </span>
      )
    );
  }
}

function personVotesLabel(personActions?: PersonActions): string {
  const upvotes = personActions?.upvotes ?? 0;
  const downvotes = personActions?.downvotes ?? 0;
  return `+${upvotes} -${downvotes}`;
}
