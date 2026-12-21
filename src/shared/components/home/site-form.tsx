import { capitalizeFirstLetter } from "@utils/helpers";
import { Component } from "inferno";
import { Prompt } from "inferno-router";
import {
  CommentSortType,
  CreateSite,
  EditSite,
  GetSiteResponse,
  ImageMode,
  ListingType,
  MultiCommunityId,
  MyUserInfo,
  PostListingMode,
  PostSortType,
  RegistrationMode,
  VoteSettings,
} from "lemmy-js-client";
import { I18NextService } from "../../services";
import { Icon, Spinner } from "../common/icon";
import { ImageUploadForm } from "../common/image-upload-form";
import { LanguageSelect } from "../common/language-select";
import { MarkdownTextArea } from "../common/markdown-textarea";
import UrlListTextarea from "../common/url-list-textarea";
import { FormEvent } from "inferno";
import { VoteSettingsDropdown } from "@components/common/vote-settings-dropdown";
import {
  CommentSortDropdown,
  PostSortDropdown,
} from "@components/common/sort-dropdown";
import {
  ALL_TIME_INTERVAL,
  Interval,
  intervalToSeconds,
  secondsToLargestInterval,
  TimeIntervalFilter,
} from "@components/common/time-interval-filter";
import { PostListingModeDropdown } from "@components/common/post-listing-mode-dropdown";
import { ListingTypeDropdown } from "@components/common/listing-type-dropdown";
import { RegistrationModeDropdown } from "@components/common/registration-mode-dropdown";
import { FilterChipCheckbox } from "@components/common/filter-chip-checkbox";
import { ThemeDropdown } from "@components/common/theme-dropdown";
import { MultiCommunitySelect } from "@components/multi-community/multi-community-select";
import {
  FilterChipDropdown,
  FilterOption,
} from "@components/common/filter-chip-dropdown";
import { Separator } from "@components/common/separators";
import {
  actorNameMaxLength,
  actorNameMinLength,
  displayNameMinLength,
  validActorRegexPattern,
} from "@utils/config";
import { create } from "mutative";

interface SiteFormProps {
  showLocal?: boolean;
  themeList?: string[];
  siteRes: GetSiteResponse;
  loading: boolean;
  myUserInfo: MyUserInfo | undefined;
  onCreate?: (form: CreateSite) => void;
  onEdit?: (form: EditSite) => void;
}

interface SiteFormState {
  siteForm: EditSite;
  submitted: boolean;
  icon?: string;
  banner?: string;
}

const IMAGE_MODE_OPTIONS: FilterOption<ImageMode>[] = [
  { value: "none", i18n: "none" },
  {
    value: "store_link_previews",
    i18n: "store_link_previews",
  },
  {
    value: "proxy_all_images",
    i18n: "proxy_all_images",
  },
];

export class SiteForm extends Component<SiteFormProps, SiteFormState> {
  state: SiteFormState = {
    siteForm: this.initSiteForm(),
    submitted: false,
  };

  initSiteForm(): EditSite {
    const site = this.props.siteRes?.site_view.site;
    const ls = this.props.siteRes?.site_view.local_site;

    return {
      name: site?.name,
      summary: site?.summary,
      sidebar: site?.sidebar,
      registration_mode: ls?.registration_mode,
      max_invites_per_user_allowed: ls?.max_invites_per_user_allowed,
      oauth_registration: ls?.oauth_registration,
      community_creation_admin_only: ls?.community_creation_admin_only,
      default_post_upvotes: ls?.default_post_upvotes,
      default_post_downvotes: ls?.default_post_downvotes,
      default_comment_upvotes: ls?.default_comment_upvotes,
      default_comment_downvotes: ls?.default_comment_downvotes,
      email_verification_required: ls?.email_verification_required,
      application_question: ls?.application_question,
      private_instance: ls?.private_instance,
      default_theme: ls?.default_theme,
      default_post_listing_type: ls?.default_post_listing_type,
      default_post_listing_mode: ls?.default_post_listing_mode,
      legal_information: ls?.legal_information,
      application_email_admins: ls?.application_email_admins,
      reports_email_admins: ls?.reports_email_admins,
      discussion_languages: this.props.siteRes?.discussion_languages,
      slur_filter_regex: ls?.slur_filter_regex,
      federation_enabled: ls?.federation_enabled,
      blocked_urls: this.props.siteRes?.blocked_urls.map(u => u.url),
      content_warning: this.props.siteRes?.site_view.site.content_warning,
      email_notifications_disabled: ls?.email_notifications_disabled,
      default_items_per_page: ls?.default_items_per_page,
      default_comment_sort_type: ls?.default_comment_sort_type,
      default_post_sort_type: ls?.default_post_sort_type,
      default_post_time_range_seconds: ls?.default_post_time_range_seconds,
      suggested_multi_community_id: ls?.suggested_multi_community_id,
      nsfw_content_disallowed: ls?.nsfw_content_disallowed,
      federation_signed_fetch: ls?.federation_signed_fetch,
      image_mode: ls?.image_mode,
      image_proxy_bypass_domains: ls?.image_proxy_bypass_domains,
      image_upload_timeout_seconds: ls?.image_upload_timeout_seconds,
      image_max_thumbnail_size: ls?.image_max_thumbnail_size,
      image_max_avatar_size: ls?.image_max_avatar_size,
      image_max_banner_size: ls?.image_max_banner_size,
      image_max_upload_size: ls?.image_max_upload_size,
      image_allow_video_uploads: ls?.image_allow_video_uploads,
      image_upload_disabled: ls?.image_upload_disabled,
    };
  }

