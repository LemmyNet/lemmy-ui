import { setIsoData, updateMyUserInfo, WithHead } from "@utils/app";
import { isBrowser, refreshTheme } from "@utils/browser";
import { resourcesSettled, validEmail } from "@utils/helpers";
import { Component, FormEvent, InfernoNode } from "inferno";
import {
  CaptchaResponse,
  GetCaptchaResponse,
  LoginResponse,
  SiteView,
} from "lemmy-js-client";
import {
  actorNameMaxLength,
  actorNameMinLength,
  validActorRegexPattern,
} from "@utils/config";
import { NoOptionI18nKeys } from "i18next";
import { I18NextService } from "@services/I18NextService";
import { UserService } from "@services/UserService";
import {
  EMPTY_REQUEST,
  HttpService,
  LOADING_REQUEST,
  RequestState,
} from "@services/HttpService";
import { toast } from "@utils/app";
import { htmlTags } from "../../common/html-tags";
import { Icon, Spinner } from "../../common/icon";
import PasswordInput from "../../common/password-input";
import { scrollMixin } from "@components/mixins/scroll-mixin";
import { RouteData } from "@utils/types";
import { RouteComponentProps, RouterContext } from "inferno-router";
import { IRoutePropsWithFetch } from "@utils/routes";
import { OAuthLogin } from "../oauth/oauth-login";
import { RegistrationApplicationInput } from "./registration-application-input";
import { RegistrationLegalInfo } from "./registration-legal-info";
import { RegistrationCheckboxes } from "./registration-checkboxes";
import { removeLocalStorageMarkdown } from "@components/common/markdown-textarea";
import { match } from "ts-pattern";
import { create } from "mutative";
import { ErrorComponent } from "@components/common/list-view";

interface State {
  registerRes: RequestState<LoginResponse>;
  captchaRes: RequestState<GetCaptchaResponse>;
  form: {
    username?: string;
    email?: string;
    password?: string;
    password_verify?: string;
    show_nsfw: boolean;
    captcha_uuid?: string;
    captcha_answer?: string;
    honeypot?: string;
    answer?: string;
    stay_logged_in: boolean;
    token?: string;
  };
  captchaPlaying: boolean;
}

type SignupRouteProps = RouteComponentProps<Record<string, never>> & WithHead;
export type SignupFetchConfig = IRoutePropsWithFetch<
  RouteData,
  Record<string, never>,
  object
>;

@scrollMixin
export class Signup extends Component<SignupRouteProps, State> {
  public isoData = setIsoData(this.context);
  public audio?: HTMLAudioElement;

  state: State = {
    registerRes: EMPTY_REQUEST,
    captchaRes: EMPTY_REQUEST,
    form: {
      show_nsfw: !!this.isoData.siteRes?.site_view.site.content_warning,
      stay_logged_in: false,
    },
    captchaPlaying: false,
  };

  loadingSettled() {
    return (
      !this.isoData.siteRes?.captcha_enabled ||
      resourcesSettled([this.state.captchaRes])
    );
  }

  async componentWillMount() {
    if (isBrowser()) {
      extractInviteToken(this);
      if (this.isoData.siteRes?.captcha_enabled) {
        await this.fetchCaptcha();
      }
    }
  }

  async fetchCaptcha() {
    this.setState({ captchaRes: LOADING_REQUEST });
    this.setState({
      captchaRes: await HttpService.client.getCaptcha(),
    });

    this.setState(
      create(draft => {
        if (draft.captchaRes.state === "success") {
          draft.form.captcha_uuid = draft.captchaRes.data.ok?.uuid;
        }
      }),
    );
  }

  get documentTitle(): string {
    const siteView = this.isoData.siteRes?.site_view;
    return `${signupTitleName(siteView)} - ${siteView?.site.name}`;
  }

  render() {
    htmlTags({
      head: this.props.head,
      title: this.documentTitle,
      context: this.context as RouterContext,
    });
    return (
      <div className="home-signup container-lg">
        <div className="row">
          <div className="col-12 col-lg-6 offset-lg-3">
            {this.registerForm()}
          </div>
        </div>
        <OAuthLogin oauth_providers={this.isoData.siteRes.oauth_providers} />
      </div>
    );
  }

