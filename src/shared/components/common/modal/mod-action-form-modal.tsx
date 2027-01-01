import {
  Component,
  FormEvent,
  InfernoNode,
  RefObject,
  createRef,
} from "inferno";
import { I18NextService } from "../../../services/I18NextService";
import { PurgeWarning, Spinner } from "../icon";
import { getApubName, randomStr } from "@utils/helpers";
import type { Modal } from "bootstrap";
import classNames from "classnames";
import { Community, Person } from "lemmy-js-client";
import { LoadingEllipses } from "../loading-ellipses";
import { modalMixin } from "../../mixins/modal-mixin";
import { match } from "ts-pattern";

export type BanUpdateForm = {
  reason: string;
  shouldRemoveOrRestoreData?: boolean;
  daysUntilExpires?: number;
};

type ModActionFormModalPropsSiteBan = {
  modActionType: "site-ban";
  creator: Person;
  isBanned: boolean;
  onSubmit: (form: BanUpdateForm) => void;
};

type ModActionFormModalPropsCommunityBan = {
  modActionType: "community-ban";
  creator: Person;
  community?: Community;
  isBanned: boolean;
  onSubmit: (form: BanUpdateForm) => void;
};

type ModActionFormModalPropsPurgePerson = {
  modActionType: "purge-person";
  creator: Person;
  onSubmit: (reason: string) => void;
};

type ModActionFormModalPropsPurgeCommunity = {
  modActionType: "purge-community";
  community: Community;
  onSubmit: (reason: string) => void;
};

type ModActionFormModalPropsRemove = {
  modActionType: "remove-post" | "remove-comment" | "remove-community";
  isRemoved: boolean;
  onSubmit: (reason: string) => void;
};

type ModActionFormModalPropsLock = {
  modActionType: "lock-post" | "lock-comment";
  isLocked: boolean;
  onSubmit: (reason: string) => void;
};

type ModActionFormModalPropsWarn = {
  modActionType: "warn-post" | "warn-comment";
  onSubmit: (reason: string) => void;
};

type ModActionFormModalPropsRest = {
  modActionType:
    | "report-post"
    | "report-comment"
    | "report-message"
    | "purge-post"
    | "purge-comment";
  onSubmit: (reason: string) => void;
};

type ModActionFormModalProps = (
  | ModActionFormModalPropsSiteBan
  | ModActionFormModalPropsCommunityBan
  | ModActionFormModalPropsRest
  | ModActionFormModalPropsPurgePerson
  | ModActionFormModalPropsPurgeCommunity
  | ModActionFormModalPropsRemove
  | ModActionFormModalPropsLock
  | ModActionFormModalPropsWarn
) & {
  onCancel: () => void;
  show: boolean;
  loading: boolean;
  children?: InfernoNode;
};

type ModActionFormFormState = {
  reason: string;
  daysUntilExpire?: number;
  shouldRemoveOrRestoreData?: boolean;
  shouldPermaBan?: boolean;
};

function handleReasonChange(
  i: ModActionFormModal,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState({ reason: event.target.value });
}

function handleExpiryChange(
  i: ModActionFormModal,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState({ daysUntilExpire: parseInt(event.target.value, 10) });
}

function handleToggleRemove(i: ModActionFormModal) {
  i.setState({ shouldRemoveOrRestoreData: !i.state.shouldRemoveOrRestoreData });
}

function handleTogglePermaBan(i: ModActionFormModal) {
  i.setState({
    shouldPermaBan: !i.state.shouldPermaBan,
    daysUntilExpire: undefined,
  });
}

function handleSubmit(
  i: ModActionFormModal,
  event: FormEvent<HTMLFormElement>,
) {
  event.preventDefault();

  if (i.isBanModal) {
    i.props.onSubmit({
      reason: i.state.reason,
      daysUntilExpires: i.state.daysUntilExpire!,
      shouldRemoveOrRestoreData: i.state.shouldRemoveOrRestoreData!,
    } as BanUpdateForm & string); // Need to & string to handle type weirdness
  } else {
    i.props.onSubmit(i.state.reason as BanUpdateForm & string);
  }

  i.setState({
    reason: "",
  });
}

@modalMixin
export default class ModActionFormModal extends Component<
  ModActionFormModalProps,
  ModActionFormFormState