  constructor(props: SiteFormProps, context: object) {
    super(props, context);

    const { icon, banner } = this.props.siteRes.site_view.site;

    this.state = {
      ...this.state,
      icon,
      banner,
    };
  }

  render() {
    const siteSetup = this.props.siteRes?.site_view.local_site.site_setup;
    const imageUploadDisabled =
      this.props.siteRes.site_view.local_site.image_upload_disabled;
    return (
      <form className="site-form" onSubmit={e => handleSubmit(this, e)}>
        <Prompt
          message={I18NextService.i18n.t("block_leaving")}
          when={
            !this.props.loading &&
            !siteSetup &&
            !!(
              this.state.siteForm.name ||
              this.state.siteForm.sidebar ||
              this.state.siteForm.application_question ||
              this.state.siteForm.summary
            ) &&
            !this.state.submitted
          }
        />
        <h5 className="card-title mb-3">
          {siteSetup
            ? capitalizeFirstLetter(I18NextService.i18n.t("edit_your_site"))
            : capitalizeFirstLetter(I18NextService.i18n.t("setup_your_site"))}
        </h5>
        <div className="mb-3 row">
          <label className="col-12 col-form-label" htmlFor="create-site-name">
            {I18NextService.i18n.t("name")}
          </label>
          <div className="col-12">
            <input
              type="text"
              id="create-site-name"
              className="form-control"
              value={this.state.siteForm.name}
              onInput={e => handleSiteNameChange(this, e)}
              required
              minLength={actorNameMinLength}
              maxLength={actorNameMaxLength}
              pattern={validActorRegexPattern}
            />
          </div>
        </div>
        <div className="row mb-3">
          <label className="col-sm-2 col-form-label">
            {I18NextService.i18n.t("icon")}
          </label>
          <div className="col-sm-10">
            <ImageUploadForm
              uploadTitle={I18NextService.i18n.t("upload_icon")}
              uploadKey="uploadSiteIcon"
              removeKey="deleteSiteIcon"
              imageSrc={this.state.icon}
              onImageChange={url => handleIconChange(this, url)}
              rounded
              disabled={!this.props.myUserInfo}
            />
          </div>
        </div>
        <div className="row mb-3">
          <label className="col-sm-2 col-form-label">
            {I18NextService.i18n.t("banner")}
          </label>
          <div className="col-sm-10">
            <ImageUploadForm
              uploadTitle={I18NextService.i18n.t("upload_banner")}
              uploadKey="uploadSiteBanner"
              removeKey="deleteSiteBanner"
              imageSrc={this.state.banner}
              onImageChange={url => handleBannerChange(this, url)}
              disabled={!this.props.myUserInfo}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <label className="col-12 col-form-label" htmlFor="site-summary">
            {I18NextService.i18n.t("summary")}
          </label>
          <div className="col-12">
            <input
              type="text"
              className="form-control"
              id="site-summary"
              value={this.state.siteForm.summary}
              onInput={e => handleSiteSummaryChange(this, e)}
              maxLength={150}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <label className="col-12 col-form-label">
            {I18NextService.i18n.t("sidebar")}
          </label>
          <div className="col-12">
            <MarkdownTextArea
              typeAndId={{ type_: "site_sidebar" }}
              initialContent={this.state.siteForm.sidebar}
              onContentChange={val => handleSiteSidebarChange(this, val)}
              hideNavigationWarnings
              allLanguages={[]}
              siteLanguages={[]}
              myUserInfo={this.props.myUserInfo}
              imageUploadDisabled={imageUploadDisabled}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <label className="col-12 col-form-label">
            {I18NextService.i18n.t("legal_information")}
          </label>
          <div className="col-12">
            <MarkdownTextArea
              typeAndId={{ type_: "site_legal" }}
              initialContent={this.state.siteForm.legal_information}
              onContentChange={val => handleSiteLegalInfoChange(this, val)}
              hideNavigationWarnings
              allLanguages={[]}
              siteLanguages={[]}
              myUserInfo={this.props.myUserInfo}
              imageUploadDisabled={imageUploadDisabled}
            />
          </div>
        </div>
        <div className="mb-3 row align-items-center">
          <label className="col-sm-3 col-form-label">
            {I18NextService.i18n.t("suggested_multi_community")}
          </label>
          <div className="col-sm-9">
            <MultiCommunitySelect
              value={this.state.siteForm.suggested_multi_community_id}
              onSelect={val => handleSelectSuggestedMultiComm(this, val)}
            />
          </div>
        </div>
        <Separator />
        <h5 className="card-title mb-3">{I18NextService.i18n.t("content")}</h5>
        <div className="mb-3 row">
          <div className="col-12">
            <FilterChipCheckbox
              option={"community_creation_admin_only"}
              isChecked={
                this.state.siteForm.community_creation_admin_only ?? false
              }
              onCheck={val => handleSiteCommunityCreationAdminOnly(this, val)}
            />
          </div>
        </div>
        <div className="col-12">
          <FilterChipCheckbox
            option={"private_instance"}
            isChecked={this.state.siteForm.private_instance ?? false}
            onCheck={val => handleSitePrivateInstance(this, val)}
            description="private_instance_description"
          />
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"disallow_nsfw_content"}
              isChecked={this.state.siteForm.nsfw_content_disallowed ?? false}
              onCheck={val => handleSiteEnableNsfwChange(this, val)}
            />
          </div>
        </div>
        {!this.state.siteForm.nsfw_content_disallowed && (
          <div className="mb-3 row">
            <div className="col">
              <div className="alert small alert-info" role="alert">
                <Icon icon="info" classes="icon-inline me-2" />
                {I18NextService.i18n.t("content_warning_setting_blurb")}
              </div>
              <label className="col-12 col-form-label">
                {I18NextService.i18n.t("content_warning")}
              </label>
              <div className="col-12">
                <MarkdownTextArea
                  typeAndId={{ type_: "site_content_warning" }}
                  initialContent={this.state.siteForm.content_warning}
                  onContentChange={val =>
                    handleSiteContentWarningChange(this, val)
                  }
                  hideNavigationWarnings
                  allLanguages={[]}
                  siteLanguages={[]}
                  myUserInfo={this.props.myUserInfo}
                  imageUploadDisabled={imageUploadDisabled}
                />
              </div>
            </div>
          </div>
        )}
        <details className="col-form-label mb-3">
          <summary>{I18NextService.i18n.t("language_plural")}</summary>
          <LanguageSelect
            allLanguages={this.props.siteRes?.all_languages}
            siteLanguages={this.props.siteRes?.discussion_languages}
            selectedLanguageIds={this.state.siteForm.discussion_languages}
            multiple
            onChange={val => handleDiscussionLanguageChange(this, val)}
            showAll
            myUserInfo={this.props.myUserInfo}
          />
        </details>
        <div className="mb-3 row">
          <label
            className="col-12 col-form-label"
            htmlFor="create-site-slur-filter-regex"
          >
            {I18NextService.i18n.t("slur_filter_regex")}
          </label>
          <div className="col-12">
            <input
              type="text"
              id="create-site-slur-filter-regex"
              placeholder="(word1|word2)"
              className="form-control"
              value={this.state.siteForm.slur_filter_regex}
              onInput={e => handleSiteSlurFilterRegex(this, e)}
              minLength={displayNameMinLength}
            />
          </div>
        </div>
        <UrlListTextarea
          urls={this.state.siteForm.blocked_urls ?? []}
          onUpdate={urls => handleBlockedUrlsUpdate(this, urls)}
        />
        <Separator />
        <h5 className="card-title mb-3">{I18NextService.i18n.t("voting")}</h5>
        <div className="mb-3 row align-items-center">
          {(
            [
              { kind: "default_post_upvotes", i18nKey: "default_post_upvotes" },
              {
                kind: "default_post_downvotes",
                i18nKey: "default_post_downvotes",
              },
              {
                kind: "default_comment_upvotes",
                i18nKey: "default_comment_upvotes",
              },
              {
                kind: "default_comment_downvotes",
                i18nKey: "default_comment_downvotes",
              },
            ] as const
          ).map(vote => (
            <>
              <label className="col-sm-3 col-form-label" htmlFor={vote.kind}>
                {I18NextService.i18n.t(vote.i18nKey)}
              </label>
              <div className="col-sm-9">
                <VoteSettingsDropdown
                  currentOption={this.state.siteForm[vote.kind] ?? "all"}
                  onSelect={val =>
                    handleSiteVoteModeChange(this, val, vote.kind)
                  }
                />
              </div>
            </>
          ))}
        </div>
        <Separator />
        <h5 className="card-title mb-3">
          {I18NextService.i18n.t("registration")}
        </h5>
        <div className="mb-3 row">
          <div className="col-12">
            <RegistrationModeDropdown
              currentOption={
                this.state.siteForm.registration_mode ?? "require_application"
              }
              onSelect={val => handleSiteRegistrationModeChange(this, val)}
            />
          </div>
        </div>
        {this.state.siteForm.registration_mode === "require_application" && (
          <div className="mb-3 row">
            <label className="col-12 col-form-label">
              {I18NextService.i18n.t("application_questionnaire")}
            </label>
            <div className="col-12">
              <MarkdownTextArea
                typeAndId={{
                  type_: "site_application_question",
                }}
                initialContent={this.state.siteForm.application_question}
                onContentChange={val =>
                  handleSiteApplicationQuestionChange(this, val)
                }
                hideNavigationWarnings
                allLanguages={[]}
                siteLanguages={[]}
                myUserInfo={this.props.myUserInfo}
                imageUploadDisabled={imageUploadDisabled}
              />
            </div>
          </div>
        )}
        {this.state.siteForm.registration_mode === "require_invitation" && (
          <div className="mb-3 row">
            <label
              className="col-sm-4 col-form-label"
              htmlFor="max-invites-per-user"
            >
              {I18NextService.i18n.t("max_invites_per_user_allowed")}
            </label>
            <div className="col-sm-8">
              <input
                type="number"
                id="max-invites-per-user"
                className="form-control"
                min={0}
                value={this.state.siteForm.max_invites_per_user_allowed ?? 0}
                onInput={e =>
                  handleMaxInvitesPerUserChange(this, e.target.value)
                }
              />
              <small className="form-text text-body-secondary">
                {I18NextService.i18n.t("max_invites_per_user_allowed_help")}
              </small>
            </div>
          </div>
        )}
        <div className="mb-3 row">
          <div className="col-12">
            <FilterChipCheckbox
              option={"require_email_verification"}
              isChecked={
                this.state.siteForm.email_verification_required ?? false
              }
              onCheck={val => handleSiteRequireEmailVerification(this, val)}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <div className="col-12">
            <FilterChipCheckbox
              option={"oauth_registration"}
              isChecked={this.state.siteForm.oauth_registration ?? false}
              onCheck={val => handleSiteOauthRegistration(this, val)}
            />
          </div>
        </div>
        <Separator />
        <h5 className="card-title mb-3">
          {I18NextService.i18n.t("look_and_feel")}
        </h5>
        <div className="mb-3 row align-items-center">
          <label className="col-sm-3 col-form-label">
            {I18NextService.i18n.t("default_theme")}
          </label>
          <div className="col-sm-9">
            <ThemeDropdown
              currentOption={this.state.siteForm.default_theme ?? "litely"}
              themeList={this.props.themeList ?? []}
              includeInstanceDefaults={false}
              onSelect={val => handleSiteDefaultTheme(this, val)}
            />
          </div>
        </div>
        <div className="mb-3 row align-items-center">
          <label className="col-sm-3 col-form-label">
            {I18NextService.i18n.t("listing_mode")}
          </label>
          <div className="col-sm-9">
            <PostListingModeDropdown
              currentOption={
                this.state.siteForm.default_post_listing_mode ?? "list"
              }
              onSelect={val => handlePostListingModeChange(this, val)}
              showLabel={false}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <FilterChipDropdown
            label="image_mode"
            allOptions={IMAGE_MODE_OPTIONS}
            currentOption={
              this.state.siteForm.image_mode && {
                value: this.state.siteForm.image_mode,
                i18n: this.state.siteForm.image_mode,
              }
            }
            onSelect={choice => handleChangeImageMode(this, choice)}
          />
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"image_allow_video_uploads"}
              isChecked={this.state.siteForm.image_allow_video_uploads ?? false}
              onCheck={val => handleImageAllowVideoUploads(this, val)}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"image_upload_disabled"}
              isChecked={this.state.siteForm.image_upload_disabled ?? false}
              onCheck={val => handleImageUploadsDisabled(this, val)}
            />
          </div>
        </div>
        {!this.state.siteForm.image_upload_disabled && (
          <>
            <div className="mb-3 row">
              <label
                className="col-12 col-form-label"
                htmlFor="image_proxy_bypass_domains"
              >
                {I18NextService.i18n.t("image_proxy_bypass_domains")}
              </label>
              <div className="col-12">
                <input
                  type="text"
                  id="image_proxy_bypass_domains"
                  placeholder="example.com,sample.org"
                  className="form-control"
                  value={this.state.siteForm.image_proxy_bypass_domains}
                  onInput={e => handleImageProxyBypassDomains(this, e)}
                  minLength={displayNameMinLength}
                />
              </div>
            </div>
            <div className="mb-3 row">
              <label
                className="col-12 col-form-label"
                htmlFor="image_upload_timeout_seconds"
              >
                {I18NextService.i18n.t("image_upload_timeout_seconds")}
              </label>
              <div className="col-12">
                <input
                  type="number"
                  id="image_upload_timeout_seconds"
                  className="form-control"
                  value={this.state.siteForm.image_upload_timeout_seconds}
                  onInput={e => handleImageUploadTimeout(this, e)}
                  min="0"
                />
              </div>
            </div>
            <div className="mb-3 row">
              <label
                className="col-12 col-form-label"
                htmlFor="image_max_thumbnail_size"
              >
                {I18NextService.i18n.t("image_max_thumbnail_size")}
              </label>
              <div className="col-12">
                <input
                  type="number"
                  id="image_max_thumbnail_size"
                  className="form-control"
                  value={this.state.siteForm.image_max_thumbnail_size}
                  onInput={e => handleImageMaxThumbnailSize(this, e)}
                  min="0"
                />
              </div>
            </div>
            <div className="mb-3 row">
              <label
                className="col-12 col-form-label"
                htmlFor="image_max_avatar_size"
              >
                {I18NextService.i18n.t("image_max_avatar_size")}
              </label>
              <div className="col-12">
                <input
                  type="number"
                  id="image_max_avatar_size"
                  className="form-control"
                  value={this.state.siteForm.image_max_avatar_size}
                  onInput={e => handleImageMaxAvatarSize(this, e)}
                  min="0"
                />
              </div>
            </div>
            <div className="mb-3 row">
              <label
                className="col-12 col-form-label"
                htmlFor="image_max_banner_size"
              >
                {I18NextService.i18n.t("image_max_banner_size")}
              </label>
              <div className="col-12">
                <input
                  type="number"
                  id="image_max_banner_size"
                  className="form-control"
                  value={this.state.siteForm.image_max_banner_size}
                  onInput={e => handleImageMaxBannerSize(this, e)}
                  min="0"
                />
              </div>
            </div>
            <div className="mb-3 row">
              <label
                className="col-12 col-form-label"
                htmlFor="image_max_upload_size"
              >
                {I18NextService.i18n.t("image_max_upload_size")}
              </label>
              <div className="col-12">
                <input
                  type="number"
                  id="image_max_upload_size"
                  className="form-control"
                  value={this.state.siteForm.image_max_upload_size}
                  onInput={e => handleImageMaxUploadSize(this, e)}
                  min="0"
                />
              </div>
            </div>
          </>
        )}
        <Separator />
        <h5 className="card-title mb-3">
          {I18NextService.i18n.t("sorting_and_filtering")}
        </h5>
        {this.props.showLocal && (
          <div className="mb-3 row align-items-center">
            <label className="col-sm-3 col-form-label">
              {I18NextService.i18n.t("listing_type")}
            </label>
            <div className="col-sm-9">
              <ListingTypeDropdown
                currentOption={
                  this.state.siteForm.default_post_listing_type ?? "local"
                }
                showLocal
                showSubscribed={false}
                showSuggested
                showLabel={false}
                myUserInfo={this.props.myUserInfo}
                onSelect={val => handleDefaultPostListingTypeChange(this, val)}
              />
            </div>
          </div>
        )}
        <div className="mb-3 row align-items-center">
          <label className="col-sm-3 col-form-label">
            {I18NextService.i18n.t("post_sort_type")}
          </label>
          <div className="col-sm-9">
            <PostSortDropdown
              currentOption={
                this.state.siteForm.default_post_sort_type ?? "active"
              }
              onSelect={val => handlePostSortTypeChange(this, val)}
              showLabel={false}
            />
          </div>
        </div>
        <div className="mb-3 row align-items-center">
          <label className="col-sm-3 col-form-label">
            {I18NextService.i18n.t("comment_sort_type")}
          </label>
          <div className="col-sm-9">
            <CommentSortDropdown
              currentOption={
                this.state.siteForm.default_comment_sort_type ?? "hot"
              }
              onSelect={val => handleCommentSortTypeChange(this, val)}
              showLabel={false}
            />
          </div>
        </div>
        <div className="mb-3 row align-items-center">
          <label className="col-sm-3 col-form-label">
            {I18NextService.i18n.t("post_time_range")}
          </label>
          <div className="col-sm-9">
            <TimeIntervalFilter
              interval={
                secondsToLargestInterval(
                  this.state.siteForm.default_post_time_range_seconds,
                ) ?? ALL_TIME_INTERVAL
              }
              onChange={interval => handlePostTimeRangeChange(this, interval)}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <label
            className="col-12 col-form-label"
            htmlFor="default-items-per-page"
          >
            {I18NextService.i18n.t("posts_per_page")}
          </label>
          <div className="col-12">
            <input
              id="items-per-page"
              type="number"
              className="form-control"
              value={this.state.siteForm.default_items_per_page}
              onInput={e => handleDefaultItemsPerPageChange(this, e)}
              min={1}
              max={50}
            />
          </div>
        </div>
        <Separator />
        <h5 className="card-title mb-3">
          {I18NextService.i18n.t("notifications")}
        </h5>
        <div className="mb-3 row">
          <div className="col-12">
            <FilterChipCheckbox
              option={"disable_email_notifications"}
              isChecked={
                this.state.siteForm.email_notifications_disabled ?? false
              }
              onCheck={val => handleSiteDisableEmailNotifications(this, val)}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <div className="col-12">
            <FilterChipCheckbox
              option={"application_email_admins"}
              isChecked={this.state.siteForm.application_email_admins ?? false}
              onCheck={val => handleSiteApplicationEmailAdmins(this, val)}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <div className="col-12">
            <FilterChipCheckbox
              option={"reports_email_admins"}
              isChecked={this.state.siteForm.reports_email_admins ?? false}
              onCheck={val => handleSiteReportsEmailAdmins(this, val)}
            />
          </div>
        </div>
        <Separator />
        <h5 className="card-title mb-3">
          {I18NextService.i18n.t("federation")}
        </h5>
        <div className="mb-3 row">
          <div className="col-12">
            <FilterChipCheckbox
              option={"federation_enabled"}
              isChecked={this.state.siteForm.federation_enabled ?? false}
              onCheck={val => handleSiteFederationEnabled(this, val)}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"federation_signed_fetch"}
              isChecked={this.state.siteForm.federation_signed_fetch ?? false}
              onCheck={val => handleFederationSignedFetch(this, val)}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <div className="col-12">
            <button
              type="submit"
              className="btn btn-light border-light-subtle me-2"
              disabled={this.props.loading}
            >
              {this.props.loading ? (
                <Spinner />
              ) : siteSetup ? (
                capitalizeFirstLetter(I18NextService.i18n.t("save"))
              ) : (
                capitalizeFirstLetter(I18NextService.i18n.t("create"))
              )}
            </button>
          </div>
        </div>
      </form>
    );
  }
}

