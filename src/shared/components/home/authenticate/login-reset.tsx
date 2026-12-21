import { setIsoData, WithHead } from "@utils/app";
import { capitalizeFirstLetter, validEmail } from "@utils/helpers";
import { Component, FormEvent, InfernoMouseEvent } from "inferno";
import { I18NextService } from "@services/I18NextService";
import { HttpService } from "@services/HttpService";
import { toast } from "@utils/app";
import { htmlTags } from "../../common/html-tags";
import { Spinner } from "../../common/icon";
import { simpleScrollMixin } from "../../mixins/scroll-mixin";
import { RouteComponentProps, RouterContext } from "inferno-router";
import { displayNameMinLength } from "@utils/config";
import { create } from "mutative";

interface State {
  form: {
    email: string;
    loading: boolean;
  };
}

type RouteProps = RouteComponentProps<Record<string, never>> & WithHead;

@simpleScrollMixin
export class LoginReset extends Component<RouteProps, State> {
  private isoData = setIsoData(this.context);

  state: State = {
    form: {
      email: "",
      loading: false,
    },
  };

  get documentTitle(): string {
    return `${capitalizeFirstLetter(
      I18NextService.i18n.t("forgot_password"),
    )} - ${this.isoData.siteRes?.site_view.site.name}`;
  }

  render() {
    htmlTags({
      head: this.props.head,
      title: this.documentTitle,
      context: this.context as RouterContext,
    });
    return (
      <div className="container-lg">
        <div className="col-12 col-lg-6 col-md-8 m-auto">
          {this.loginResetForm()}
        </div>
      </div>
    );
  }

  loginResetForm() {
    return (
      <form onSubmit={event => this.handlePasswordReset(this, event)}>
        <h1 className="h4 mb-4">
          {capitalizeFirstLetter(I18NextService.i18n.t("forgot_password"))}
        </h1>

        <div className="form-group row">
          <label className="col-form-label">
            {I18NextService.i18n.t("no_password_reset")}
          </label>
        </div>

        <div className="form-group row mt-2">
          <label
            className="col-sm-2 col-form-label"
            htmlFor="login-reset-email"
          >
            {I18NextService.i18n.t("email")}
          </label>

          <div className="col-sm-10">
            <input
              type="text"
              className="form-control"
              id="login-reset-email"
              value={this.state.form.email}
              onInput={event => this.handleEmailInputChange(this, event)}
              autoComplete="email"
              required
              minLength={displayNameMinLength}
            />
          </div>
        </div>

        <div className="form-group row mt-3">
          <div className="col-sm-10">
            <button
              type="button"
              onClick={event => this.handlePasswordReset(this, event)}
              className="btn btn-light border-light-subtle"
              disabled={
                !validEmail(this.state.form.email) || this.state.form.loading
              }
            >
              {this.state.form.loading ? (
                <Spinner />
              ) : (
                I18NextService.i18n.t("reset_password")
              )}
            </button>
          </div>
        </div>
      </form>
    );
  }

  handleEmailInputChange(i: LoginReset, event: FormEvent<HTMLInputElement>) {
    i.setState(
      create(draft => {
        draft.form.email = event.target.value.trim();
      }),
    );
  }

  async handlePasswordReset(
    i: LoginReset,
    event: InfernoMouseEvent<HTMLButtonElement> | FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const email = i.state.form.email;

    if (email && validEmail(email)) {
      i.setState(
        create(draft => {
          draft.form.loading = true;
        }),
      );

      const res = await HttpService.client.resetPassword({ email });

      if (res.state === "success") {
        toast(I18NextService.i18n.t("reset_password_mail_sent"));
        const context = i.context as RouterContext;
        context.router.history.push("/login");
      }

      i.setState(
        create(draft => {
          draft.form.loading = false;
        }),
      );
    }
  }
}
