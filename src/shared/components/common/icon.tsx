import { getStaticDir } from "@utils/env";
import classNames from "classnames";
import { I18NextService } from "../../services";

/**
 * Every symbol id in `src/assets/symbols.svg`, without the `icon-` prefix.
 * Keep this in sync when adding or removing a symbol.
 */
export type IconType =
  | "fedilink"
  | "clipboard"
  | "shield"
  | "shield-off"
  | "flag"
  | "log-out"
  | "user"
  | "slash"
  | "menu"
  | "beer"
  | "x"
  | "refresh-cw"
  | "add"
  | "video"
  | "play"
  | "strikethrough"
  | "header"
  | "list"
  | "italic"
  | "code"
  | "bold"
  | "format_quote"
  | "settings"
  | "smile"
  | "book-open"
  | "bookmark"
  | "alert-triangle"
  | "zap"
  | "heart"
  | "link"
  | "minus-square"
  | "plus-square"
  | "help-circle"
  | "pin"
  | "pin-off"
  | "lock"
  | "unlock"
  | "check"
  | "copy"
  | "more-vertical"
  | "bell"
  | "file-text"
  | "eye"
  | "edit"
  | "edit-2"
  | "trash"
  | "reply1"
  | "star"
  | "message-square"
  | "image"
  | "image-broken"
  | "external-link"
  | "coffee"
  | "rss"
  | "arrow-down"
  | "arrow-up"
  | "arrow-up1"
  | "arrow-down1"
  | "arrow-up-right"
  | "arrow-down-left"
  | "mail"
  | "search"
  | "github"
  | "spinner"
  | "cake"
  | "subscript"
  | "superscript"
  | "share"
  | "eye-slash"
  | "remove"
  | "ban"
  | "unban"
  | "promote"
  | "demote"
  | "transfer"
  | "purge"
  | "undo-trash"
  | "restore"
  | "globe"
  | "house"
  | "info"
  | "history"
  | "caret-right"
  | "shuffle"
  | "chevrons-down"
  | "chevrons-up"
  | "frown"
  | "sliders"
  | "align-justify"
  | "layout";

type IconProps = {
  icon: IconType;
  classes?: string;
  inline?: boolean;
  small?: boolean;
};

export function Icon({ icon, classes, inline, small }: IconProps) {
  return (
    <svg
      className={classNames("icon", classes, {
        "icon-inline": inline,
        small: small,
      })}
      aria-hidden="true"
    >
      <use
        xlinkHref={`${getStaticDir()}/assets/symbols.svg#icon-${icon}`}
      ></use>
    </svg>
  );
}

type SpinnerProps = {
  large?: boolean;
  centered?: boolean;
  className?: string;
};

export function Spinner({ large, centered, className }: SpinnerProps) {
  if (centered) {
    return (
      <div className="d-flex align-items-center justify-content-center py-4 my-2">
        <Spinner large={large} className={className} />
      </div>
    );
  }

  return (
    <Icon
      icon="spinner"
      classes={classNames("spin", className, {
        "spinner-large": large,
      })}
    />
  );
}

export function PurgeWarning() {
  return (
    <div className="purge-warning mt-2 alert alert-danger" role="alert">
      <Icon icon="alert-triangle" classes="icon-inline me-2" />
      {I18NextService.i18n.t("purge_warning")}
    </div>
  );
}