> {
  modalDivRef: RefObject<HTMLDivElement>;
  private reasonRef: RefObject<HTMLInputElement>;
  modal?: Modal;
  state: ModActionFormFormState = {
    reason: "",
  };

  constructor(props: ModActionFormModalProps, context: object) {
    super(props, context);
    this.modalDivRef = createRef();
    this.reasonRef = createRef();

    if (this.isBanModal) {
      this.state.shouldRemoveOrRestoreData = false;
    }
  }

  render() {
    const {
      reason,
      daysUntilExpire,
      shouldRemoveOrRestoreData,
      shouldPermaBan,
    } = this.state;
    const reasonId = `mod-form-reason-${randomStr()}`;
    const expiresId = `mod-form-expires-${randomStr()}`;
    const { modActionType, onCancel, loading } = this.props;

    const formId = `mod-action-form-${randomStr()}`;

    const isBanned =
      (modActionType === "site-ban" || modActionType === "community-ban") &&
      this.props.isBanned;

    const showExpiresField = this.isBanModal && !(isBanned || shouldPermaBan);

    return (
      <div
        className={classNames("modal fade", {
          "modal-lg": this.isBanModal,
        })}
        data-bs-backdrop="static"
        id="moderationModal"
        tabIndex={-1}
        aria-hidden
        aria-labelledby="#moderationModalTitle"
        ref={this.modalDivRef}
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <header className="modal-header">
              <h3 className="modal-title" id="moderationModalTitle">
                {this.headerText}
              </h3>
            </header>
            <div
              className={classNames("modal-body text-body", {
                "text-center": loading,
              })}
            >
              {loading ? (
                <>
                  <Spinner large />
                  <div>
                    {this.loadingText}
                    <LoadingEllipses />
                  </div>
                </>
              ) : (
                <form
                  onSubmit={event => handleSubmit(this, event)}
                  className="p-3 w-100 container"
                  id={formId}
                >
                  <div className="row mb-3">
                    <div
                      className={classNames("col-12", {
                        "col-lg-6 col-xl-7": showExpiresField,
                      })}
                    >
                      {modActionType.includes("purge") && <PurgeWarning />}
                      <label className="visually-hidden" htmlFor={reasonId}>
                        {I18NextService.i18n.t("reason")}
                      </label>
                      <input
                        type="text"
                        id={reasonId}
                        className="form-control my-2 my-lg-0"
                        placeholder={I18NextService.i18n.t("reason")}
                        required
                        value={reason}
                        onInput={event => handleReasonChange(this, event)}
                        ref={this.reasonRef}
                      />
                    </div>
                    {showExpiresField && (
                      <div className="col-12 col-lg-6 col-xl-5">
                        <label className="visually-hidden" htmlFor={expiresId}>
                          {I18NextService.i18n.t("expires")}
                        </label>
                        <input
                          type="number"
                          id={expiresId}
                          className="form-control my-2 my-lg-0"
                          placeholder={I18NextService.i18n.t(
                            "days_until_expiration",
                          )}
                          min={1}
                          value={daysUntilExpire}
                          onInput={event => handleExpiryChange(this, event)}
                          required
                        />
                      </div>
                    )}
                  </div>
                  <div className="row">
                    {this.isBanModal && !isBanned && (
                      <div className="mb-2 col-12 col-lg-6 col-xxl-7">
                        <div className="form-check m2-3">
                          <label
                            className="form-check-label me-3 user-select-none"
                            title={I18NextService.i18n.t("remove_content_more")}
                          >
                            <input
                              className="form-check-input user-select-none"
                              type="checkbox"
                              checked={shouldRemoveOrRestoreData}
                              onChange={() => handleToggleRemove(this)}
                            />
                            {I18NextService.i18n.t("remove_content")}
                          </label>
                        </div>
                        <div className="form-check mt-2">
                          <label
                            className="form-check-label"
                            title={I18NextService.i18n.t("remove_content_more")}
                          >
                            <input
                              className="form-check-input"
                              type="checkbox"
                              onChange={() => handleTogglePermaBan(this)}
                              checked={shouldPermaBan}
                            />
                            {I18NextService.i18n.t("permanently_ban")}
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                </form>
              )}
            </div>
            <footer className="modal-footer">
              <button
                type="submit"
                className="btn btn-light border-light-subtle me-3"
                form={formId}
                disabled={loading}
              >
                {this.buttonText}
              </button>
              <button
                type="button"
                className="btn btn-light"
                onClick={onCancel}
                disabled={loading}
              >
                {I18NextService.i18n.t("cancel")}
              </button>
            </footer>
          </div>
        </div>
      </div>
    );
  }

  handleShow() {
    this.reasonRef.current?.focus();
  }

  get isBanModal() {
    return (
      this.props.modActionType === "site-ban" ||
      this.props.modActionType === "community-ban"
    );
  }

  get headerText() {
    return match(this.props)
      .with({ modActionType: "site-ban" }, p =>
        I18NextService.i18n.t(
          p.isBanned ? "unban_with_name" : "ban_with_name",
          {
            user: getApubName(p.creator),
          },
        ),
      )
      .with({ modActionType: "community-ban" }, p =>
        I18NextService.i18n.t(
          p.isBanned
            ? "unban_from_community_with_name"
            : "ban_from_community_with_name",
          {
            user: getApubName(p.creator),
            community: getApubName(
              p.community ?? {
                ap_id: "",
                name: "",
              },
            ),
          },
        ),
      )
      .with({ modActionType: "purge-post" }, () =>
        I18NextService.i18n.t("purge_post"),
      )
      .with({ modActionType: "purge-comment" }, () =>
        I18NextService.i18n.t("purge_comment"),
      )
      .with({ modActionType: "purge-person" }, p =>
        I18NextService.i18n.t("purge_user_with_name", {
          user: getApubName(p.creator),
        }),
      )
      .with({ modActionType: "purge-community" }, p =>
        I18NextService.i18n.t("purge_community_with_name", {
          community: getApubName(p.community),
        }),
      )
      .with({ modActionType: "remove-post" }, p =>
        I18NextService.i18n.t(p.isRemoved ? "restore_post" : "remove_post"),
      )
      .with({ modActionType: "remove-comment" }, p =>
        I18NextService.i18n.t(
          p.isRemoved ? "restore_comment" : "remove_comment",
        ),
      )
      .with({ modActionType: "remove-community" }, p =>
        I18NextService.i18n.t(
          p.isRemoved ? "restore_community" : "remove_community",
        ),
      )
      .with({ modActionType: "report-post" }, () =>
        I18NextService.i18n.t("report_post"),
      )
      .with({ modActionType: "report-comment" }, () =>
        I18NextService.i18n.t("report_comment"),
      )
      .with({ modActionType: "report-message" }, () =>
        I18NextService.i18n.t("report_message"),
      )
      .with({ modActionType: "lock-post" }, p =>
        I18NextService.i18n.t(p.isLocked ? "unlock_post" : "lock_post"),
      )
      .with({ modActionType: "lock-comment" }, p =>
        I18NextService.i18n.t(p.isLocked ? "unlock_comment" : "lock_comment"),
      )
      .with(
        { modActionType: "warn-post" },
        { modActionType: "warn-comment" },
        () => I18NextService.i18n.t("warn_user"),
      )
      .exhaustive();
  }

  get buttonText() {
    return match(this.props)
      .with(
        { modActionType: "site-ban" },
        { modActionType: "community-ban" },
        p => I18NextService.i18n.t(p.isBanned ? "unban" : "ban"),
      )
      .with(
        { modActionType: "purge-post" },
        { modActionType: "purge-comment" },
        { modActionType: "purge-community" },
        { modActionType: "purge-person" },
        () => I18NextService.i18n.t("purge"),
      )
      .with(
        { modActionType: "remove-post" },
        { modActionType: "remove-community" },
        { modActionType: "remove-comment" },
        p => I18NextService.i18n.t(p.isRemoved ? "restore" : "remove"),
      )
      .with(
        { modActionType: "report-post" },
        { modActionType: "report-comment" },
        { modActionType: "report-message" },
        () => I18NextService.i18n.t("create_report"),
      )
      .with({ modActionType: "lock-post" }, p =>
        I18NextService.i18n.t(p.isLocked ? "unlock_post" : "lock_post"),
      )
      .with({ modActionType: "lock-comment" }, p =>
        I18NextService.i18n.t(p.isLocked ? "unlock_comment" : "lock_comment"),
      )
      .with(
        { modActionType: "warn-post" },
        { modActionType: "warn-comment" },
        () => I18NextService.i18n.t("warn_user"),
      )
      .exhaustive();
  }

  get loadingText() {
    return match(this.props)
      .with(
        { modActionType: "site-ban" },
        { modActionType: "community-ban" },
        p =>
          I18NextService.i18n.t(p.isBanned ? "unbanning" : "banning", {
            user: getApubName(p.creator),
          }),
      )
      .with(
        { modActionType: "purge-post" },
        { modActionType: "purge-comment" },
        { modActionType: "purge-community" },
        { modActionType: "purge-person" },
        () => I18NextService.i18n.t("purging"),
      )
      .with(
        { modActionType: "remove-post" },
        { modActionType: "remove-community" },
        { modActionType: "remove-comment" },
        p => I18NextService.i18n.t(p.isRemoved ? "restoring" : "removing"),
      )
      .with(
        { modActionType: "report-post" },
        { modActionType: "report-comment" },
        { modActionType: "report-message" },
        () => I18NextService.i18n.t("creating_report"),
      )
      .with(
        { modActionType: "lock-post" },
        { modActionType: "lock-comment" },
        p => I18NextService.i18n.t(p.isLocked ? "unlocking" : "locking"),
      )
      .with(
        { modActionType: "warn-post" },
        { modActionType: "warn-comment" },
        () => I18NextService.i18n.t("warn_user"),
      )
      .exhaustive();
  }
}
