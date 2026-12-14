import { capitalizeFirstLetter } from "@utils/helpers";
import { formatRelativeDate, formatDate } from "@utils/date";
import { addMinutes, isBefore } from "date-fns";
import { I18NextService } from "../../services";
import { Icon } from "./icon";

type MomentTimeProps = {
  published: string;
  updated?: string;
  showAgo?: boolean;
  ignoreUpdated?: boolean;
};

export function MomentTime({
  published,
  updated,
  showAgo,
  ignoreUpdated,
}: MomentTimeProps) {
  const updatedTime = updatedTimeNotRecent(published, updated);
  if (!ignoreUpdated && updatedTime) {
    return (
      <span
        data-hint={createdAndModifiedTimes(published, updated)}
        className="moment-time fst-italic hint--bottom hint--newline"
      >
        <Icon icon="edit-2" classes="icon-inline me-1" />
        {formatRelativeDate(updatedTime, showAgo)}
      </span>
    );
  } else {
    return (
      <span
        className="moment-time hint--bottom"
        data-hint={formatDate(published)}
      >
        {formatRelativeDate(published, showAgo)}
      </span>
    );
  }
}

function createdAndModifiedTimes(published: string, updated?: string): string {
  const updatedT = updatedTimeNotRecent(published, updated);
  let line = `${capitalizeFirstLetter(
    I18NextService.i18n.t("created"),
  )}: ${formatDate(published)}`;
  if (updatedT) {
    line += `\n${capitalizeFirstLetter(
      I18NextService.i18n.t("modified"),
    )}: ${formatDate(updatedT)}`;
  }
  return line;
}

function isRecentlyUpdated(published: string, updated?: string): boolean {
  if (updated) {
    const publishedD = new Date(published);
    const updatedD = new Date(updated);
    const updateLimit = addMinutes(publishedD, 5);
    return isBefore(updatedD, updateLimit);
  } else {
    return false;
  }
}

/**
 * Only shows the updated time if it hasn't been recent
 **/
function updatedTimeNotRecent(
  published: string,
  updated?: string,
): string | undefined {
  if (!isRecentlyUpdated(published, updated)) {
    return updated;
  } else {
    return;
  }
}