function handleSubmit(i: SiteForm, event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  i.setState({ submitted: true });

  const stateSiteForm = i.state.siteForm;

  if (i.props.siteRes?.site_view.local_site.site_setup) {
    const form = stateSiteForm;
    i.props.onEdit?.(form);
  } else {
    const form: CreateSite = {
      name: stateSiteForm.name ?? "My site",
      summary: stateSiteForm.summary,
      sidebar: stateSiteForm.sidebar,
      community_creation_admin_only:
        stateSiteForm.community_creation_admin_only,
      default_post_upvotes: stateSiteForm.default_post_upvotes,
      default_post_downvotes: stateSiteForm.default_post_downvotes,
      default_comment_upvotes: stateSiteForm.default_comment_upvotes,
      default_comment_downvotes: stateSiteForm.default_comment_downvotes,
      nsfw_content_disallowed: stateSiteForm.nsfw_content_disallowed,
      application_question: stateSiteForm.application_question,
      registration_mode: stateSiteForm.registration_mode,
      max_invites_per_user_allowed: stateSiteForm.max_invites_per_user_allowed,
      oauth_registration: stateSiteForm.oauth_registration,
      email_verification_required: stateSiteForm.email_verification_required,
      private_instance: stateSiteForm.private_instance,
      default_theme: stateSiteForm.default_theme,
      default_post_listing_type: stateSiteForm.default_post_listing_type,
      application_email_admins: stateSiteForm.application_email_admins,
      legal_information: stateSiteForm.legal_information,
      slur_filter_regex: stateSiteForm.slur_filter_regex,
      rate_limit_message_max_requests:
        stateSiteForm.rate_limit_message_max_requests,
      rate_limit_message_interval_seconds:
        stateSiteForm.rate_limit_message_interval_seconds,
      rate_limit_post_max_requests: stateSiteForm.rate_limit_post_max_requests,
      rate_limit_post_interval_seconds:
        stateSiteForm.rate_limit_post_interval_seconds,
      rate_limit_register_max_requests:
        stateSiteForm.rate_limit_register_max_requests,
      rate_limit_register_interval_seconds:
        stateSiteForm.rate_limit_register_interval_seconds,
      rate_limit_image_max_requests:
        stateSiteForm.rate_limit_image_max_requests,
      rate_limit_image_interval_seconds:
        stateSiteForm.rate_limit_image_interval_seconds,
      rate_limit_comment_max_requests:
        stateSiteForm.rate_limit_comment_max_requests,
      rate_limit_comment_interval_seconds:
        stateSiteForm.rate_limit_comment_interval_seconds,
      rate_limit_search_max_requests:
        stateSiteForm.rate_limit_search_max_requests,
      rate_limit_search_interval_seconds:
        stateSiteForm.rate_limit_search_interval_seconds,
      rate_limit_import_user_settings_max_requests:
        stateSiteForm.rate_limit_import_user_settings_max_requests,
      rate_limit_import_user_settings_interval_seconds:
        stateSiteForm.rate_limit_import_user_settings_interval_seconds,
      federation_enabled: stateSiteForm.federation_enabled,
      discussion_languages: stateSiteForm.discussion_languages,
      federation_signed_fetch: stateSiteForm.federation_signed_fetch,
      image_mode: stateSiteForm.image_mode,
      image_proxy_bypass_domains: stateSiteForm.image_proxy_bypass_domains,
      image_upload_timeout_seconds: stateSiteForm.image_upload_timeout_seconds,
      image_max_thumbnail_size: stateSiteForm.image_max_thumbnail_size,
      image_max_avatar_size: stateSiteForm.image_max_avatar_size,
      image_max_banner_size: stateSiteForm.image_max_banner_size,
      image_max_upload_size: stateSiteForm.image_max_upload_size,
      image_allow_video_uploads: stateSiteForm.image_allow_video_uploads,
      image_upload_disabled: stateSiteForm.image_upload_disabled,
    };
    i.props.onCreate?.(form);
  }
}

