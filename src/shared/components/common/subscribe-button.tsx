import { getQueryString, validInstanceTLD } from "@utils/helpers";
import classNames from "classnames";
import { NoOptionI18nKeys } from "i18next";
import { Component, FormEvent, MouseEventHandler, createRef } from "inferno";
import { CommunityFollowerState, DbUrl } from "lemmy-js-client";
import { I18NextService } from "../../services";
import { VERSION } from "../../version";
import { Icon, Spinner } from "./icon";
import { toast } from "@utils/app";
import { modalMixin } from "../mixins/modal-mixin";

interface SubscribeButtonProps {
  followState: CommunityFollowerState | undefined;
  apId: DbUrl;
  onFollow: MouseEventHandler;
  onUnFollow: MouseEventHandler;
  loading?: boolean;
  isLink?: boolean;
  compact?: boolean;
  modalId?: string;
  className?: string;
  showRemoteFetch: boolean;
}

interface RemoteFetchModalProps {
  apId: string;
  show?: boolean;
  modalId: string;
}

interface RemoteFetchModalState {
  instanceText: string;
}

export function SubscribeButton({
  followState,
  apId,
  onFollow,
  onUnFollow,
  loading = false,
  isLink = false,
  compact = false,
  modalId = "remoteFetchModal",
  className,
  showRemoteFetch,
}: SubscribeButtonProps) {
  const buttonClass = getButtonClass(isLink, compact, followState);

  if (showRemoteFetch) {
    return (
      <>
        <button
          type="button"
          className={classNames(buttonClass, className)}
          data-bs-toggle="modal"
          data-bs-target={`#${modalId}`}
        >
          {I18NextService.i18n.t("subscribe")}
        </button>
        <RemoteFetchModal apId={apId} modalId={modalId} />
      </>
    );
  }

  return (
    <button
      type="button"
      className={classNames(buttonClass, className, "position-relative")}
      disabled={loading}
      aria-busy={loading || undefined}
      onClick={!followState ? onFollow : onUnFollow}
    >
      <span className={classNames({ invisible: loading })}>
        {followState === "accepted" && (
          <Icon icon="check" classes="icon-inline me-1" />
        )}
        {I18NextService.i18n.t(followStateKey(followState))}
      </span>
      {loading && (
        <span className="position-absolute top-50 start-50 translate-middle d-inline-flex">
          <Spinner />
        </span>
      )}
    </button>
  );
}

function followStateKey(
  followState?: CommunityFollowerState,
): NoOptionI18nKeys {
  switch (followState) {
    case undefined: {
      return "subscribe";
    }
    case "accepted": {
      return "joined";
    }
    case "pending":
    case "approval_required":
    default: {
      return "subscribe_pending";
    }
  }
}

function handleInput(i: RemoteFetchModal, event: FormEvent<HTMLInputElement>) {
  i.setState({ instanceText: event.target.value });
}

function submitRemoteFollow(
  i: RemoteFetchModal,
  event: FormEvent<HTMLFormElement>,
) {
  event.preventDefault();

  let instanceText = i.state.instanceText.trim();

  if (!validInstanceTLD(instanceText)) {
    toast(
      I18NextService.i18n.t("remote_follow_invalid_instance", {
        instance: instanceText,
      }),
      "danger",
    );
    return;
  }

  const protocolRegex = /^https?:\/\//;
  if (instanceText.replace(protocolRegex, "") === window.location.host) {
    toast(I18NextService.i18n.t("remote_follow_local_instance"), "danger");
    return;
  }

  if (!protocolRegex.test(instanceText)) {
    instanceText = `http${VERSION !== "dev" ? "s" : ""}://${instanceText}`;
  }

  window.location.href = `${instanceText}/activitypub/externalInteraction${getQueryString(
    { uri: i.props.apId },
  )}`;
}

function getCompactVariantClass(followState?: CommunityFollowerState): string {
  if (!followState) {
    return "btn-light border-light-subtle";
  }
  if (followState === "accepted") {
    return "btn-outline-secondary";
  }
  return "btn-warning border-light-subtle";
}

function getButtonClass(
  isLink: boolean,
  compact: boolean,
  followState?: CommunityFollowerState,
): string {
  if (isLink) {
    return "btn btn-link p-0";
  }
  if (compact) {
    return `btn btn-sm py-1 px-2 rounded-pill text-nowrap lh-sm text-xs ${getCompactVariantClass(followState)}`;
  }

  const variant = followState === "pending" ? "btn-warning" : "btn-secondary";
  return `btn ${variant} border-light-subtle d-block w-100`;
}

@modalMixin
class RemoteFetchModal extends Component<
  RemoteFetchModalProps,
  RemoteFetchModalState
> {
  state: RemoteFetchModalState = {
    instanceText: "",
  };

  modalDivRef = createRef<HTMLDivElement>();
  inputRef = createRef<HTMLInputElement>();

  handleShow() {
    this.inputRef.current?.focus();
  }

  render() {
    const { modalId } = this.props;
    const titleId = `${modalId}Title`;
    return (
      <div
        className="modal fade"
        id={modalId}
        tabIndex={-1}
        aria-hidden
        aria-labelledby={titleId}
        ref={this.modalDivRef}
      >
        <div className="modal-dialog modal-dialog-centered modal-fullscreen-sm-down">
          <div className="modal-content">
            <header className="modal-header">
              <h3 className="modal-title" id={titleId}>
                {I18NextService.i18n.t("remote_follow_modal_title")}
              </h3>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              />
            </header>
            <form
              id="remote-fetch-form"
              className="modal-body d-flex flex-column justify-content-center"
              onSubmit={e => submitRemoteFollow(this, e)}
            >
              <label className="form-label" htmlFor="remoteFetchInstance">
                {I18NextService.i18n.t("remote_follow_prompt")}
              </label>
              <input
                type="text"
                id="remoteFetchInstance"
                className="form-control"
                name="instance"
                value={this.state.instanceText}
                onInput={e => handleInput(this, e)}
                required
                enterKeyHint="go"
                inputMode="url"
                ref={this.inputRef}
              />
            </form>
            <footer className="modal-footer">
              <button
                type="button"
                className="btn btn-danger"
                data-bs-dismiss="modal"
              >
                {I18NextService.i18n.t("cancel")}
              </button>
              <button
                type="submit"
                className="btn btn-success"
                form="remote-fetch-form"
              >
                {I18NextService.i18n.t("fetch_community")}
              </button>
            </footer>
          </div>
        </div>
      </div>
    );
  }
}
