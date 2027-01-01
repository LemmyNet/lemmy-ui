import { capitalizeFirstLetter, randomStr } from "@utils/helpers";
import { Component, FormEvent } from "inferno";
import { Prompt } from "inferno-router";
import {
  CommunityView,
  CommunityVisibility,
  CreateCommunity,
  EditCommunity,
  Language,
  LocalSite,
  MyUserInfo,
  VoteSettings,
} from "lemmy-js-client";
import { I18NextService } from "../../services";
import { Icon, Spinner } from "../common/icon";
import { ImageUploadForm } from "../common/image-upload-form";
import { LanguageSelect } from "../common/language-select";
import { MarkdownTextArea } from "../common/markdown-textarea";
import {
  actorNameMaxLength,
  actorNameMinLength,
  displayNameMaxLength,
  displayNameMinLength,
  validActorRegexPattern,
} from "@utils/config";
import { userNotLoggedInOrBanned } from "@utils/app";
import { CommunityVisibilityDropdown } from "@components/common/community-visibility-dropdown";
import { VoteSettingsDropdown } from "@components/common/vote-settings-dropdown";
import { Separator } from "@components/common/separators";
import { create } from "mutative";

interface CommunityFormProps {
  communityView?: CommunityView; // If a community is given, that means this is an edit
  allLanguages?: Language[];
  siteLanguages?: number[];
  communityLanguages?: number[];
  enableNsfw?: boolean;
  createOrEditLoading?: boolean;
  deleteLoading?: boolean;
  myUserInfo: MyUserInfo | undefined;
  imageUploadDisabled: boolean;
  localSite?: LocalSite;
  onCreate?: (form: CreateCommunity) => void;
  onEdit?: (form: EditCommunity) => void;
  onDelete?: (deleted: boolean) => void;
}

interface CommunityFormState {
  form: {
    name?: string;
    title?: string;
    summary?: string;
    sidebar?: string;
    icon?: string;
    banner?: string;
    nsfw?: boolean;
    posting_restricted_to_mods?: boolean;
    discussion_languages?: number[];
    visibility?: CommunityVisibility;
    post_upvotes?: VoteSettings;
    post_downvotes?: VoteSettings;
    comment_upvotes?: VoteSettings;
    comment_downvotes?: VoteSettings;
  };
  submitted: boolean;
}

export class CommunityForm extends Component<
  CommunityFormProps,
  CommunityFormState