function handleSiteNameChange(i: SiteForm, event: FormEvent<HTMLInputElement>) {
  i.setState(
    create(draft => {
      draft.siteForm.name = event.target.value;
    }),
  );
}

function handleSiteSidebarChange(i: SiteForm, val: string) {
  i.setState(
    create(draft => {
      draft.siteForm.sidebar = val;
    }),
  );
}

function handleSiteLegalInfoChange(i: SiteForm, val: string) {
  i.setState(
    create(draft => {
      draft.siteForm.legal_information = val;
    }),
  );
}

function handleDefaultItemsPerPageChange(
  i: SiteForm,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.siteForm.default_items_per_page = Number(event.target.value);
    }),
  );
}

function handleSiteApplicationQuestionChange(i: SiteForm, val: string) {
  i.setState(
    create(draft => {
      draft.siteForm.application_question = val;
    }),
  );
}

function handleSiteSummaryChange(
  i: SiteForm,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.siteForm.summary = event.target.value;
    }),
  );
}

function handleSiteEnableNsfwChange(i: SiteForm, val: boolean) {
  i.setState(
    create(draft => {
      draft.siteForm.nsfw_content_disallowed = val;
      if (val) {
        draft.siteForm.content_warning = "";
      }
    }),
  );
}

function handleMaxInvitesPerUserChange(i: SiteForm, val: string) {
  i.setState(
    create(draft => {
      draft.siteForm.max_invites_per_user_allowed = Number(val) || 0;
    }),
  );
}

