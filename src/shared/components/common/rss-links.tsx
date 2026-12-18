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

type FeedRssProps = {
  sort: PostSortType;
  listingType?: ListingType;
  community?: Community;
  multiCommunity?: MultiCommunity;
  feedToken?: string;
};

export function getFeedRssUrl({
  sort,
  listingType = "all",
  community,
  multiCommunity,
  feedToken,
}: FeedRssProps): string | undefined {
  if (community) {
    return communityRSSUrl(community, sort);
  } else if (multiCommunity) {
    return multiCommunityRSSUrl(multiCommunity, sort);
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

export function RssDropdownItem(props: FeedRssProps) {
  const rss = getFeedRssUrl(props);

  return (
    rss && (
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
    )
  );
}

export function RssAlternateLink(props: FeedRssProps) {
  const rss = getFeedRssUrl(props);

  return rss && <link rel="alternate" type="application/atom+xml" href={rss} />;
}
