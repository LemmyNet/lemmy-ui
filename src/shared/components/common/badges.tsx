import { numToSI } from "@utils/helpers";
import { Community, LocalSite, MultiCommunity } from "lemmy-js-client";
import { I18NextService } from "../../services";
import classNames from "classnames";

type CommunityBadgesProps = {
  community: Community;
  className?: string;
  badgeClassNames?: string;
};

export function CommunityBadges({
  community,
  className,
  badgeClassNames,
}: CommunityBadgesProps) {
  const badgeClass = badgeClassNames ?? getBadgeClass();
  return (
    <div className={classNames("badges d-flex flex-wrap gap-1", className)}>
      <LocalSiteCommunityCommonBadges
        subject={community}
        badgeClass={badgeClass}
      />
      <MultiCommunityCommunityCommonBadges
        subject={community}
        badgeClass={badgeClass}
      />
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
  const badgeClass = getBadgeClass();
  return (
    <div className={classNames("badges d-flex flex-wrap gap-1", className)}>
      <MultiCommunityCommunityCommonBadges
        subject={multiCommunity}
        badgeClass={badgeClass}
      />
      <span className={badgeClass}>
        {I18NextService.i18n.t("number_of_communities", {
          count: Number(multiCommunity.communities),
          formattedCount: numToSI(multiCommunity.communities),
        })}
      </span>
    </div>
  );
}

type LocalSiteBadgesProps = {
  localSite: LocalSite;
  className?: string;
  badgeClassNames?: string;
};

export function LocalSiteBadges({
  localSite,
  className,
  badgeClassNames,
}: LocalSiteBadgesProps) {
  const badgeClass = badgeClassNames ?? getBadgeClass();
  return (
    <div className={classNames("badges d-flex flex-wrap gap-1", className)}>
      <LocalSiteCommunityCommonBadges
        subject={localSite}
        badgeClass={badgeClass}
      />
      <>
        <span className={badgeClass}>
          {I18NextService.i18n.t("number_of_users", {
            count: Number(localSite.local_users),
            formattedCount: numToSI(localSite.local_users),
          })}
        </span>
        <span className={badgeClass}>
          {I18NextService.i18n.t("number_of_communities", {
            count: Number(localSite.local_communities),
            formattedCount: numToSI(localSite.local_communities),
          })}
        </span>
      </>
    </div>
  );
}

type LocalSiteCommunityCommonBadgesProps = {
  subject: LocalSite | Community;
  badgeClass: string;
};
function LocalSiteCommunityCommonBadges({
  subject,
  badgeClass,
}: LocalSiteCommunityCommonBadgesProps) {
  const posts = "posts" in subject ? subject.posts : subject.local_posts;
  const comments =
    "comments" in subject ? subject.comments : subject.local_comments;
  return (
    <>
      <span className={badgeClass}>
        {I18NextService.i18n.t("number_of_users", {
          count: Number(subject.users_active_day),
          formattedCount: numToSI(subject.users_active_day),
        })}{" "}
        / {I18NextService.i18n.t("day")}
      </span>
      <span className={badgeClass}>
        {I18NextService.i18n.t("number_of_users", {
          count: Number(subject.users_active_week),
          formattedCount: numToSI(subject.users_active_week),
        })}{" "}
        / {I18NextService.i18n.t("week")}
      </span>
      <span className={badgeClass}>
        {I18NextService.i18n.t("number_of_users", {
          count: Number(subject.users_active_month),
          formattedCount: numToSI(subject.users_active_month),
        })}{" "}
        / {I18NextService.i18n.t("month")}
      </span>
      <span className={badgeClass}>
        {I18NextService.i18n.t("number_of_users", {
          count: Number(subject.users_active_half_year),
          formattedCount: numToSI(subject.users_active_half_year),
        })}{" "}
        /{" "}
        {I18NextService.i18n.t("number_of_months", {
          count: 6,
          formattedCount: 6,
        })}
      </span>
      <span className={badgeClass}>
        {I18NextService.i18n.t("number_of_posts", {
          count: Number(posts),
          formattedCount: numToSI(posts),
        })}
      </span>
      <span className={badgeClass}>
        {I18NextService.i18n.t("number_of_comments", {
          count: Number(comments),
          formattedCount: numToSI(comments),
        })}
      </span>
    </>
  );
}

type MultiCommunityCommunityCommonBadgesProps = {
  subject: MultiCommunity | Community;
  badgeClass: string;
};
function MultiCommunityCommunityCommonBadges({
  subject,
  badgeClass,
}: MultiCommunityCommunityCommonBadgesProps) {
  return (
    <>
      <span className={badgeClass}>
        {I18NextService.i18n.t("number_of_local_subscribers", {
          count: Number(subject.subscribers_local),
          formattedCount: numToSI(subject.subscribers_local),
        })}
      </span>
      <span className={badgeClass}>
        {I18NextService.i18n.t("number_of_subscribers", {
          count: Number(subject.subscribers),
          formattedCount: numToSI(subject.subscribers),
        })}
      </span>
    </>
  );
}

export function getBadgeClass(subtle?: boolean): string {
  return subtle
    ? "badge rounded-pill bg-body-secondary text-body-secondary border border-secondary-subtle fw-normal"
    : "badge text-bg-light";
}
