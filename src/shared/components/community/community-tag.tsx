import { Badge } from "@components/ui/badge";
import { tagColorToBadgeVariant } from "@components/common/tag-color-dropdown";
import { CommunityTag as CommunityTagI } from "lemmy-js-client";

type CommunityTagProps = {
  tag: CommunityTagI;
  useName: boolean;
};

export function CommunityTag({ tag, useName }: CommunityTagProps) {
  const { name, summary, color } = tag;
  const label = useName ? name : communityTagName(tag);

  const summaryStr = summary ? ` - ${summary}` : "";
  const tooltip = `${name}${summaryStr}`;

  return (
    <Badge
      variant={tagColorToBadgeVariant(color)}
      className="hint--medium"
      aria-label={tooltip}
      text={label}
    />
  );
}

export function communityTagName(tag: CommunityTagI): string {
  return tag.display_name ?? tag.name;
}