function handleSiteRegistrationModeChange(i: SiteForm, val: RegistrationMode) {
  i.setState(
    create(draft => {
      draft.siteForm.registration_mode = val;
    }),
  );
}

function handleSiteOauthRegistration(i: SiteForm, val: boolean) {
  i.setState(
    create(draft => {
      draft.siteForm.oauth_registration = val;
    }),
  );
}

function handleSiteCommunityCreationAdminOnly(i: SiteForm, val: boolean) {
  i.setState(
    create(draft => {
      draft.siteForm.community_creation_admin_only = val;
    }),
  );
}

function handleSiteVoteModeChange(
  i: SiteForm,
  val: VoteSettings,
  voteKind: `default_${"post" | "comment"}_${"upvotes" | "downvotes"}`,
) {
  i.setState(
    create(draft => {
      draft.siteForm[voteKind] = val;
    }),
  );
}

function handleSiteRequireEmailVerification(i: SiteForm, val: boolean) {
  i.setState(
    create(draft => {
      draft.siteForm.email_verification_required = val;
    }),
  );
}

function handleSiteApplicationEmailAdmins(i: SiteForm, val: boolean) {
  i.setState(
    create(draft => {
      draft.siteForm.application_email_admins = val;
    }),
  );
}

function handleSiteDisableEmailNotifications(i: SiteForm, val: boolean) {
  i.setState(
    create(draft => {
      draft.siteForm.email_notifications_disabled = val;
    }),
  );
}

