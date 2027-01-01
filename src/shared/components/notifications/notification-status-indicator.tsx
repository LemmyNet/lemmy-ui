import type { InfernoNode } from "inferno";

import { NotificationView } from "lemmy-js-client";
import { I18NextService } from "../../services";
import { Icon } from "../common/icon";
import classNames from "classnames";
import { match } from "ts-pattern";

const unreadDotStyle = { width: "10px", height: "10px" };
const typeIconBoxStyle = { width: "32px", height: "32px" };

interface NotificationStatusIndicatorProps {
  item: NotificationView;
  isSentByMe: boolean;
  isUnread: boolean;
}

interface NotificationTypeIconProps {
  item: NotificationView;
  isSentByMe: boolean;
}

export function NotificationStatusIndicator({
  item,
  isSentByMe,
  isUnread,
}: NotificationStatusIndicatorProps): InfernoNode {
  return (
    <div className="position-relative flex-shrink-0 align-self-start">
      <NotificationTypeIcon item={item} isSentByMe={isSentByMe} />
      {isUnread && (
        <span
          className="position-absolute top-0 start-100 translate-middle bg-primary rounded-circle border border-2 border-body"
          style={unreadDotStyle}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

function NotificationTypeIcon({
  item,
  isSentByMe,
}: NotificationTypeIconProps): InfernoNode {
  const boxClasses =
    "rounded-2 border border-light-subtle d-flex align-items-center justify-content-center flex-shrink-0";
  const mailColorClasses = isSentByMe
    ? "bg-body-secondary text-muted"
    : "bg-primary bg-opacity-10 text-primary";

  return match(item.notification.kind)
    .with("private_message", () => (
      <div
        className={classNames(boxClasses, mailColorClasses, "hint--bottom")}
        style={typeIconBoxStyle}
        aria-label={I18NextService.i18n.t("messages")}
      >
        <Icon icon="mail" classes="icon-inline" />
      </div>
    ))
    .with("reply", () => (
      <div
        className={classNames(
          boxClasses,
          "bg-info bg-opacity-10 text-info hint--bottom",
        )}
        style={typeIconBoxStyle}
        aria-label={I18NextService.i18n.t("replies")}
      >
        <Icon icon="message-square" classes="icon-inline" />
      </div>
    ))
    .with("mention", () => (
      <div
        className={classNames(
          boxClasses,
          "bg-success bg-opacity-10 text-success fw-bold hint--bottom",
        )}
        style={typeIconBoxStyle}
        aria-label={I18NextService.i18n.t("mentions")}
      >
        @
      </div>
    ))
    .with("subscribed", "mod_action", () => (
      <div
        className={classNames(boxClasses, "bg-body-secondary text-muted")}
        style={typeIconBoxStyle}
      >
        <Icon icon="bell" classes="icon-inline" />
      </div>
    ))
    .exhaustive();
}