> {
  private id = `community-form-${randomStr()}`;

  state: CommunityFormState = {
    form: this.initCommunityForm(),
    submitted: false,
  };

  initCommunityForm() {
    const cv = this.props.communityView;
    return cv
      ? {
          name: cv.community.name,
          title: cv.community.title,
          summary: cv.community.summary,
          sidebar: cv.community.sidebar,
          nsfw: cv.community.nsfw,
          icon: cv.community.icon,
          banner: cv.community.banner,
          posting_restricted_to_mods: cv.community.posting_restricted_to_mods,
          discussion_languages: this.props.communityLanguages,
          visibility: cv.community.visibility,
          post_upvotes: cv.community.post_upvotes,
          post_downvotes: cv.community.post_downvotes,
          comment_upvotes: cv.community.comment_upvotes,
          comment_downvotes: cv.community.comment_downvotes,
        }
      : {
          // Use the site defaults when creating a new community
          post_upvotes: this.props.localSite?.default_post_upvotes,
          post_downvotes: this.props.localSite?.default_post_downvotes,
          comment_upvotes: this.props.localSite?.default_comment_upvotes,
          comment_downvotes: this.props.localSite?.default_comment_downvotes,
        };
  }

  render() {
    const cv = this.props.communityView;

    return (
      <form
        className="community-form"
        onSubmit={e => handleCommunitySubmit(this, e)}
      >
        <Prompt
          message={I18NextService.i18n.t("block_leaving")}
          when={
            !cv &&
            (!this.props.createOrEditLoading || !this.props.deleteLoading) &&
            !!(this.state.form.name || this.state.form.title) &&
            !this.state.submitted
          }
        />
        {!cv && (
          <div className="mb-3 row">
            <label
              className="col-12 col-sm-2 col-form-label"
              htmlFor="community-name"
            >
              {I18NextService.i18n.t("name")}
              <span
                className="position-absolute pointer unselectable ms-2 text-muted hint--bottom"
                aria-label={I18NextService.i18n.t("name_explain")}
              >
                <Icon icon="help-circle" classes="icon-inline" />
              </span>
            </label>
            <div className="col-12 col-sm-10">
              <input
                type="text"
                id="community-name"
                className="form-control"
                value={this.state.form.name}
                onInput={e => handleCommunityNameChange(this, e)}
                required
                minLength={actorNameMinLength}
                maxLength={actorNameMaxLength}
                pattern={validActorRegexPattern}
                title={I18NextService.i18n.t("community_reqs")}
              />
            </div>
          </div>
        )}
        <div className="mb-3 row">
          <label
            className="col-12 col-sm-2 col-form-label"
            htmlFor="community-title"
          >
            {I18NextService.i18n.t("display_name")}
            <span
              className="position-absolute pointer unselectable ms-2 text-muted hint--bottom"
              aria-label={I18NextService.i18n.t("display_name_explain")}
            >
              <Icon icon="help-circle" classes="icon-inline" />
            </span>
          </label>
          <div className="col-12 col-sm-10">
            <input
              type="text"
              id="community-title"
              value={this.state.form.title}
              onInput={e => handleCommunityTitleChange(this, e)}
              className="form-control"
              minLength={displayNameMinLength}
              maxLength={displayNameMaxLength}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <label className="col-12 col-sm-2 col-form-label">
            {I18NextService.i18n.t("icon")}
          </label>
          <div className="col-12 col-sm-10">
            {/* TODO What is going on here, why are there two upload forms with different keys? */}
            {cv && (
              <ImageUploadForm
                uploadTitle={I18NextService.i18n.t("upload_icon")}
                imageSrc={this.state.form.icon}
                uploadKey="uploadCommunityIcon"
                removeKey="deleteCommunityIcon"
                communityId={cv.community.id}
                onImageChange={src => handleIconChange(this, src)}
                rounded
                disabled={userNotLoggedInOrBanned(this.props.myUserInfo)}
              />
            )}
            {!cv && (
              <ImageUploadForm
                uploadTitle={I18NextService.i18n.t("upload_icon")}
                imageSrc={this.state.form.icon}
                uploadKey="uploadImage"
                removeKey="deleteMedia"
                onImageChange={src => handleIconChange(this, src)}
                rounded
                disabled={userNotLoggedInOrBanned(this.props.myUserInfo)}
                noConfirmation
              />
            )}
          </div>
        </div>
        <div className="mb-3 row">
          <label className="col-12 col-sm-2 col-form-label">
            {I18NextService.i18n.t("banner")}
          </label>
          <div className="col-12 col-sm-10">
            {cv && (
              <ImageUploadForm
                uploadTitle={I18NextService.i18n.t("upload_banner")}
                imageSrc={this.state.form.banner}
                uploadKey="uploadCommunityBanner"
                removeKey="deleteCommunityBanner"
                communityId={cv.community.id}
                onImageChange={src => handleBannerChange(this, src)}
                disabled={userNotLoggedInOrBanned(this.props.myUserInfo)}
              />
            )}
            {!cv && (
              <ImageUploadForm
                uploadTitle={I18NextService.i18n.t("upload_banner")}
                imageSrc={this.state.form.banner}
                uploadKey="uploadImage"
                removeKey="deleteMedia"
                onImageChange={src => handleBannerChange(this, src)}
                disabled={userNotLoggedInOrBanned(this.props.myUserInfo)}
                noConfirmation
              />
            )}
          </div>
        </div>
        <div className="mb-3 row">
          <label
            className="col-12 col-sm-2 col-form-label"
            htmlFor="community-summary"
          >
            {I18NextService.i18n.t("summary")}
          </label>
          <div className="col-12 col-sm-10">
            <input
              type="text"
              className="form-control"
              id="community-summary"
              value={this.state.form.summary}
              onInput={e => handleCommunitySummaryChange(this, e)}
              maxLength={150}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <label className="col-12 col-sm-2 col-form-label" htmlFor={this.id}>
            {I18NextService.i18n.t("sidebar")}
          </label>
          <div className="col-12 col-sm-10">
            {cv?.community.visibility === "private" && (
              <div className="alert alert-warning text-bg-warning" role="alert">
                <div className="card-text">
                  {I18NextService.i18n.t("private_community_sidebar_warning")}
                </div>
              </div>
            )}
            <MarkdownTextArea
              typeAndId={{ type_: "community", id: cv?.community?.id }}
              initialContent={this.state.form.sidebar}
              placeholder={I18NextService.i18n.t("sidebar") ?? undefined}
              onContentChange={val => handleCommunitySidebarChange(this, val)}
              hideNavigationWarnings
              allLanguages={[]}
              siteLanguages={[]}
              myUserInfo={this.props.myUserInfo}
              imageUploadDisabled={this.props.imageUploadDisabled}
            />
          </div>
        </div>

        {this.props.enableNsfw && (
          <div className="mb-3 row">
            <legend className="col-form-label col-sm-2 pt-0">
              {I18NextService.i18n.t("nsfw")}
            </legend>
            <div className="col-10">
              <div className="form-check">
                <input
                  className="form-check-input position-static"
                  id="community-nsfw"
                  type="checkbox"
                  checked={this.state.form.nsfw}
                  onChange={e => handleCommunityNsfwChange(this, e)}
                />
              </div>
            </div>
          </div>
        )}
        <div className="mb-3 row align-items-center">
          <legend className="col-form-label col-sm-3">
            {I18NextService.i18n.t("community_visibility")}
          </legend>
          <div className="col-sm-9">
            <CommunityVisibilityDropdown
              currentOption={
                this.state.form.visibility ??
                cv?.community.visibility ??
                "public"
              }
              onSelect={val => handleCommunityVisibilityChange(this, val)}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <label
            className="col-form-label col-6 pt-0"
            htmlFor="community-only-mods-can-post"
          >
            {I18NextService.i18n.t("only_mods_can_post_in_community")}
          </label>
          <div className="col-6">
            <div className="form-check">
              <input
                className="form-check-input position-static"
                id="community-only-mods-can-post"
                type="checkbox"
                checked={this.state.form.posting_restricted_to_mods}
                onChange={e => handleCommunityPostingRestrictedToMods(this, e)}
              />
            </div>
          </div>
        </div>
        <details className="col-form-label mb-3">
          <summary>{I18NextService.i18n.t("language_plural")}</summary>
          <LanguageSelect
            allLanguages={this.props.allLanguages}
            siteLanguages={this.props.siteLanguages}
            showSite
            selectedLanguageIds={this.state.form.discussion_languages}
            multiple
            onChange={val => handleDiscussionLanguageChange(this, val)}
            myUserInfo={this.props.myUserInfo}
          />
        </details>
        <Separator />
        <h5 className="card-title mb-3">{I18NextService.i18n.t("voting")}</h5>
        <div className="mb-3 row align-items-center">
          {(
            [
              { kind: "post_upvotes", i18nKey: "post_upvotes" },
              { kind: "post_downvotes", i18nKey: "post_downvotes" },
              { kind: "comment_upvotes", i18nKey: "comment_upvotes" },
              { kind: "comment_downvotes", i18nKey: "comment_downvotes" },
            ] as const
          ).map(vote => (
            <>
              <label className="col-sm-3 col-form-label" htmlFor={vote.kind}>
                {I18NextService.i18n.t(vote.i18nKey)}
              </label>
              <div className="col-sm-9">
                <VoteSettingsDropdown
                  currentOption={this.state.form[vote.kind] ?? "all"}
                  onSelect={val =>
                    handleCommunityVoteModeChange(this, val, vote.kind)
                  }
                />
              </div>
            </>
          ))}
        </div>
        <div className="row">
          <div className="col-12">
            <button
              type="submit"
              className="btn btn-light border-light-subtle me-2"
              disabled={this.props.createOrEditLoading}
            >
              {this.props.createOrEditLoading ? (
                <Spinner />
              ) : cv ? (
                capitalizeFirstLetter(I18NextService.i18n.t("save"))
              ) : (
                capitalizeFirstLetter(I18NextService.i18n.t("create"))
              )}
            </button>
            {cv && (
              <button
                type="button"
                className={`me-2 hint--bottom btn btn-${
                  !cv.community.deleted ? "danger" : "success"
                }`}
                onClick={() => handleDelete(this, !cv.community.deleted)}
                aria-label={
                  !cv.community.deleted
                    ? I18NextService.i18n.t("delete")
                    : I18NextService.i18n.t("restore")
                }
              >
                {this.props.deleteLoading ? (
                  <Spinner />
                ) : (
                  I18NextService.i18n.t(
                    !cv.community.deleted ? "delete" : "restore",
                  )
                )}
              </button>
            )}
          </div>
        </div>
      </form>
    );
  }
}