function handleSiteReportsEmailAdmins(i: SiteForm, val: boolean) {
  i.setState(
    create(draft => {
      draft.siteForm.reports_email_admins = val;
    }),
  );
}

function handleSitePrivateInstance(i: SiteForm, val: boolean) {
  i.setState(
    create(draft => {
      draft.siteForm.private_instance = val;
    }),
  );
}

function handleSiteDefaultTheme(i: SiteForm, val: string) {
  i.setState(
    create(draft => {
      draft.siteForm.default_theme = val;
    }),
  );
}

function handleIconChange(i: SiteForm, url?: string) {
  i.setState({ icon: url });
}

function handleBannerChange(i: SiteForm, url?: string) {
  i.setState({ banner: url });
}

function handleSiteSlurFilterRegex(
  i: SiteForm,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.siteForm.slur_filter_regex = event.target.value;
    }),
  );
}

function handleSiteFederationEnabled(i: SiteForm, val: boolean) {
  i.setState(
    create(draft => {
      draft.siteForm.federation_enabled = val;
    }),
  );
}

function handleDiscussionLanguageChange(i: SiteForm, val: number[]) {
  i.setState(
    create(draft => {
      draft.siteForm.discussion_languages = val;
    }),
  );
}

function handleDefaultPostListingTypeChange(i: SiteForm, val: ListingType) {
  i.setState(
    create(draft => {
      draft.siteForm.default_post_listing_type = val;
    }),
  );
}