  registerForm() {
    const siteView = this.isoData.siteRes?.site_view;

    return (
      <form
        className="was-validated"
        onSubmit={e => handleRegisterSubmit(this, e)}
      >
        <h1 className="h4 mb-4">{signupTitleName(siteView)}</h1>

        <div className="mb-3 row">
          <label
            className="col-sm-2 col-form-label"
            htmlFor="register-username"
          >
            {I18NextService.i18n.t("username")}
          </label>

          <div className="col-sm-10">
            <input
              type="text"
              id="register-username"
              className="form-control"
              value={this.state.form.username}
              onInput={e => handleRegisterUsernameChange(this, e)}
              required
              minLength={actorNameMinLength}
              maxLength={actorNameMaxLength}
              pattern={validActorRegexPattern}
              title={I18NextService.i18n.t("community_reqs")}
            />
          </div>
        </div>

        <div className="mb-3 row">
          <label className="col-sm-2 col-form-label" htmlFor="register-email">
            {I18NextService.i18n.t("email")}
          </label>
          <div className="col-sm-10">
            <input
              type="email"
              id="register-email"
              className="form-control"
              placeholder={
                siteView?.local_site.email_verification_required
                  ? I18NextService.i18n.t("required")
                  : I18NextService.i18n.t("optional")
              }
              value={this.state.form.email}
              autoComplete="email"
              onInput={e => handleRegisterEmailChange(this, e)}
              required={siteView?.local_site.email_verification_required}
              minLength={3}
            />
            {!siteView?.local_site.email_verification_required &&
              this.state.form.email &&
              !validEmail(this.state.form.email) && (
                <div className="mt-2 mb-0 alert alert-warning" role="alert">
                  <Icon icon="alert-triangle" classes="icon-inline me-2" />
                  {I18NextService.i18n.t("no_password_reset")}
                </div>
              )}
          </div>
        </div>
        <div className="mb-3">
          <PasswordInput
            id="register-password"
            value={this.state.form.password}
            onInput={e => handleRegisterPasswordChange(this, e)}
            showStrength
            label={I18NextService.i18n.t("password")}
            isNew
          />
        </div>
        <div className="mb-3">
          <PasswordInput
            id="register-verify-password"
            value={this.state.form.password_verify}
            onInput={e => handleRegisterPasswordVerifyChange(this, e)}
            label={I18NextService.i18n.t("verify_password")}
            isNew
          />
        </div>

        <RegistrationApplicationInput
          getSiteRes={this.isoData.siteRes}
          onAnswerChange={answer => handleAnswerChange(this, answer)}
        />
        {this.renderInviteTokenInput(siteView)}
        {this.renderCaptcha()}
        <RegistrationLegalInfo siteView={siteView} />
        <RegistrationCheckboxes
          form={this.state.form}
          onRegisterShowNsfwChange={e => handleRegisterShowNsfwChange(this, e)}
          onStayLoggedInChange={e => handleStayLoggedInChange(this, e)}
          onHoneyPotChange={e => handleHoneyPotChange(this, e)}
        />
        <div className="mb-3 row">
          <div className="col-sm-10">
            <button type="submit" className="btn btn-light border-light-subtle">
              {this.state.registerRes.state === "loading" ? (
                <Spinner />
              ) : (
                signupTitleName(siteView)
              )}
            </button>
          </div>
        </div>
      </form>
    );
  }

  renderCaptcha(): InfernoNode {
    return match(this.state.captchaRes)
      .with({ state: "empty" }, () => {})
      .with({ state: "failed" }, req => <ErrorComponent error={req.err} />)
      .with({ state: "loading" }, () => <Spinner large centered />)
      .with({ state: "success" }, res => (
        <div className="mb-3 row">
          <label className="col-sm-2" htmlFor="register-captcha">
            <span className="me-2">{I18NextService.i18n.t("enter_code")}</span>
            <button
              type="button"
              className="btn btn-light border-light-subtle"
              onClick={() => handleRegenCaptcha(this)}
              aria-label={I18NextService.i18n.t("captcha")}
            >
              <Icon icon="refresh-cw" classes="icon-refresh-cw" />
            </button>
          </label>
          {this.showCaptcha(res.data)}
          <div className="col-sm-6">
            <input
              type="text"
              className="form-control"
              id="register-captcha"
              value={this.state.form.captcha_answer}
              onInput={e => handleRegisterCaptchaAnswerChange(this, e)}
              required
            />
          </div>
        </div>
      ))
      .exhaustive();
  }

  renderInviteTokenInput(siteView?: SiteView) {
    const isRequireInvitation =
      siteView?.local_site.registration_mode === "require_invitation";
    const hasTokenInState = !!this.state.form.token;

    return isRequireInvitation || hasTokenInState ? (
      <div className="mb-3 row">
        <label
          className="col-sm-2 col-form-label"
          htmlFor="register-invite-token"
        >
          {I18NextService.i18n.t("invite_token")}
        </label>
        <div className="col-sm-10">
          <input
            type="text"
            id="register-invite-token"
            className="form-control font-monospace"
            value={this.state.form.token ?? ""}
            onInput={e => handleInviteTokenChange(this, e)}
            required={isRequireInvitation}
          />
        </div>
      </div>
    ) : undefined;
  }

  showCaptcha(res: GetCaptchaResponse) {
    const captchaRes = res?.ok;
    return captchaRes ? (
      <div className="col-sm-4">
        <>
          <img
            className="rounded-top img-fluid"
            src={captchaPngSrc(captchaRes)}
            style="border-bottom-right-radius: 0; border-bottom-left-radius: 0;"
            alt={I18NextService.i18n.t("captcha")}
          />
          {captchaRes.wav && (
            <button
              className="rounded-bottom btn btn-sm btn-light border-light-subtle d-block"
              style="border-top-right-radius: 0; border-top-left-radius: 0;"
              title={I18NextService.i18n.t("play_captcha_audio")}
              onClick={() => handleCaptchaPlay(this)}
              type="button"
              disabled={this.state.captchaPlaying}
            >
              <Icon icon="play" classes="icon-play" />
            </button>
          )}
        </>
      </div>
    ) : (
      <></>
    );
  }
}

