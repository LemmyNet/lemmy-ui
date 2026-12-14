import { numToSI } from "@utils/helpers";
import { Community, LocalSite, MultiCommunity } from "lemmy-js-client";
import { I18NextService } from "../../services";
import classNames from "classnames";
import { Badge } from "@components/ui/badge";

type CommunityBadgesProps = {
  community: Community;
  className?: string;
};

export function CommunityBadges({
  community,
  className,
}: CommunityBadgesProps) {
  return (
    <div className={classNames("badges d-flex flex-wrap gap-1", className)}>
      <LocalSiteCommunityCommonBadges subject={community} />
      <MultiCommunityCommunityCommonBadges subject={community} />
    </div>
  );
}

type MultiCommunityBadgesProps = {
  multiCommunity: MultiCommunity;
  className?: string;
};

export function MultiCommunityBadges({
  multiCommunity,
  className,
}: MultiCommunityBadgesProps) {
  return (
    <div className={classNames("badges d-flex flex-wrap gap-1", className)}>
      <MultiCommunityCommunityCommonBadges subject={multiCommunity} />
      <Badge>
        {I18NextService.i18n.t("number_of_communities", {
          count: Number(multiCommunity.communities),
          formattedCount: numToSI(multiCommunity.communities),
        })}
      </Badge>
    </div>
  );
}

type LocalSiteBadgesProps = {
  localSite: LocalSite;
  className?: string;
};

export function LocalSiteBadges({
  localSite,
  className,
}: LocalSiteBadgesProps) {
  return (
    <div className={classNames("badges d-flex flex-wrap gap-1", className)}>
      <LocalSiteCommunityCommonBadges subject={localSite} />
      <>
        <Badge>
          {I18NextService.i18n.t("number_of_users", {
            count: Number(localSite.local_users),
            formattedCount: numToSI(localSite.local_users),
          })}
        </Badge>
        <Badge>
          {I18NextService.i18n.t("number_of_communities", {
            count: Number(localSite.local_communities),
            formattedCount: numToSI(localSite.local_communities),
          })}
        </Badge>
      </>
    </div>
  );
}

type LocalSiteCommunityCommonBadgesProps = {
  subject: LocalSite | Community;
};

function LocalSiteCommunityCommonBadges({
  subject,
}: LocalSiteCommunityCommonBadgesProps) {
  const posts = "posts" in subject ? subject.posts : subject.local_posts;
  const comments =
    "comments" in subject ? subject.comments : subject.local_comments;
  return (
    <>
      <Badge>
        {I18NextService.i18n.t("number_of_users", {
          count: Number(subject.users_active_day),
          formattedCount: numToSI(subject.users_active_day),
        })}{" "}
        / {I18NextService.i18n.t("day")}
      </Badge>
      <Badge>
        {I18NextService.i18n.t("number_of_users", {
          count: Number(subject.users_active_week),
          formattedCount: numToSI(subject.users_active_week),
        })}{" "}
        / {I18NextService.i18n.t("week")}
      </Badge>
      <Badge>
        {I18NextService.i18n.t("number_of_users", {
          count: Number(subject.users_active_month),
          formattedCount: numToSI(subject.users_active_month),
        })}{" "}
        / {I18NextService.i18n.t("month")}
      </Badge>
      <Badge>
        {I18NextService.i18n.t("number_of_users", {
          count: Number(subject.users_active_half_year),
          formattedCount: numToSI(subject.users_active_half_year),
        })}{" "}
        /{" "}
        {I18NextService.i18n.t("number_of_months", {
          count: 6,
          formattedCount: 6,
        })}
      </Badge>
      <Badge>
        {I18NextService.i18n.t("number_of_posts", {
          count: Number(posts),
          formattedCount: numToSI(posts),
        })}
      </Badge>
      <Badge>
        {I18NextService.i18n.t("number_of_comments", {
          count: Number(comments),
          formattedCount: numToSI(comments),
        })}
      </Badge>
    </>
  );
}

type MultiCommunityCommunityCommonBadgesProps = {
  subject: MultiCommunity | Community;
};

function MultiCommunityCommunityCommonBadges({
  subject,
}: MultiCommunityCommunityCommonBadgesProps) {
  return (
    <>
      <Badge>
        {I18NextService.i18n.t("number_of_local_subscribers", {
          count: Number(subject.subscribers_local),
          formattedCount: numToSI(subject.subscribers_local),
        })}
      </Badge>
      <Badge>
        {I18NextService.i18n.t("number_of_subscribers", {
          count: Number(subject.subscribers),
          formattedCount: numToSI(subject.subscribers),
        })}
      </Badge>
    </>
  );
}