function handleCommentSortTypeChange(i: SiteForm, val: CommentSortType) {
  i.setState(
    create(draft => {
      draft.siteForm.default_comment_sort_type = val;
    }),
  );
}

function handlePostSortTypeChange(i: SiteForm, val: PostSortType) {
  i.setState(
    create(draft => {
      draft.siteForm.default_post_sort_type = val;
    }),
  );
}

function handlePostListingModeChange(i: SiteForm, val: PostListingMode) {
  i.setState(
    create(draft => {
      draft.siteForm.default_post_listing_mode = val;
    }),
  );
}

function handlePostTimeRangeChange(i: SiteForm, val: Interval) {
  i.setState(
    create(draft => {
      draft.siteForm.default_post_time_range_seconds = intervalToSeconds(val);
    }),
  );
}

function handleBlockedUrlsUpdate(i: SiteForm, newBlockedUrls: string[]) {
  i.setState(
    create(draft => {
      draft.siteForm.blocked_urls = newBlockedUrls;
    }),
  );
}

function handleSiteContentWarningChange(i: SiteForm, val: string) {
  i.setState(
    create(draft => {
      draft.siteForm.content_warning = val;
    }),
  );
}

function handleSelectSuggestedMultiComm(
  i: SiteForm,
  suggested: MultiCommunityId,
) {
  i.setState(
    create(draft => {
      draft.siteForm.suggested_multi_community_id = suggested;
    }),
  );
}