async function handleRegisterSubmit(
  i: Signup,
  event: FormEvent<HTMLFormElement>,
) {
  event.preventDefault();
  const {
    show_nsfw,
    answer,
    captcha_answer,
    captcha_uuid,
    email,
    honeypot,
    password,
    password_verify,
    username,
    stay_logged_in,
  } = i.state.form;

  // normal registration
  if (username && password && password_verify) {
    i.setState({ registerRes: LOADING_REQUEST });

    const registerRes = await HttpService.client.register({
      username,
      password,
      password_verify,
      email,
      show_nsfw,
      captcha_uuid,
      captcha_answer,
      honeypot,
      answer,
      stay_logged_in,
      token: i.state.form.token,
    });

    match(registerRes)
      .with({ state: "failed" }, res => {
        toast(
          I18NextService.i18n.t(res.err.name as NoOptionI18nKeys),
          "danger",
        );
        i.setState({ registerRes: EMPTY_REQUEST });
      })
      .with({ state: "success" }, async res => {
        const data = res.data;
        // Only log them in if a jwt was set
        if (data.jwt) {
          UserService.Instance.login({ res: data });

          const myUserRes = await HttpService.client.getMyUser();

          if (myUserRes.state === "success") {
            removeLocalStorageMarkdown();

            updateMyUserInfo(myUserRes.data);
            refreshTheme();
            await I18NextService.reconfigure(
              window.navigator.languages,
              myUserRes.data.local_user_view.local_user.interface_language,
            );
          }

          i.props.history.replace("/communities");
        } else {
          if (data.verify_email_sent) {
            toast(I18NextService.i18n.t("verify_email_sent"));
          }
          if (data.registration_created) {
            toast(I18NextService.i18n.t("registration_application_sent"));
          }
          i.props.history.push("/");
        }
      });
  }
}

function handleRegisterUsernameChange(
  i: Signup,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.form.username = event.target.value.trim();
    }),
  );
}

function handleRegisterEmailChange(
  i: Signup,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.form.email = event.target.value;
      if (draft.form.email === "") {
        draft.form.email = undefined;
      }
    }),
  );
}

function handleRegisterPasswordChange(
  i: Signup,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.form.password = event.target.value;
    }),
  );
}

function handleRegisterPasswordVerifyChange(
  i: Signup,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.form.password_verify = event.target.value;
    }),
  );
}

function handleRegisterShowNsfwChange(i: Signup, checked: boolean) {
  i.setState(
    create(draft => {
      draft.form.show_nsfw = checked;
    }),
  );
}

function handleStayLoggedInChange(i: Signup, checked: boolean) {
  i.setState(
    create(draft => {
      draft.form.stay_logged_in = checked;
    }),
  );
}

function handleRegisterCaptchaAnswerChange(
  i: Signup,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.form.captcha_answer = event.target.value;
    }),
  );
}

function handleAnswerChange(i: Signup, val: string) {
  i.setState(
    create(draft => {
      draft.form.answer = val;
    }),
  );
}

function handleHoneyPotChange(i: Signup, value: string) {
  i.setState(
    create(draft => {
      draft.form.honeypot = value;
    }),
  );
}

function handleInviteTokenChange(
  i: Signup,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.form.token = event.target.value.trim();
    }),
  );
}

async function handleRegenCaptcha(i: Signup) {
  i.audio = undefined;
  i.setState({ captchaPlaying: false });
  await i.fetchCaptcha();
}

async function handleCaptchaPlay(i: Signup) {
  // This was a bad bug, it should only build the new audio on a new file.
  // Replays would stop prematurely if this was rebuilt every time.

  if (i.state.captchaRes.state === "success" && i.state.captchaRes.data.ok) {
    const captchaRes = i.state.captchaRes.data.ok;
    if (!i.audio) {
      const base64 = `data:audio/wav;base64,${captchaRes.wav}`;
      i.audio = new Audio(base64);
      await i.audio.play();

      i.setState({ captchaPlaying: true });

      i.audio.addEventListener("ended", () => {
        if (i.audio) {
          i.audio.currentTime = 0;
          i.setState({ captchaPlaying: false });
        }
      });
    }
  }
}

function captchaPngSrc(captcha: CaptchaResponse) {
  return `data:image/png;base64,${captcha.png}`;
}

export function signupTitleName(siteView?: SiteView): string {
  return I18NextService.i18n.t(
    siteView?.local_site.private_instance ? "apply_to_join" : "sign_up",
  );
}

function extractInviteToken(i: Signup) {
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token") ?? undefined;

  i.setState(
    create(draft => {
      if (token && i.state.form.token !== token) {
        draft.form.token = token;
      }
    }),
  );
}
