import { Component, createRef } from "inferno";
import { modalMixin } from "../../mixins/modal-mixin";
import { adultConsentCookieKey } from "@utils/config";
import { mdToHtml } from "@utils/markdown";
import { I18NextService } from "../../../services";
import { isHttps } from "@utils/env";
import { IsoData } from "@utils/types";
import { setIsoData } from "@utils/app";
import { RouterContext } from "inferno-router";
import { create } from "mutative";

interface AdultConsentModalProps {
  contentWarning: string;
  show: boolean;
  onContinue: (() => void) | null;
  onBack: (() => void) | null;
  redirectCountdown: number;
}

@modalMixin
class AdultConsentModalInner extends Component<
  AdultConsentModalProps,
  unknown
> {
  readonly modalDivRef = createRef<HTMLDivElement>();
  readonly continueButtonRef = createRef<HTMLButtonElement>();

  render() {
    const { contentWarning, onContinue, onBack, redirectCountdown } =
      this.props;

    return (
      <div
        className="modal"
        id="adultConsentModal"
        tabIndex={-1}
        aria-hidden
        aria-label="Content warning"
        data-bs-backdrop="static"
        ref={this.modalDivRef}
      >
        <div
          className="modal-dialog modal-fullscreen-sm-down"
          data-bs-backdrop="static"
        >
          <div className="modal-content">
            <header className="modal-header justify-content-center">
              <h3 className="modal-title">
                {I18NextService.i18n.t("content_warning")}
              </h3>
            </header>
            {redirectCountdown === Infinity ? (
              <div
                className="modal-body text-center align-middle text-body"
                dangerouslySetInnerHTML={mdToHtml(contentWarning, () =>
                  this.forceUpdate(),
                )}
              />
            ) : (
              <div className="modal-body text-center align-middle text-body">
                {I18NextService.i18n.t("sending_back_message", {
                  seconds: redirectCountdown,
                })}
              </div>
            )}
            <footer className="modal-footer">
              <button
                type="button"
                className="btn btn-success"
                onClick={onContinue}
                ref={this.continueButtonRef}
              >
                {I18NextService.i18n.t("continue")}
              </button>
              <button type="button" className="btn btn-danger" onClick={onBack}>
                {I18NextService.i18n.t("go_back")}
              </button>
            </footer>
          </div>
        </div>
      </div>
    );
  }

  handleShow() {
    this.continueButtonRef.current?.focus();
  }
}

interface AdultConsentModalState {
  show: boolean;
  redirectCountdown: number;
}

function handleAdultConsent(i: AdultConsentModal) {
  document.cookie = `${adultConsentCookieKey}=true; Path=/; SameSite=Strict${isHttps() ? "; Secure" : ""}`;
  i.setState({ show: false });
  location.reload();
}

function handleAdultConsentGoBack(i: AdultConsentModal) {
  i.setState({ redirectCountdown: 5 });

  clearInterval(i.redirectTimeout);
  i.redirectTimeout = setInterval(() => {
    i.setState(
      create(draft => {
        draft.redirectCountdown = draft.redirectCountdown - 1;
      }),
    );
  }, 1000);
}

export default class AdultConsentModal extends Component<
  Pick<AdultConsentModalProps, "contentWarning">,
  AdultConsentModalState
> {
  private isoData: IsoData = setIsoData(this.context);
  redirectTimeout: NodeJS.Timeout;
  state: AdultConsentModalState = {
    show: this.isoData.showAdultConsentModal,
    redirectCountdown: Infinity,
  };

  componentDidUpdate() {
    if (this.state.redirectCountdown === 0) {
      const context = this.context as RouterContext;
      context.router.history.back();
    }
  }

  componentWillUnmount() {
    clearInterval(this.redirectTimeout);
  }

  render() {
    const { redirectCountdown, show } = this.state;

    return (
      <AdultConsentModalInner
        contentWarning={this.props.contentWarning}
        show={show}
        redirectCountdown={redirectCountdown}
        onBack={() => handleAdultConsentGoBack(this)}
        onContinue={() => handleAdultConsent(this)}
      />
    );
  }
}
