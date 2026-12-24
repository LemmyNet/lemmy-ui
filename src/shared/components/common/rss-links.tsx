import { I18NextService } from "@services/I18NextService";
import { relTags } from "@utils/config";
import { Icon } from "./icon";

type RssLinkProps = {
  rss?: string;
};

export function RssDropdownItem({ rss }: RssLinkProps) {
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

export function RssAlternateLink({ rss }: RssLinkProps) {
  return rss && <link rel="alternate" type="application/atom+xml" href={rss} />;
}
