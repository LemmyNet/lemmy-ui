import { I18NextService } from "@services/I18NextService";
import {
  allRSSUrl,
  communityRSSUrl,
  localRSSUrl,
  multiCommunityRSSUrl,
  subscribedRSSUrl,
} from "@utils/app";
import { relTags } from "@utils/config";
import { getQueryString } from "@utils/helpers";
import {
  Community,
  ListingType,
  MultiCommunity,
  PostSortType,
} from "lemmy-js-client";
import { Icon } from "./icon";

type RssLinkProps = {
  rss: string;
};

function RssDropdownItem({ rss }: RssLinkProps) {
  return (
    <li>
      <a
        className="dropdown-item small d-flex align-items-center justify-content-between gap-2"
        href={rss}
        rel={relTags}
      >
        <span>{I18NextService.i18n.t("rss")}</span>
        <Icon icon="rss" classes="icon-inline text-muted flex-shrink-0" />
      </a>
    </li>
  );
}

function RssAlternateLink({ rss }: RssLinkProps) {
  return <link rel="alternate" type="application/atom+xml" href={rss} />;
}

type RssDropdownCommunityProps = {
  community: Community;
};

export function RssDropdownCommunity({ community }: RssDropdownCommunityProps) {
  return <RssDropdownItem rss={communityRSSUrl(community)} />;
}

type RssDropdownMultiCommunityProps = {
  multiCommunity: MultiCommunity;
};

export function RssDropdownMultiCommunity({
  multiCommunity,
}: RssDropdownMultiCommunityProps) {
  return <RssDropdownItem rss={multiCommunityRSSUrl(multiCommunity)} />;
}

export function RssDropdownSite() {
  return <RssDropdownItem rss={localRSSUrl()} />;
}

type GetPostsRssUrlProps = {
  listingType: ListingType;
  sort: PostSortType;
  community?: Community;
  feedToken?: string;
};

function getPostsRssUrl({
  listingType,
  sort,
  community,
  feedToken,
}: GetPostsRssUrlProps): string | undefined {
  if (community) {
    return communityRSSUrl(community, sort);
  } else {
    const queryString = getQueryString({ sort });
    switch (listingType) {
      case "all": {
        return allRSSUrl(queryString);
      }
      case "local": {
        return localRSSUrl(queryString);
      }
      case "subscribed": {
        return feedToken ? subscribedRSSUrl(feedToken, queryString) : undefined;
      }
      default: {
        return undefined;
      }
    }
  }
}

export function RssAlternatePost(props: GetPostsRssUrlProps) {
  const rss = getPostsRssUrl(props);

  return rss ? <RssAlternateLink rss={rss} /> : null;
}

type RssAlternateMultiCommunityProps = {
  multiCommunity: MultiCommunity;
  sort: PostSortType;
};

export function RssAlternateMultiCommunity({
  multiCommunity,
  sort,
}: RssAlternateMultiCommunityProps) {
  return <RssAlternateLink rss={multiCommunityRSSUrl(multiCommunity, sort)} />;
}