function handleChangeImageMode(i: SiteForm, image_mode: ImageMode) {
  i.setState(
    create(draft => {
      draft.siteForm.image_mode = image_mode;
    }),
  );
}

function handleImageProxyBypassDomains(
  i: SiteForm,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.siteForm.image_proxy_bypass_domains = event.target.value;
    }),
  );
}

function handleImageUploadTimeout(
  i: SiteForm,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.siteForm.image_upload_timeout_seconds = Number(event.target.value);
    }),
  );
}

function handleImageMaxThumbnailSize(
  i: SiteForm,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.siteForm.image_max_thumbnail_size = Number(event.target.value);
    }),
  );
}

function handleImageMaxAvatarSize(
  i: SiteForm,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.siteForm.image_max_avatar_size = Number(event.target.value);
    }),
  );
}

function handleImageMaxBannerSize(
  i: SiteForm,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.siteForm.image_max_banner_size = Number(event.target.value);
    }),
  );
}

function handleImageMaxUploadSize(
  i: SiteForm,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.siteForm.image_max_upload_size = Number(event.target.value);
    }),
  );
}

function handleImageAllowVideoUploads(i: SiteForm, value: boolean) {
  i.setState(
    create(draft => {
      draft.siteForm.image_allow_video_uploads = value;
    }),
  );
}

function handleImageUploadsDisabled(i: SiteForm, value: boolean) {
  i.setState(
    create(draft => {
      draft.siteForm.image_upload_disabled = value;
    }),
  );
}

function handleFederationSignedFetch(i: SiteForm, value: boolean) {
  i.setState(
    create(draft => {
      draft.siteForm.federation_signed_fetch = value;
    }),
  );
}