function handleCommunitySubmit(
  i: CommunityForm,
  event: FormEvent<HTMLFormElement>,
) {
  event.preventDefault();
  i.setState({ submitted: true });
  const cForm = i.state.form;

  const cv = i.props.communityView;

  // If the community is given, its an edit
  if (cv) {
    i.props.onEdit?.({
      community_id: cv.community.id,
      title: cForm.title,
      summary: cForm.summary,
      sidebar: cForm.sidebar,
      nsfw: cForm.nsfw,
      posting_restricted_to_mods: cForm.posting_restricted_to_mods,
      discussion_languages: cForm.discussion_languages,
      visibility: cForm.visibility,
      post_upvotes: cForm.post_upvotes,
      post_downvotes: cForm.post_downvotes,
      comment_upvotes: cForm.comment_upvotes,
      comment_downvotes: cForm.comment_downvotes,
    });
  } else {
    if (cForm.name) {
      i.props.onCreate?.({
        name: cForm.name,
        title: cForm.title,
        summary: cForm.summary,
        sidebar: cForm.sidebar,
        nsfw: cForm.nsfw,
        posting_restricted_to_mods: cForm.posting_restricted_to_mods,
        discussion_languages: cForm.discussion_languages,
        visibility: cForm.visibility,
        post_upvotes: cForm.post_upvotes,
        post_downvotes: cForm.post_downvotes,
        comment_upvotes: cForm.comment_upvotes,
        comment_downvotes: cForm.comment_downvotes,
      });
    }
  }
}

function handleDelete(i: CommunityForm, deleted: boolean) {
  i.props.onDelete?.(deleted);
}

function handleCommunityNameChange(
  i: CommunityForm,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.form.name = event.target.value;
    }),
  );
}

function handleCommunityTitleChange(
  i: CommunityForm,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.form.title = event.target.value;
    }),
  );
}

function handleCommunitySummaryChange(
  i: CommunityForm,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.form.summary = event.target.value;
    }),
  );
}

function handleCommunitySidebarChange(i: CommunityForm, val: string) {
  i.setState(
    create(draft => {
      draft.form.sidebar = val;
    }),
  );
}

function handleCommunityNsfwChange(
  i: CommunityForm,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.form.nsfw = event.target.checked;
    }),
  );
}

function handleCommunityPostingRestrictedToMods(
  i: CommunityForm,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.form.posting_restricted_to_mods = event.target.checked;
    }),
  );
}

function handleCommunityVisibilityChange(
  i: CommunityForm,
  val: CommunityVisibility,
) {
  i.setState(
    create(draft => {
      draft.form.visibility = val;
    }),
  );
}

function handleCommunityVoteModeChange(
  i: CommunityForm,
  val: VoteSettings,
  voteKind: `${"post" | "comment"}_${"upvotes" | "downvotes"}`,
) {
  i.setState(
    create(draft => {
      draft.form[voteKind] = val;
    }),
  );
}

function handleIconChange(i: CommunityForm, url?: string) {
  i.setState(
    create(draft => {
      draft.form.icon = url;
    }),
  );
}

function handleBannerChange(i: CommunityForm, url?: string) {
  i.setState(
    create(draft => {
      draft.form.banner = url;
    }),
  );
}

function handleDiscussionLanguageChange(i: CommunityForm, val: number[]) {
  i.setState(
    create(draft => {
      draft.form.discussion_languages = val;
    }),
  );
}
