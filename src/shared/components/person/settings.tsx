import {
  communityToChoice,
  searchCommunities,
  fetchThemeList,
  searchUsers,
  instanceToChoice,
  myAuth,
  personToChoice,
  setIsoData,
  showLocal,
  updateCommunityBlock,
  updateInstanceCommunitiesBlock,
  updateInstancePersonsBlock,
  updateMyUserInfo,
  updatePersonBlock,
  userNotLoggedInOrBanned,
  WithHead,
} from "@utils/app";
import { capitalizeFirstLetter, debounce } from "@utils/helpers";
import { Choice, RouteDataResponse } from "@utils/types";
import classNames from "classnames";
import { Component, createRef, FormEvent } from "inferno";
import {
  CommunityResponse,
  PersonResponse,
  CommentSortType,
  Community,
  GenerateTotpSecretResponse,
  PagedResponse,
  FederatedInstanceView,
  GetSiteResponse,
  Instance,
  LemmyHttp,
  ListingType,
  LoginResponse,
  Person,
  PostListingMode,
  PostSortType,
  SaveUserSettings,
  SuccessResponse,
  EditTotpResponse,
  VoteShow,
  InstanceId,
  PersonId,
  CommunityId,
  MyUserInfo,
  UserSettingsBackup,
  LowBandwidthMode,
} from "lemmy-js-client";
import {
  matrixUrl,
  fetchLimit,
  relTags,
  displayNameMinLength,
  displayNameMaxLength,
} from "@utils/config";
import { FirstLoadService, UserService } from "../../services";
import {
  EMPTY_REQUEST,
  HttpService,
  LOADING_REQUEST,
  RequestState,
  wrapClient,
} from "../../services/HttpService";
import { I18NextService } from "../../services/I18NextService";
import { toast } from "@utils/app";
import { htmlTags } from "../common/html-tags";
import { Icon, Spinner } from "../common/icon";
import { ImageUploadForm } from "../common/image-upload-form";
import { LanguageSelect } from "../common/language-select";
import {
  MarkdownTextArea,
  removeLocalStorageMarkdown,
} from "../common/markdown-textarea";
import PasswordInput from "../common/password-input";
import { PostSortDropdown, CommentSortDropdown } from "../common/sort-dropdown";
import Tabs from "../common/tabs";
import { CommunityLink } from "../community/community-link";
import { PersonListing } from "./person-listing";
import { Invites } from "./invites";
import { InitialFetchRequest } from "@utils/types";
import TotpModal from "../common/modal/totp-modal";
import { LoadingEllipses } from "../common/loading-ellipses";
import {
  isBrowser,
  masonryUpdate,
  refreshTheme,
  setThemeOverride,
  snapToTop,
} from "../../utils/browser";
import { getHttpBaseInternal } from "../../utils/env";
import { IRoutePropsWithFetch } from "@utils/routes";
import { RouteComponentProps, RouterContext } from "inferno-router";
import { simpleScrollMixin } from "../mixins/scroll-mixin";
import {
  ALL_TIME_INTERVAL,
  Interval,
  intervalToSeconds,
  secondsToLargestInterval,
  TimeIntervalFilter,
} from "@components/common/time-interval-filter";
import BlockingKeywordsTextArea from "@components/common/blocking-keywords-textarea";
import { NoOptionI18nKeys } from "i18next";
import { PostListingModeDropdown } from "@components/common/post-listing-mode-dropdown";
import { ListingTypeDropdown } from "@components/common/listing-type-dropdown";
import { VoteShowDropdown } from "@components/common/vote-show-dropdown";
import { InterfaceLanguageDropdown } from "@components/common/interface-language-dropdown";
import { ThemeDropdown } from "@components/common/theme-dropdown";
import { FilterChipCheckbox } from "@components/common/filter-chip-checkbox";
import { FilterChipSelect } from "@components/common/filter-chip-select";
import { LowBandwidthModeDropdown } from "@components/common/low-bandwidth-mode-dropdown";
import { create } from "mutative";

type SettingsData = RouteDataResponse<{
  instancesRes: PagedResponse<FederatedInstanceView>;
}>;

interface SettingsState {
  saveRes: RequestState<SuccessResponse>;
  changePasswordRes: RequestState<LoginResponse>;
  changeEmailRes: RequestState<SuccessResponse>;
  deleteAccountRes: RequestState<SuccessResponse>;
  instancesRes: RequestState<PagedResponse<FederatedInstanceView>>;
  generateTotpRes: RequestState<GenerateTotpSecretResponse>;
  editTotpRes: RequestState<EditTotpResponse>;
  // TODO redo these forms
  saveUserSettingsForm: SaveUserSettings;
  changePasswordForm: {
    new_password?: string;
    new_password_verify?: string;
    old_password?: string;
    totp_2fa_token?: string;
  };
  changeEmailForm: {
    email?: string;
    old_password?: string;
    totp_2fa_token?: string;
  };
  editTotpForm: {
    old_password?: string;
  };
  deleteAccountForm: {
    delete_content?: boolean;
    password?: string;
    totp_2fa_token?: string;
  };
  personBlocks: Person[];
  communityBlocks: Community[];
  instanceCommunitiesBlocks: Instance[];
  instancePersonsBlocks: Instance[];
  currentTab: string;
  themeList: string[];
  deleteAccountShowConfirm: boolean;
  siteRes: GetSiteResponse;
  searchCommunityLoading: boolean;
  searchCommunityOptions: Choice[];
  searchPersonLoading: boolean;
  searchPersonOptions: Choice[];
  searchInstanceOptions: Choice[];
  isIsomorphic: boolean;
  show2faModal: boolean;
  importSettingsRes: RequestState<unknown>;
  exportSettingsRes: RequestState<unknown>;
  settingsFile?: File;
  avatar?: string;
  banner?: string;
}

type FilterType = "user" | "community" | "instance";

const Filter = ({
  filterType,
  options,
  onChange,
  onSearch,
}: {
  filterType: FilterType;
  options: Choice[];
  onSearch: (text: string) => void;
  onChange: (choices: Choice[]) => void;
  loading?: boolean;
}) => (
  <div className="mb-3 row">
    <label
      className="col-md-4 col-form-label"
      htmlFor={`block-${filterType}-filter`}
    >
      {I18NextService.i18n.t(`block_${filterType}`)}
    </label>
    <div className="col-md-8">
      <FilterChipSelect
        multiple={false}
        showSingleDeselect={false}
        allOptions={options}
        selectedOptions={[]}
        onSearch={onSearch}
        onSelect={onChange}
      />
    </div>
  </div>
);

type SettingsRouteProps = RouteComponentProps<Record<string, never>> &
  Record<string, never> &
  WithHead;
export type SettingsFetchConfig = IRoutePropsWithFetch<
  SettingsData,
  Record<string, never>,
  Record<string, never>
>;

@simpleScrollMixin
export class Settings extends Component<SettingsRouteProps, SettingsState> {
  private isoData = setIsoData<SettingsData>(this.context);
  exportSettingsLink = createRef<HTMLAnchorElement>();

  state: SettingsState = {
    saveRes: EMPTY_REQUEST,
    deleteAccountRes: EMPTY_REQUEST,
    changePasswordRes: EMPTY_REQUEST,
    changeEmailRes: EMPTY_REQUEST,
    instancesRes: EMPTY_REQUEST,
    saveUserSettingsForm: {},
    changePasswordForm: {},
    changeEmailForm: {},
    editTotpForm: {},
    deleteAccountShowConfirm: false,
    deleteAccountForm: {},
    personBlocks: [],
    communityBlocks: [],
    instanceCommunitiesBlocks: [],
    instancePersonsBlocks: [],
    currentTab: "settings",
    siteRes: this.isoData.siteRes,
    themeList: [],
    searchCommunityLoading: false,
    searchCommunityOptions: [],
    searchPersonLoading: false,
    searchPersonOptions: [],
    searchInstanceOptions: [],
    isIsomorphic: false,
    generateTotpRes: EMPTY_REQUEST,
    editTotpRes: EMPTY_REQUEST,
    show2faModal: false,
    importSettingsRes: EMPTY_REQUEST,
    exportSettingsRes: EMPTY_REQUEST,
  };

  constructor(props: SettingsRouteProps, context: object) {
    super(props, context);

    const mui = this.isoData.myUserInfo;
    if (mui) {
      const {
        local_user: {
          show_nsfw,
          blur_nsfw,
          theme,
          default_post_sort_type,
          default_comment_sort_type,
          default_post_time_range_seconds,
          default_listing_type,
          post_listing_mode,
          default_items_per_page,
          interface_language,
          show_avatars,
          show_media,
          show_bot_accounts,
          show_read_posts,
          send_notifications_to_email,
          open_links_in_new_tab,
          private_messages_enabled,
          auto_mark_fetched_posts_as_read,
          show_score,
          show_upvotes,
          show_downvotes,
          show_upvote_percentage,
          show_person_votes,
          animated_images_enabled,
          hide_posts_with_media,
          collapse_bot_comments,
        },
        person: {
          avatar,
          banner,
          display_name,
          bot_account,
          bio,
          matrix_user_id,
        },
      } = mui.local_user_view;

      this.state = {
        ...this.state,
        personBlocks: mui.person_blocks,
        communityBlocks: mui.community_blocks,
        instanceCommunitiesBlocks: mui.instance_communities_blocks,
        instancePersonsBlocks: mui.instance_persons_blocks,
        saveUserSettingsForm: {
          ...this.state.saveUserSettingsForm,
          show_nsfw,
          blur_nsfw,
          theme: theme ?? "browser",
          default_post_sort_type,
          default_comment_sort_type,
          default_post_time_range_seconds,
          default_listing_type,
          post_listing_mode,
          default_items_per_page,
          interface_language,
          discussion_languages: mui.discussion_languages,
          display_name,
          show_avatars,
          show_media,
          bot_account,
          show_bot_accounts,
          show_score,
          show_upvotes,
          show_downvotes,
          show_upvote_percentage,
          show_person_votes,
          show_read_posts,
          bio,
          send_notifications_to_email,
          matrix_user_id,
          open_links_in_new_tab,
          private_messages_enabled,
          auto_mark_fetched_posts_as_read,
          blocking_keywords: mui.keyword_blocks,
          animated_images_enabled,
          hide_posts_with_media,
          collapse_bot_comments,
        },
        avatar,
        banner,
      };
    }

    // Only fetch the data if coming from another route
    if (FirstLoadService.isFirstLoad) {
      const { instancesRes } = this.isoData.routeData;

      this.state = {
        ...this.state,
        instancesRes,
        isIsomorphic: true,
      };
    }
  }

  async componentWillMount() {
    if (isBrowser()) {
      this.setState({ themeList: await fetchThemeList() });

      if (!this.state.isIsomorphic) {
        this.setState({
          instancesRes: LOADING_REQUEST,
        });

        this.setState({
          instancesRes: await HttpService.client.getFederatedInstances({
            kind: "linked",
          }),
        });
      }
    }
  }

  async componentWillUnmount() {
    // In case `interface_language` change wasn't saved.
    await I18NextService.reconfigure(
      window.navigator.languages,
      this.isoData.myUserInfo?.local_user_view.local_user.interface_language,
    );
    setThemeOverride(undefined);
  }

  static fetchInitialData = async ({
    headers,
  }: InitialFetchRequest): Promise<SettingsData> => {
    const client = wrapClient(
      new LemmyHttp(getHttpBaseInternal(), { headers }),
    );
    return {
      instancesRes: await client.getFederatedInstances({ kind: "linked" }),
    };
  };

  get documentTitle(): string {
    return I18NextService.i18n.t("settings");
  }

  render() {
    htmlTags({
      head: this.props.head,
      title: this.documentTitle,
      context: this.context as RouterContext,
      description: this.documentTitle,
      image: this.state.avatar,
    });

    /* eslint-disable jsx-a11y/anchor-has-content, jsx-a11y/anchor-is-valid */
    return (
      <div className="person-settings container-lg">
        <a
          ref={this.exportSettingsLink}
          download={`${I18NextService.i18n.t("export_file_name")}_${new Date()
            .toISOString()
            .replace(/:|-/g, "")}.json`}
          className="d-none"
          href="javascript:void(0)"
          aria-hidden="true"
        />
        <Tabs
          tabs={[
            {
              key: "settings",
              label: I18NextService.i18n.t("settings"),
              getNode: s => this.userSettings(s),
            },
            {
              key: "blocks",
              label: I18NextService.i18n.t("blocks"),
              getNode: s => this.blockCards(s),
            },
            {
              key: "authentication",
              label: I18NextService.i18n.t("authentication"),
              getNode: s => this.authentication(s),
            },
            {
              key: "import_export",
              label: I18NextService.i18n.t("import_export"),
              getNode: s => this.importExport(s),
            },
            ...(this.isoData.siteRes.site_view.local_site.registration_mode ===
            "require_invitation"
              ? [
                  {
                    key: "invites",
                    label: I18NextService.i18n.t("invites"),
                    getNode: (s: boolean) => this.invitesTab(s),
                  },
                ]
              : []),
          ]}
        />
      </div>
    );
    /* eslint-enable jsx-a11y/anchor-has-content, jsx-a11y/anchor-is-valid */
  }

  userSettings(isSelected: boolean) {
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    masonryUpdate("settings-grid");

    return (
      <div
        className={classNames("tab-pane show", {
          active: isSelected,
        })}
        role="tabpanel"
        id="settings-tab-pane"
      >
        {!userNotLoggedInOrBanned(this.isoData.myUserInfo) &&
          this.saveUserSettingsHtmlForm()}
      </div>
    );
  }

  blockCards(isSelected: boolean) {
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    masonryUpdate("blocks-grid");

    return (
      !userNotLoggedInOrBanned(this.isoData.myUserInfo) && (
        <div
          className={classNames("tab-pane", {
            active: isSelected,
          })}
          role="tabpanel"
          id="blocks-tab-pane"
        >
          <div className="row blocks-grid">
            <div className="col-12 col-md-6">
              <div className="card mb-3">
                <div className="card-body">{this.blockUserCard()}</div>
              </div>
            </div>
            <div className="col-12 col-md-6">
              <div className="card mb-3">
                <div className="card-body">{this.blockCommunityCard()}</div>
              </div>
            </div>
            <div className="col-12 col-md-6">
              <div className="card mb-3">
                <div className="card-body">
                  {this.blockInstanceCommunitiesCard()}
                </div>
              </div>
            </div>
            <div className="col-12 col-md-6">
              <div className="card mb-3">
                <div className="card-body">
                  {this.blockInstancePersonsCard()}
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    );
  }

  authentication(isSelected: boolean) {
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    masonryUpdate("authentication-grid");

    return (
      !userNotLoggedInOrBanned(this.isoData.myUserInfo) && (
        <div
          className={classNames("tab-pane", {
            active: isSelected,
          })}
          role="tabpanel"
          id="authentication-tab-pane"
        >
          <div className="row authentication-grid">
            <div className="col-12 col-md-6">
              <div className="card mb-3">
                <div className="card-body">{this.changePasswordHtmlForm()}</div>
              </div>
            </div>
            <div className="col-12 col-md-6">
              <div className="card mb-3">
                <div className="card-body">{this.changeEmailHtmlForm()}</div>
              </div>
            </div>
            <div className="col-12 col-md-6">
              <div className="card mb-3">
                <div className="card-body">{this.totpSection()}</div>
              </div>
            </div>
            <div className="col-12 col-md-6">
              <div className="card mb-3">
                <div className="card-body">{this.deleteAccountForm()}</div>
              </div>
            </div>
          </div>
        </div>
      )
    );
  }

  importExport(isSelected: boolean) {
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    masonryUpdate("import-export-grid");

    return (
      !userNotLoggedInOrBanned(this.isoData.myUserInfo) && (
        <div
          className={classNames("tab-pane", {
            active: isSelected,
          })}
          role="tabpanel"
          id="import-export-tab-pane"
        >
          <div className="row mb-3">
            <h6>
              {I18NextService.i18n.t("import_export_section_description")}
            </h6>
          </div>
          <div className="row import-export-grid">
            <div className="col-12 col-md-6">
              <div className="card mb-3">
                <div className="card-body">{this.importForm()}</div>
              </div>
            </div>
            <div className="col-12 col-md-6">
              <div className="card mb-3">
                <div className="card-body">{this.exportForm()}</div>
              </div>
            </div>
          </div>
        </div>
      )
    );
  }

  invitesTab(isSelected: boolean) {
    if (userNotLoggedInOrBanned(this.isoData.myUserInfo)) {
      return null;
    }
    return (
      <div
        className={classNames("tab-pane", {
          active: isSelected,
        })}
        role="tabpanel"
        id="invites-tab-pane"
      >
        <div className="row">
          <div className="col-12">
            <Invites siteRes={this.isoData.siteRes} />
          </div>
        </div>
      </div>
    );
  }

  changePasswordHtmlForm() {
    const totpEnabled =
      this.isoData.myUserInfo?.local_user_view.local_user.totp_2fa_enabled ??
      false;

    return (
      <>
        <h5 className="card-title">
          {I18NextService.i18n.t("change_password")}
        </h5>
        <form onSubmit={e => handleChangePasswordSubmit(this, e)}>
          <div className="mb-3">
            <PasswordInput
              id="new-password"
              value={this.state.changePasswordForm.new_password}
              onInput={e => handleNewPasswordChange(this, e)}
              showStrength
              label={I18NextService.i18n.t("new_password")}
              isNew
            />
          </div>
          <div className="mb-3">
            <PasswordInput
              id="verify-new-password"
              value={this.state.changePasswordForm.new_password_verify}
              onInput={e => handleNewPasswordVerifyChange(this, e)}
              label={I18NextService.i18n.t("verify_password")}
              isNew
            />
          </div>
          <div className="mb-3">
            <PasswordInput
              id="user-old-password"
              value={this.state.changePasswordForm.old_password}
              onInput={e => handleOldPasswordChange(this, e)}
              label={I18NextService.i18n.t("old_password")}
              required={false}
            />
          </div>
          {totpEnabled && (
            <div className="mb-3 row">
              <label
                className="col-sm-2 col-form-label col-form-label-sm"
                htmlFor="change-password-totp"
              >
                {I18NextService.i18n.t("enter_totp_code")}
              </label>
              <div className="col-sm-10">
                <input
                  id="change-password-totp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  className="form-control form-control-sm"
                  value={this.state.changePasswordForm.totp_2fa_token ?? ""}
                  onInput={e => handleChangePasswordTotpChange(this, e)}
                />
              </div>
            </div>
          )}
          <div className="input-group mb-3">
            <button type="submit" className="btn btn-light border-light-subtle">
              {this.state.changePasswordRes.state === "loading" ? (
                <Spinner />
              ) : (
                capitalizeFirstLetter(I18NextService.i18n.t("save"))
              )}
            </button>
          </div>
        </form>
      </>
    );
  }

  changeEmailHtmlForm() {
    const currentEmail =
      this.isoData.myUserInfo?.local_user_view.local_user.email;
    const totpEnabled =
      this.isoData.myUserInfo?.local_user_view.local_user.totp_2fa_enabled ??
      false;
    const emailVerificationRequired =
      this.state.siteRes.site_view.local_site.email_verification_required;

    return (
      <>
        <h5 className="card-title">{I18NextService.i18n.t("change_email")}</h5>
        {currentEmail && <p className="small text-muted">{currentEmail}</p>}
        <form onSubmit={e => handleChangeEmailSubmit(this, e)}>
          <div className="mb-3 row">
            <label
              className="col-sm-2 col-form-label col-form-label-sm"
              htmlFor="change-email"
            >
              {I18NextService.i18n.t("new_email")}
            </label>
            <div className="col-sm-10">
              <input
                id="change-email"
                type="email"
                className="form-control form-control-sm"
                placeholder={
                  emailVerificationRequired
                    ? undefined
                    : I18NextService.i18n.t("optional")
                }
                value={this.state.changeEmailForm.email ?? ""}
                autoComplete="email"
                onInput={e => handleChangeEmailEmailChange(this, e)}
                required={emailVerificationRequired}
              />
            </div>
          </div>
          <div className="mb-3">
            <PasswordInput
              id="change-email-old-password"
              value={this.state.changeEmailForm.old_password}
              onInput={e => handleChangeEmailOldPasswordChange(this, e)}
              label={I18NextService.i18n.t("password")}
              required={false}
            />
          </div>
          {totpEnabled && (
            <div className="mb-3 row">
              <label
                className="col-sm-2 col-form-label col-form-label-sm"
                htmlFor="change-email-totp"
              >
                {I18NextService.i18n.t("enter_totp_code")}
              </label>
              <div className="col-sm-10">
                <input
                  id="change-email-totp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  className="form-control form-control-sm"
                  value={this.state.changeEmailForm.totp_2fa_token ?? ""}
                  onInput={e => handleChangeEmailTotpChange(this, e)}
                />
              </div>
            </div>
          )}
          <div className="input-group mb-3">
            <button type="submit" className="btn btn-light border-light-subtle">
              {this.state.changeEmailRes.state === "loading" ? (
                <Spinner />
              ) : (
                capitalizeFirstLetter(I18NextService.i18n.t("save"))
              )}
            </button>
          </div>
        </form>
      </>
    );
  }

  blockUserCard() {
    const { searchPersonLoading, searchPersonOptions } = this.state;

    return (
      <div>
        <Filter
          filterType="user"
          loading={searchPersonLoading}
          onChange={choices => handleBlockPerson(this, choices)}
          onSearch={text => handlePersonSearch(this, text)}
          options={searchPersonOptions}
        />
        {this.blockedUsersList()}
      </div>
    );
  }

  blockedUsersList() {
    return (
      <>
        <h5 className="card-title">{I18NextService.i18n.t("blocked_users")}</h5>
        <ul className="list-unstyled mb-0">
          {this.state.personBlocks.map(p => (
            <li key={p.id}>
              <PersonListing
                person={p}
                myUserInfo={this.isoData.myUserInfo}
                banned={false}
                muted={false}
              />
              <button
                className="btn btn-sm hint--bottom"
                onClick={() => handleUnblockPerson(this, p.id)}
                aria-label={I18NextService.i18n.t("unblock_user")}
              >
                <Icon icon="x" classes="icon-inline" />
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  }

  blockCommunityCard() {
    const { searchCommunityLoading, searchCommunityOptions } = this.state;

    return (
      <div>
        <Filter
          filterType="community"
          loading={searchCommunityLoading}
          onChange={choices => handleBlockCommunity(this, choices)}
          onSearch={text => handleCommunitySearch(this, text)}
          options={searchCommunityOptions}
        />
        {this.blockedCommunitiesList()}
      </div>
    );
  }

  blockedCommunitiesList() {
    return (
      <>
        <h5 className="card-title">
          {I18NextService.i18n.t("blocked_communities")}
        </h5>
        <ul className="list-unstyled mb-0">
          {this.state.communityBlocks.map(c => (
            <li key={c.id}>
              <CommunityLink
                community={c}
                myUserInfo={this.isoData.myUserInfo}
                muted={false}
              />
              <button
                className="btn btn-sm hint--bottom"
                onClick={() => handleUnblockCommunity(this, c.id)}
                aria-label={I18NextService.i18n.t("unblock_community")}
              >
                <Icon icon="x" classes="icon-inline" />
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  }

  blockInstanceCommunitiesCard() {
    const { searchInstanceOptions } = this.state;

    return (
      <div>
        <Filter
          filterType="instance"
          onChange={choices => handleBlockInstanceCommunities(this, choices)}
          onSearch={text => handleInstanceSearch(this, text)}
          options={searchInstanceOptions}
        />
        {this.blockedInstanceCommunitiesList()}
      </div>
    );
  }

  blockInstancePersonsCard() {
    const { searchInstanceOptions } = this.state;

    return (
      <div>
        <Filter
          filterType="instance"
          onChange={choices => handleBlockInstancePersons(this, choices)}
          onSearch={text => handleInstanceSearch(this, text)}
          options={searchInstanceOptions}
        />
        {this.blockedInstancePersonsList()}
      </div>
    );
  }

  blockedInstanceCommunitiesList() {
    const blocks = this.state.instanceCommunitiesBlocks;
    return (
      <>
        <h6 className="card-subtitle">
          {I18NextService.i18n.t(
            "blocked_all_communities_from_these_instances",
          )}
        </h6>
        <ul className="list-unstyled mb-0">
          {blocks.map(i => (
            <li key={i.id}>
              {i.domain}
              <button
                className="btn btn-sm hint--bottom"
                onClick={() => handleUnblockInstanceCommunities(this, i.id)}
                aria-label={I18NextService.i18n.t("unblock_instance")}
              >
                <Icon icon="x" classes="icon-inline" />
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  }

  blockedInstancePersonsList() {
    const blocks = this.state.instancePersonsBlocks;
    return (
      <>
        <h6 className="card-subtitle">
          {I18NextService.i18n.t("blocked_all_users_from_these_instances")}
        </h6>
        <ul className="list-unstyled mb-0">
          {blocks.map(i => (
            <li key={i.id}>
              {i.domain}
              <button
                className="btn btn-sm hint--bottom"
                onClick={() => handleUnblockInstancePersons(this, i.id)}
                aria-label={I18NextService.i18n.t("unblock_instance")}
              >
                <Icon icon="x" classes="icon-inline" />
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  }

  exportForm() {
    return (
      <>
        <h5 className="card-title">{I18NextService.i18n.t("export")}</h5>
        <button
          className="btn btn-light border-light-subtle mb-4"
          onClick={() => handleExportSettings(this)}
          type="button"
        >
          {this.state.exportSettingsRes.state === "loading" ? (
            <>
              {I18NextService.i18n.t("exporting")}
              <LoadingEllipses />
            </>
          ) : (
            I18NextService.i18n.t("export")
          )}
        </button>
      </>
    );
  }

  importForm() {
    return (
      <>
        <h5 className="card-title">{I18NextService.i18n.t("import")}</h5>
        <input
          type="file"
          accept="application/json"
          className="form-control"
          aria-label="Import settings file input"
          onChange={e => handleImportFileChange(this, e)}
        />
        <button
          className="btn btn-light border-light-subtle mt-3"
          onClick={() => handleImportSettings(this)}
          type="button"
          disabled={!this.state.settingsFile}
        >
          {this.state.importSettingsRes.state === "loading" ? (
            <>
              {I18NextService.i18n.t("importing")}
              <LoadingEllipses />
            </>
          ) : (
            I18NextService.i18n.t("import")
          )}
        </button>
      </>
    );
  }

  profileCard() {
    const siteRes = this.state.siteRes;
    const myUserInfo = this.isoData.myUserInfo;
    const imageUploadDisabled =
      siteRes.site_view.local_site.image_upload_disabled;

    return (
      <>
        <h5 className="card-title">{I18NextService.i18n.t("profile")}</h5>
        <div className="mb-3 row">
          <label className="col-sm-3 col-form-label" htmlFor="display-name">
            {I18NextService.i18n.t("display_name")}
          </label>
          <div className="col-sm-9">
            <input
              id="display-name"
              type="text"
              className="form-control"
              placeholder={I18NextService.i18n.t("optional")}
              value={this.state.saveUserSettingsForm.display_name}
              onInput={e => handleDisplayNameChange(this, e)}
              pattern="^(?!@)(.+)$"
              minLength={displayNameMinLength}
              maxLength={displayNameMaxLength}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <label className="col-sm-3 col-form-label" htmlFor="user-bio">
            {I18NextService.i18n.t("bio")}
          </label>
          <div className="col-sm-9">
            <MarkdownTextArea
              typeAndId={{
                type_: "local_user_bio",
                id: myUserInfo?.local_user_view.local_user.id,
              }}
              initialContent={this.state.saveUserSettingsForm.bio}
              onContentChange={val => handleBioChange(this, val)}
              maxLength={1000}
              hideNavigationWarnings
              allLanguages={siteRes.all_languages}
              siteLanguages={siteRes.discussion_languages}
              myUserInfo={myUserInfo}
              imageUploadDisabled={imageUploadDisabled}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <label className="col-sm-3 col-form-label" htmlFor="matrix-user-id">
            <a href={matrixUrl} rel={relTags}>
              {I18NextService.i18n.t("matrix_user_id")}
            </a>
          </label>
          <div className="col-sm-9">
            <input
              id="matrix-user-id"
              type="text"
              className="form-control"
              placeholder="@user:example.com"
              value={this.state.saveUserSettingsForm.matrix_user_id}
              onInput={e => handleMatrixUserIdChange(this, e)}
              pattern="^@[A-Za-z0-9\x21-\x39\x3B-\x7F]+:[A-Za-z0-9.-]+(:[0-9]{2,5})?$"
            />
          </div>
        </div>
        <div className="mb-3 row">
          <label className="col-sm-3 col-form-label">
            {I18NextService.i18n.t("avatar")}
          </label>
          <div className="col-sm-9">
            <ImageUploadForm
              uploadTitle={I18NextService.i18n.t("upload_avatar")}
              imageSrc={this.state.avatar}
              uploadKey="uploadUserAvatar"
              removeKey="deleteUserAvatar"
              onImageChange={url => handleAvatarChange(this, myUserInfo, url)}
              rounded
              disabled={!myUserInfo}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <label className="col-sm-3 col-form-label">
            {I18NextService.i18n.t("banner")}
          </label>
          <div className="col-sm-9">
            <ImageUploadForm
              uploadTitle={I18NextService.i18n.t("upload_banner")}
              uploadKey="uploadUserBanner"
              removeKey="deleteUserBanner"
              onImageChange={url => handleBannerChange(this, myUserInfo, url)}
              imageSrc={this.state.banner}
              disabled={!myUserInfo}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"bot_account"}
              isChecked={this.state.saveUserSettingsForm.bot_account ?? false}
              onCheck={val => handleBotAccountChange(this, val)}
            />
          </div>
        </div>
      </>
    );
  }

  contentCard() {
    const selectedLangs = this.state.saveUserSettingsForm.discussion_languages;
    const siteRes = this.state.siteRes;
    const myUserInfo = this.isoData.myUserInfo;

    return (
      <>
        <h5 className="card-title">{I18NextService.i18n.t("content")}</h5>
        <div className="mb-3 row">
          <label className="col-sm-3 form-label" htmlFor="user-language">
            {I18NextService.i18n.t("interface_language")}
          </label>
          <div className="col-sm-9">
            <InterfaceLanguageDropdown
              currentOption={
                this.state.saveUserSettingsForm.interface_language ?? "browser"
              }
              onSelect={val => handleInterfaceLangChange(this, val)}
            />
          </div>
        </div>
        <details
          className="col-form-label mb-3"
          onToggle={async () => await masonryUpdate("settings-grid")}
        >
          <summary>{I18NextService.i18n.t("language_plural")}</summary>
          <LanguageSelect
            allLanguages={siteRes.all_languages}
            siteLanguages={siteRes.discussion_languages}
            selectedLanguageIds={selectedLangs}
            multiple
            showLanguageWarning
            showAll
            showSite
            onChange={language =>
              handleDiscussionLanguageChange(this, language)
            }
            myUserInfo={myUserInfo}
          />
        </details>
      </>
    );
  }

  lookAndFeelCard() {
    const myUserInfo = this.isoData.myUserInfo;

    return (
      <>
        <h5 className="card-title">{I18NextService.i18n.t("look_and_feel")}</h5>
        <div className="mb-3 row align-items-center">
          <label className="col-sm-3 col-form-label" htmlFor="user-theme">
            {I18NextService.i18n.t("theme")}
          </label>
          <div className="col-sm-9">
            <ThemeDropdown
              themeList={this.state.themeList}
              includeInstanceDefaults
              currentOption={
                this.state.saveUserSettingsForm.theme ?? "instance"
              }
              onSelect={theme => handleThemeChange(this, theme)}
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
                this.state.saveUserSettingsForm.post_listing_mode ?? "list"
              }
              onSelect={val => handlePostListingModeChange(this, val)}
              showLabel={false}
            />
          </div>
          <label className="col-sm-3 col-form-label">
            {I18NextService.i18n.t("low_bandwidth_mode")}
          </label>
          <div className="col-sm-9">
            <LowBandwidthModeDropdown
              currentOption={
                this.state.saveUserSettingsForm.low_bandwidth_mode ?? "auto"
              }
              onSelect={val => handleLowBandwidthModeChange(this, val)}
              showLabel={false}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"show_nsfw"}
              isChecked={this.state.saveUserSettingsForm.show_nsfw ?? false}
              onCheck={val => handleShowNsfwChange(this, val)}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"blur_nsfw"}
              isChecked={
                (this.state.saveUserSettingsForm.blur_nsfw ?? false) &&
                (this.state.saveUserSettingsForm.show_nsfw ?? false)
              }
              onCheck={val => handleBlurNsfwChange(this, val)}
              disabled={!this.state.saveUserSettingsForm.show_nsfw}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"show_avatars"}
              isChecked={this.state.saveUserSettingsForm.show_avatars ?? false}
              onCheck={val => handleShowAvatarsChange(this, val, myUserInfo)}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"show_media"}
              isChecked={this.state.saveUserSettingsForm.show_media ?? false}
              onCheck={val => handleShowMediaChange(this, val, myUserInfo)}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"show_animated_images"}
              isChecked={
                this.state.saveUserSettingsForm.animated_images_enabled ?? false
              }
              onCheck={val =>
                handleEnableAnimatedImagesChange(this, val, myUserInfo)
              }
            />
          </div>
        </div>
        <div className="row mb-3">
          <div
            className="col hint--bottom"
            aria-label={I18NextService.i18n.t("hide_memes_description")}
          >
            <FilterChipCheckbox
              option={"hide_memes"}
              isChecked={
                this.state.saveUserSettingsForm.hide_posts_with_media ?? false
              }
              onCheck={val =>
                handleHidePostsWithMediaChange(this, val, myUserInfo)
              }
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"show_bot_accounts"}
              isChecked={
                this.state.saveUserSettingsForm.show_bot_accounts ?? false
              }
              onCheck={val => handleShowBotAccountsChange(this, val)}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"collapse_bot_comments"}
              isChecked={
                this.state.saveUserSettingsForm.collapse_bot_comments ?? false
              }
              onCheck={val => handleCollapseBotCommentsChange(this, val)}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"show_read_posts"}
              isChecked={
                this.state.saveUserSettingsForm.show_read_posts ?? false
              }
              onCheck={val => handleShowReadPostsChange(this, val)}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"send_notifications_to_email"}
              isChecked={
                this.state.saveUserSettingsForm.send_notifications_to_email ??
                false
              }
              onCheck={val => handleSendNotificationsToEmailChange(this, val)}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"open_links_in_new_tab"}
              isChecked={
                this.state.saveUserSettingsForm.open_links_in_new_tab ?? false
              }
              onCheck={val => handleOpenLinksInNewTabChange(this, val)}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"enable_private_messages"}
              isChecked={
                this.state.saveUserSettingsForm.private_messages_enabled ??
                false
              }
              onCheck={val => handleEnablePrivateMessages(this, val)}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"auto_mark_fetched_posts_as_read"}
              isChecked={
                this.state.saveUserSettingsForm
                  .auto_mark_fetched_posts_as_read ?? false
              }
              onCheck={val => handleAutoMarkFetchedPostsAsReadChange(this, val)}
            />
          </div>
        </div>
      </>
    );
  }

  sortingAndFilteringCard() {
    const { siteRes, myUserInfo } = this.isoData;

    return (
      <>
        <h5 className="card-title">
          {I18NextService.i18n.t("sorting_and_filtering")}
        </h5>
        <div className="mb-3 row align-items-center">
          <label className="col-sm-3 col-form-label">
            {I18NextService.i18n.t("type")}
          </label>
          <div className="col-sm-9">
            <ListingTypeDropdown
              currentOption={
                this.state.saveUserSettingsForm.default_listing_type ?? "local"
              }
              showLocal={showLocal(siteRes)}
              showSubscribed
              showSuggested={
                !!siteRes.site_view.local_site.suggested_multi_community_id
              }
              myUserInfo={myUserInfo}
              showLabel={false}
              onSelect={val => handleListingTypeChange(this, val)}
            />
          </div>
        </div>
        <div className="mb-3 row align-items-center">
          <label className="col-sm-3 col-form-label">
            {I18NextService.i18n.t("post_sort_type")}
          </label>
          <div className="col-sm-9">
            <PostSortDropdown
              currentOption={
                this.state.saveUserSettingsForm.default_post_sort_type ??
                "active"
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
                this.state.saveUserSettingsForm.default_comment_sort_type ??
                "hot"
              }
              onSelect={val => handleCommentSortTypeChange(this, val)}
              showLabel={false}
            />
          </div>
        </div>
        <div className="mb-3 row align-items-center">
          <label className="col-sm-3 col-form-label" htmlFor="post-time-range">
            {I18NextService.i18n.t("post_time_range")}
          </label>
          <div className="col-sm-9">
            <TimeIntervalFilter
              interval={
                secondsToLargestInterval(
                  this.state.saveUserSettingsForm
                    .default_post_time_range_seconds,
                ) ?? ALL_TIME_INTERVAL
              }
              onChange={interval => handlePostTimeRangeChange(this, interval)}
            />
          </div>
        </div>
        <div className="mb-3 row">
          <label className="col-sm-3 col-form-label" htmlFor="items-per-page">
            {I18NextService.i18n.t("posts_per_page")}
          </label>
          <div className="col-sm-9">
            <input
              id="items-per-page"
              type="number"
              className="form-control"
              value={this.state.saveUserSettingsForm.default_items_per_page}
              onInput={e => handleItemsPerPageChange(this, e)}
              min={1}
              max={50}
            />
          </div>
        </div>
        <BlockingKeywordsTextArea
          keywords={this.state.saveUserSettingsForm.blocking_keywords ?? []}
          onUpdate={keywords => handleBlockingKeywordsUpdate(this, keywords)}
        />
      </>
    );
  }

  votingCard() {
    const myUserInfo = this.isoData.myUserInfo;

    return (
      <>
        <h5 className="card-title">{I18NextService.i18n.t("voting")}</h5>
        <div className="row mb-3 align-items-center">
          <div className="col">
            <FilterChipCheckbox
              option={"show_scores"}
              isChecked={this.state.saveUserSettingsForm.show_score ?? false}
              onCheck={val => handleShowScoresChange(this, val, myUserInfo)}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"show_upvotes"}
              isChecked={this.state.saveUserSettingsForm.show_upvotes ?? false}
              onCheck={val => handleShowUpvotesChange(this, val, myUserInfo)}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"show_upvote_percentage"}
              isChecked={
                this.state.saveUserSettingsForm.show_upvote_percentage ?? false
              }
              onCheck={val =>
                handleShowUpvotePercentageChange(this, val, myUserInfo)
              }
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col">
            <FilterChipCheckbox
              option={"show_user_vote_totals"}
              isChecked={
                this.state.saveUserSettingsForm.show_person_votes ?? false
              }
              onCheck={val => handleShowPersonVotesChange(this, val)}
            />
          </div>
        </div>
        <div className="mb-3 row align-items-center">
          <label className="col-sm-3 col-form-label">
            {I18NextService.i18n.t("show_downvotes")}
          </label>
          <div className="col-sm-9">
            <VoteShowDropdown
              currentOption={
                this.state.saveUserSettingsForm.show_downvotes ?? "show"
              }
              onSelect={val => handleShowDownvotesChange(this, val)}
            />
          </div>
        </div>
      </>
    );
  }

  saveUserSettingsHtmlForm() {
    return (
      <form onSubmit={e => handleSaveSettingsSubmit(this, e)}>
        <div className="row settings-grid">
          <div className="col-12 col-md-6">
            <div className="card mb-3">
              <div className="card-body">{this.profileCard()}</div>
            </div>
          </div>
          <div className="col-12 col-md-6">
            <div className="card mb-3">
              <div className="card-body">{this.lookAndFeelCard()}</div>
            </div>
          </div>
          <div className="col-12 col-md-6">
            <div className="card mb-3">
              <div className="card-body">{this.contentCard()}</div>
            </div>
          </div>
          <div className="col-12 col-md-6">
            <div className="card mb-3">
              <div className="card-body">{this.sortingAndFilteringCard()}</div>
            </div>
          </div>
          <div className="col-12 col-md-6">
            <div className="card mb-3">
              <div className="card-body">{this.votingCard()}</div>
            </div>
          </div>
          <div className="col-12">
            <div className="input-group d-grid mb-3">
              <button
                type="submit"
                className="btn btn-light border-light-subtle"
              >
                {this.state.saveRes.state === "loading" ? (
                  <Spinner />
                ) : (
                  capitalizeFirstLetter(I18NextService.i18n.t("save"))
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    );
  }

  deleteAccountForm() {
    const totpEnabled =
      this.isoData.myUserInfo?.local_user_view.local_user.totp_2fa_enabled ??
      false;

    return (
      <>
        <h5 className="card-title">
          {I18NextService.i18n.t("delete_account")}
        </h5>
        <form className="mb-3" onSubmit={e => handleDeleteAccount(this, e)}>
          <button
            type="button"
            className="btn d-block btn-danger"
            onClick={() => handleDeleteAccountShowConfirmToggle(this)}
          >
            {I18NextService.i18n.t("delete_account")}
          </button>
          {this.state.deleteAccountShowConfirm && (
            <>
              <label
                className="my-2 alert alert-danger d-block"
                role="alert"
                htmlFor="password-delete-account"
              >
                {I18NextService.i18n.t("delete_account_confirm")}
              </label>
              <PasswordInput
                id="password-delete-account"
                value={this.state.deleteAccountForm.password}
                onInput={e => handleDeleteAccountPasswordChange(this, e)}
                className="my-2"
              />
              {totpEnabled && (
                <div className="mb-3 row">
                  <label
                    className="col-sm-2 col-form-label col-form-label-sm"
                    htmlFor="delete-account-totp"
                  >
                    {I18NextService.i18n.t("enter_totp_code")}
                  </label>
                  <div className="col-sm-10">
                    <input
                      id="delete-account-totp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      className="form-control form-control-sm"
                      value={this.state.deleteAccountForm.totp_2fa_token ?? ""}
                      onInput={e => handleDeleteAccountTotpChange(this, e)}
                    />
                  </div>
                </div>
              )}
              <div className="row mb-3">
                <div className="col">
                  <FilterChipCheckbox
                    option={"delete_account_content"}
                    isChecked={
                      this.state.deleteAccountForm.delete_content ?? false
                    }
                    onCheck={val => handleDeleteAccountContentChange(this, val)}
                  />
                </div>
              </div>
              <button
                type="submit"
                className="btn btn-danger me-4"
                disabled={!this.state.deleteAccountForm.password}
              >
                {this.state.deleteAccountRes.state === "loading" ? (
                  <Spinner />
                ) : (
                  capitalizeFirstLetter(I18NextService.i18n.t("delete"))
                )}
              </button>
              <button
                className="btn btn-light border-light-subtle"
                type="button"
                onClick={() => handleDeleteAccountShowConfirmToggle(this)}
              >
                {I18NextService.i18n.t("cancel")}
              </button>
            </>
          )}
        </form>
      </>
    );
  }

  totpSection() {
    const myUserInfo = this.isoData.myUserInfo;
    const totpEnabled =
      !!myUserInfo?.local_user_view.local_user.totp_2fa_enabled;
    const { generateTotpRes } = this.state;
    const totpActionStr = totpEnabled ? "disable_totp" : "enable_totp";

    return (
      <>
        <h5 className="card-title">{I18NextService.i18n.t(totpActionStr)}</h5>
        <div className="mb-3">
          <PasswordInput
            id="totp-old-password"
            value={this.state.editTotpForm.old_password}
            onInput={e => handleEditTotpPasswordChange(this, e)}
            label={I18NextService.i18n.t("password")}
            required={false}
          />
        </div>
        <button
          type="button"
          className="btn btn-light border-light-subtle my-2"
          onClick={() =>
            totpEnabled ? handleShowTotpModal(this) : handleGenerateTotp(this)
          }
        >
          {I18NextService.i18n.t(totpActionStr)}
        </button>
        {totpEnabled ? (
          <TotpModal
            type="remove"
            onSubmit={form => handleDisable2fa(this, form, myUserInfo)}
            show={this.state.show2faModal}
            onClose={() => handleClose2faModal(this)}
          />
        ) : (
          <TotpModal
            type="generate"
            onSubmit={form => handleEnable2fa(this, form, myUserInfo)}
            secretUrl={
              generateTotpRes.state === "success"
                ? generateTotpRes.data.totp_secret_url
                : undefined
            }
            show={this.state.show2faModal}
            onClose={() => handleClose2faModal(this)}
          />
        )}
      </>
    );
  }

  personBlock(res: RequestState<PersonResponse>, blocked: boolean) {
    if (res.state === "success") {
      updatePersonBlock(res.data, blocked, this.isoData.myUserInfo);
      const mui = this.isoData.myUserInfo;
      if (mui) {
        this.setState({ personBlocks: mui.person_blocks });
      }
    }
  }

  communityBlock(res: RequestState<CommunityResponse>, blocked: boolean) {
    if (res.state === "success") {
      updateCommunityBlock(res.data, blocked, this.isoData.myUserInfo);
      const mui = this.isoData.myUserInfo;
      if (mui) {
        this.setState({ communityBlocks: mui.community_blocks });
      }
    }
  }

  instanceCommunitiesBlock(id: number, blocked: boolean) {
    const mui = this.isoData.myUserInfo;
    if (mui && this.state.instancesRes.state === "success") {
      const linkedInstances =
        this.state.instancesRes.data.items.map(view => view.instance) ?? [];
      updateInstanceCommunitiesBlock(blocked, id, linkedInstances, mui);
      this.setState({
        instanceCommunitiesBlocks: mui.instance_communities_blocks,
      });
    }
  }

  instancePersonsBlock(id: number, blocked: boolean) {
    const mui = this.isoData.myUserInfo;
    if (mui && this.state.instancesRes.state === "success") {
      const linkedInstances =
        this.state.instancesRes.data.items.map(view => view.instance) ?? [];
      updateInstancePersonsBlock(blocked, id, linkedInstances, mui);
      this.setState({
        instancePersonsBlocks: mui.instance_persons_blocks,
      });
    }
  }
}

async function handleGenerateTotp(i: Settings) {
  i.setState({ generateTotpRes: LOADING_REQUEST });

  const generateTotpRes = await HttpService.client.generateTotpSecret();

  if (generateTotpRes.state === "failed") {
    toast(generateTotpRes.err.name, "danger");
  } else {
    i.setState({ show2faModal: true });
  }

  i.setState({
    generateTotpRes,
  });
}

function handleShowTotpModal(i: Settings) {
  i.setState({ show2faModal: true });
}

function handleClose2faModal(i: Settings) {
  i.setState({ show2faModal: false });
}

async function handleToggle2fa(
  i: Settings,
  totp: string,
  enabled: boolean,
  myUserInfo: MyUserInfo | undefined,
) {
  i.setState({ editTotpRes: LOADING_REQUEST });

  const updateTotpRes = await HttpService.client.editTotp({
    enabled,
    totp_token: totp,
    old_password: i.state.editTotpForm.old_password || "",
  });

  i.setState({ editTotpRes: updateTotpRes });

  const successful = updateTotpRes.state === "success";
  if (successful && myUserInfo) {
    myUserInfo.local_user_view.local_user.totp_2fa_enabled = enabled;
    i.setState({ show2faModal: false, editTotpForm: {} });

    const siteRes = await HttpService.client.getSite();

    if (siteRes.state === "success") {
      i.setState({ siteRes: siteRes.data });
    }

    toast(
      I18NextService.i18n.t(
        enabled ? "enable_totp_success" : "disable_totp_success",
      ),
    );
  } else if (updateTotpRes.state === "failed") {
    toast(
      I18NextService.i18n.t(updateTotpRes.err.name as NoOptionI18nKeys),
      "danger",
    );
  }

  return successful;
}

function handleEnable2fa(
  i: Settings,
  totp: string,
  myUserInfo: MyUserInfo | undefined,
) {
  return handleToggle2fa(i, totp, true, myUserInfo);
}

function handleDisable2fa(
  i: Settings,
  totp: string,
  myUserInfo: MyUserInfo | undefined,
) {
  return handleToggle2fa(i, totp, false, myUserInfo);
}

const handlePersonSearch = debounce(async (i: Settings, text: string) => {
  i.setState({ searchPersonLoading: true });

  const searchPersonOptions: Choice[] = [];

  if (text.length > 0) {
    searchPersonOptions.push(...(await searchUsers(text)).map(personToChoice));
  }

  i.setState({
    searchPersonLoading: false,
    searchPersonOptions,
  });
});

const handleCommunitySearch = debounce(async (i: Settings, text: string) => {
  i.setState({ searchCommunityLoading: true });

  const searchCommunityOptions: Choice[] = [];

  if (text.length > 0) {
    searchCommunityOptions.push(
      ...(await searchCommunities(text)).map(communityToChoice),
    );
  }

  i.setState({
    searchCommunityLoading: false,
    searchCommunityOptions,
  });
});

const handleInstanceSearch = debounce((i: Settings, text: string) => {
  let searchInstanceOptions: Instance[] = [];

  if (i.state.instancesRes.state === "success") {
    searchInstanceOptions =
      i.state.instancesRes.data.items
        ?.filter(view =>
          view.instance.domain.toLowerCase().includes(text.toLowerCase()),
        )
        .map(view => view.instance) ?? [];
  }

  i.setState({
    searchInstanceOptions: searchInstanceOptions
      .slice(0, fetchLimit)
      .map(instanceToChoice),
  });
});

async function handleBlockPerson(i: Settings, choices: Choice[]) {
  const block = true;
  const value = choices[0].value;
  if (value !== "0") {
    const res = await HttpService.client.blockPerson({
      person_id: Number(value),
      block,
    });
    i.personBlock(res, block);
  }
}

async function handleUnblockPerson(i: Settings, recipientId: PersonId) {
  const block = false;
  const res = await HttpService.client.blockPerson({
    person_id: recipientId,
    block,
  });
  i.personBlock(res, block);
}

async function handleBlockCommunity(i: Settings, choices: Choice[]) {
  const block = true;
  const value = choices[0].value;
  if (value !== "0") {
    const res = await HttpService.client.blockCommunity({
      community_id: Number(value),
      block,
    });
    i.communityBlock(res, block);
  }
}

async function handleUnblockCommunity(i: Settings, communityId: CommunityId) {
  const block = false;
  if (myAuth()) {
    const res = await HttpService.client.blockCommunity({
      community_id: communityId,
      block,
    });
    i.communityBlock(res, block);
  }
}

async function handleBlockInstanceCommunities(i: Settings, choices: Choice[]) {
  const block = true;
  const value = choices[0].value;
  if (value !== "0") {
    const id = Number(value);
    const res = await HttpService.client.userBlockInstanceCommunities({
      block,
      instance_id: id,
    });
    if (res.state === "success") {
      i.instanceCommunitiesBlock(id, block);
    }
  }
}

async function handleUnblockInstanceCommunities(
  ctx: Settings,
  instanceId: InstanceId,
) {
  const block = false;
  const res = await HttpService.client.userBlockInstanceCommunities({
    block,
    instance_id: instanceId,
  });
  if (res.state === "success") {
    ctx.instanceCommunitiesBlock(instanceId, block);
  }
}

async function handleBlockInstancePersons(i: Settings, choices: Choice[]) {
  const block = true;
  const value = choices[0].value;
  if (value !== "0") {
    const id = Number(value);
    const res = await HttpService.client.userBlockInstancePersons({
      block,
      instance_id: id,
    });
    if (res.state === "success") {
      i.instancePersonsBlock(id, block);
    }
  }
}

async function handleUnblockInstancePersons(
  ctx: Settings,
  instanceId: InstanceId,
) {
  const block = false;
  const res = await HttpService.client.userBlockInstancePersons({
    block,
    instance_id: instanceId,
  });
  if (res.state === "success") {
    ctx.instancePersonsBlock(instanceId, block);
  }
}

function handleShowNsfwChange(i: Settings, val: boolean) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.show_nsfw = val;
    }),
  );
}

function handleBlurNsfwChange(i: Settings, val: boolean) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.blur_nsfw = val;
    }),
  );
}

function handleShowAvatarsChange(
  i: Settings,
  val: boolean,
  myUserInfo: MyUserInfo | undefined,
) {
  const mui = myUserInfo;
  if (mui) {
    mui.local_user_view.local_user.show_avatars = val;
  }
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.show_avatars = val;
    }),
  );
}

function handleShowMediaChange(
  i: Settings,
  val: boolean,
  myUserInfo: MyUserInfo | undefined,
) {
  const mui = myUserInfo;
  if (mui) {
    mui.local_user_view.local_user.show_media = val;
  }
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.show_media = val;
    }),
  );
}

function handleEnableAnimatedImagesChange(
  i: Settings,
  val: boolean,
  myUserInfo: MyUserInfo | undefined,
) {
  const mui = myUserInfo;
  if (mui) {
    mui.local_user_view.local_user.animated_images_enabled = val;
  }
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.animated_images_enabled = val;
    }),
  );
}

function handleHidePostsWithMediaChange(
  i: Settings,
  val: boolean,
  myUserInfo: MyUserInfo | undefined,
) {
  const mui = myUserInfo;
  if (mui) {
    mui.local_user_view.local_user.hide_posts_with_media = val;
  }
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.hide_posts_with_media = val;
    }),
  );
}

function handleBotAccountChange(i: Settings, val: boolean) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.bot_account = val;
    }),
  );
}

function handleShowBotAccountsChange(i: Settings, val: boolean) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.show_bot_accounts = val;
    }),
  );
}

function handleShowReadPostsChange(i: Settings, val: boolean) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.show_read_posts = val;
    }),
  );
}

function handleOpenLinksInNewTabChange(i: Settings, val: boolean) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.open_links_in_new_tab = val;
    }),
  );
}

function handleEnablePrivateMessages(i: Settings, val: boolean) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.private_messages_enabled = val;
    }),
  );
}

function handleAutoMarkFetchedPostsAsReadChange(i: Settings, val: boolean) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.auto_mark_fetched_posts_as_read = val;
    }),
  );
}

function handleShowScoresChange(
  i: Settings,
  val: boolean,
  myUserInfo: MyUserInfo | undefined,
) {
  const mui = myUserInfo;
  if (mui) {
    mui.local_user_view.local_user.show_score = val;
  }
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.show_score = val;
    }),
  );
}

function handleShowUpvotesChange(
  i: Settings,
  val: boolean,
  myUserInfo: MyUserInfo | undefined,
) {
  const mui = myUserInfo;
  if (mui) {
    mui.local_user_view.local_user.show_upvotes = val;
  }
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.show_upvotes = val;
    }),
  );
}

function handleShowDownvotesChange(i: Settings, val: VoteShow) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.show_downvotes = val;
    }),
  );
}

function handleShowUpvotePercentageChange(
  i: Settings,
  val: boolean,
  myUserInfo: MyUserInfo | undefined,
) {
  const mui = myUserInfo;
  if (mui) {
    mui.local_user_view.local_user.show_upvote_percentage = val;
  }
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.show_upvote_percentage = val;
    }),
  );
}

function handleShowPersonVotesChange(i: Settings, val: boolean) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.show_person_votes = val;
    }),
  );
}

function handleCollapseBotCommentsChange(i: Settings, val: boolean) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.collapse_bot_comments = val;
    }),
  );
}

function handleSendNotificationsToEmailChange(i: Settings, val: boolean) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.send_notifications_to_email = val;
    }),
  );
}

function handleThemeChange(i: Settings, theme: string) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.theme = theme;
    }),
  );
  setThemeOverride(theme);
}

async function handleInterfaceLangChange(i: Settings, newLang: string) {
  await I18NextService.reconfigure(navigator.languages, newLang);

  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.interface_language = newLang;
    }),
  );
}

function handleDiscussionLanguageChange(i: Settings, val: number[]) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.discussion_languages = val;
    }),
  );
}

function handlePostListingModeChange(i: Settings, val: PostListingMode) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.post_listing_mode = val;
    }),
  );
}

function handleLowBandwidthModeChange(i: Settings, val: LowBandwidthMode) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.low_bandwidth_mode = val;
    }),
  );
}

function handlePostSortTypeChange(i: Settings, val: PostSortType) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.default_post_sort_type = val;
    }),
  );
}

function handleCommentSortTypeChange(i: Settings, val: CommentSortType) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.default_comment_sort_type = val;
    }),
  );
}

function handlePostTimeRangeChange(i: Settings, val: Interval) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.default_post_time_range_seconds =
        intervalToSeconds(val);
    }),
  );
}

function handleBlockingKeywordsUpdate(i: Settings, val: string[]) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.blocking_keywords = val;
    }),
  );
}

function handleListingTypeChange(i: Settings, val: ListingType) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.default_listing_type = val;
    }),
  );
}

function handleItemsPerPageChange(
  i: Settings,
  event: FormEvent<HTMLInputElement>,
) {
  const items = event.target.value ? Number(event.target.value) : undefined;
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.default_items_per_page = items;
    }),
  );
}

function handleBioChange(i: Settings, val: string) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.bio = val;
    }),
  );
}

function handleAvatarChange(
  i: Settings,
  myUserInfo: MyUserInfo | undefined,
  url?: string,
) {
  if (myUserInfo) {
    myUserInfo.local_user_view.person.avatar = url;
  }
  i.setState({ avatar: url });
}

function handleBannerChange(
  i: Settings,
  myUserInfo: MyUserInfo | undefined,
  url?: string,
) {
  if (myUserInfo) {
    myUserInfo.local_user_view.person.banner = url;
  }
  i.setState({ banner: url });
}

function handleDisplayNameChange(
  i: Settings,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.display_name = event.target.value;
    }),
  );
}

function handleMatrixUserIdChange(
  i: Settings,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.saveUserSettingsForm.matrix_user_id = event.target.value;
    }),
  );
}

function handleNewPasswordChange(
  i: Settings,
  event: FormEvent<HTMLInputElement>,
) {
  const newPass: string | undefined =
    event.target.value === "" ? undefined : event.target.value;
  i.setState(
    create(draft => {
      draft.changePasswordForm.new_password = newPass;
    }),
  );
}

function handleNewPasswordVerifyChange(
  i: Settings,
  event: FormEvent<HTMLInputElement>,
) {
  const newPassVerify: string | undefined =
    event.target.value === "" ? undefined : event.target.value;
  i.setState(
    create(draft => {
      draft.changePasswordForm.new_password_verify = newPassVerify;
    }),
  );
}

function handleOldPasswordChange(
  i: Settings,
  event: FormEvent<HTMLInputElement>,
) {
  const oldPass: string | undefined =
    event.target.value === "" ? undefined : event.target.value;
  i.setState(
    create(draft => {
      draft.changePasswordForm.old_password = oldPass;
    }),
  );
}

function handleChangePasswordTotpChange(
  i: Settings,
  event: FormEvent<HTMLInputElement>,
) {
  const token = event.target.value === "" ? undefined : event.target.value;
  i.setState(
    create(draft => {
      draft.changePasswordForm.totp_2fa_token = token;
    }),
  );
}

function handleChangeEmailEmailChange(
  i: Settings,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.changeEmailForm.email = event.target.value;
    }),
  );
}

function handleChangeEmailOldPasswordChange(
  i: Settings,
  event: FormEvent<HTMLInputElement>,
) {
  const oldPass = event.target.value === "" ? undefined : event.target.value;
  i.setState(
    create(draft => {
      draft.changeEmailForm.old_password = oldPass;
    }),
  );
}

function handleChangeEmailTotpChange(
  i: Settings,
  event: FormEvent<HTMLInputElement>,
) {
  const token = event.target.value === "" ? undefined : event.target.value;
  i.setState(
    create(draft => {
      draft.changeEmailForm.totp_2fa_token = token;
    }),
  );
}

function handleEditTotpPasswordChange(
  i: Settings,
  event: FormEvent<HTMLInputElement>,
) {
  const oldPass = event.target.value === "" ? undefined : event.target.value;
  i.setState(
    create(draft => {
      draft.editTotpForm.old_password = oldPass;
    }),
  );
}

async function handleSaveSettingsSubmit(
  i: Settings,
  event: FormEvent<HTMLFormElement>,
) {
  event.preventDefault();
  i.setState({ saveRes: LOADING_REQUEST });

  const saveRes = await HttpService.client.saveUserSettings({
    ...i.state.saveUserSettingsForm,
  });

  if (saveRes.state === "success") {
    removeLocalStorageMarkdown();
    const [siteRes, userRes] = await Promise.all([
      HttpService.client.getSite(),
      HttpService.client.getMyUser(),
    ]);

    if (siteRes.state === "success" && userRes.state === "success") {
      i.setState({
        siteRes: siteRes.data,
      });

      updateMyUserInfo(userRes.data);
      await I18NextService.reconfigure(
        window.navigator.languages,
        userRes.data.local_user_view.local_user.interface_language,
      );
    }

    toast(I18NextService.i18n.t("saved"));

    // You need to reload the page, to properly update the siteRes everywhere
    setTimeout(() => location.reload(), 500);
  } else if (saveRes.state === "failed") {
    toast(
      I18NextService.i18n.t(saveRes.err.name as NoOptionI18nKeys),
      "danger",
    );
  }

  setThemeOverride(undefined);
  i.setState({ saveRes });
}

async function handleChangePasswordSubmit(
  i: Settings,
  event: FormEvent<HTMLFormElement>,
) {
  event.preventDefault();
  const { new_password, new_password_verify, old_password, totp_2fa_token } =
    i.state.changePasswordForm;

  if (new_password && new_password_verify) {
    i.setState({ changePasswordRes: LOADING_REQUEST });
    const changePasswordRes = await HttpService.client.changePassword({
      new_password,
      new_password_verify,
      old_password: old_password || "",
      totp_2fa_token,
    });
    if (changePasswordRes.state === "success") {
      snapToTop();
      i.setState({ changePasswordForm: {} });
      toast(I18NextService.i18n.t("password_changed"));
    } else if (changePasswordRes.state === "failed") {
      toast(
        I18NextService.i18n.t(changePasswordRes.err.name as NoOptionI18nKeys),
        "danger",
      );
    }

    i.setState({ changePasswordRes });
  }
}

async function handleChangeEmailSubmit(
  i: Settings,
  event: FormEvent<HTMLFormElement>,
) {
  event.preventDefault();
  i.setState({ changeEmailRes: LOADING_REQUEST });

  const { email, old_password, totp_2fa_token } = i.state.changeEmailForm;
  const changeEmailRes = await HttpService.client.changeEmail({
    email: email ?? "",
    old_password: old_password ?? "",
    totp_2fa_token,
  });

  if (changeEmailRes.state === "success") {
    const userRes = await HttpService.client.getMyUser();
    if (userRes.state === "success") {
      updateMyUserInfo(userRes.data);
    }

    i.setState({ changeEmailForm: {} });

    toast(
      I18NextService.i18n.t(
        i.state.siteRes.site_view.local_site.email_verification_required
          ? "verify_email_sent"
          : "saved",
      ),
    );
  } else if (changeEmailRes.state === "failed") {
    toast(
      I18NextService.i18n.t(changeEmailRes.err.name as NoOptionI18nKeys),
      "danger",
    );
  }

  i.setState({ changeEmailRes });
}

function handleImportFileChange(
  i: Settings,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState({
    settingsFile: event.target.files?.item(0) ?? undefined,
  });
}

async function handleExportSettings(i: Settings) {
  i.setState({ exportSettingsRes: LOADING_REQUEST });
  const res = await HttpService.client.exportUserSettings();

  if (res.state === "success") {
    i.exportSettingsLink.current!.href = `data:application/json,${encodeURIComponent(
      JSON.stringify(res.data),
    )}`;
    i.exportSettingsLink.current?.click();
  } else if (res.state === "failed") {
    toast(
      res.err.name === "too_many_requests"
        ? I18NextService.i18n.t("import_export_rate_limit_error")
        : I18NextService.i18n.t("export_error"),
      "danger",
    );
  }

  i.setState({ exportSettingsRes: EMPTY_REQUEST });
}

async function handleImportSettings(i: Settings) {
  i.setState({ importSettingsRes: LOADING_REQUEST });

  const res = await HttpService.client.importUserSettings(
    JSON.parse(await i.state.settingsFile!.text()) as UserSettingsBackup,
  );

  if (res.state === "success") {
    toast(I18NextService.i18n.t("import_success"), "success");

    const saveRes = i.state.saveRes;
    i.setState({ saveRes: LOADING_REQUEST });

    const [siteRes, userRes] = await Promise.all([
      HttpService.client.getSite(),
      HttpService.client.getMyUser(),
    ]);
    i.setState({ saveRes });

    if (siteRes.state === "success" && userRes.state === "success") {
      const {
        local_user: {
          show_nsfw,
          blur_nsfw,
          theme,
          default_post_sort_type,
          default_comment_sort_type,
          default_listing_type,
          default_items_per_page,
          interface_language,
          show_avatars,
          show_bot_accounts,
          show_read_posts,
          send_notifications_to_email,
          open_links_in_new_tab,
          private_messages_enabled,
          auto_mark_fetched_posts_as_read,
        },
        person: {
          avatar,
          banner,
          display_name,
          bot_account,
          bio,
          matrix_user_id,
        },
      } = userRes.data.local_user_view;

      updateMyUserInfo(userRes.data);
      refreshTheme();

      i.setState(
        create(draft => {
          draft.saveUserSettingsForm = {
            show_avatars,
            show_bot_accounts,
            show_nsfw,
            theme: theme ?? "browser",
            display_name,
            bio,
            matrix_user_id,
            blur_nsfw,
            bot_account,
            default_listing_type,
            default_items_per_page,
            default_post_sort_type,
            default_comment_sort_type,
            discussion_languages: userRes.data.discussion_languages,
            interface_language,
            open_links_in_new_tab,
            send_notifications_to_email,
            show_read_posts,
            private_messages_enabled,
            auto_mark_fetched_posts_as_read,
          };
          draft.avatar = avatar;
          draft.banner = banner;
        }),
      );
    }
  } else if (res.state === "failed") {
    toast(
      res.err.name === "too_many_requests"
        ? I18NextService.i18n.t("import_export_rate_limit_error")
        : I18NextService.i18n.t("import_error"),
      "danger",
    );
  }

  i.setState({ importSettingsRes: EMPTY_REQUEST, settingsFile: undefined });
}

function handleDeleteAccountShowConfirmToggle(i: Settings) {
  i.setState({ deleteAccountShowConfirm: !i.state.deleteAccountShowConfirm });
}

function handleDeleteAccountContentChange(i: Settings, val: boolean) {
  i.setState(
    create(draft => {
      draft.deleteAccountForm.delete_content = val;
    }),
  );
}

function handleDeleteAccountPasswordChange(
  i: Settings,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState(
    create(draft => {
      draft.deleteAccountForm.password = event.target.value;
    }),
  );
}

function handleDeleteAccountTotpChange(
  i: Settings,
  event: FormEvent<HTMLInputElement>,
) {
  const token = event.target.value === "" ? undefined : event.target.value;
  i.setState(
    create(draft => {
      draft.deleteAccountForm.totp_2fa_token = token;
    }),
  );
}

async function handleDeleteAccount(
  i: Settings,
  event: FormEvent<HTMLFormElement>,
) {
  event.preventDefault();
  const password = i.state.deleteAccountForm.password;
  if (password) {
    i.setState({ deleteAccountRes: LOADING_REQUEST });
    const deleteAccountRes = await HttpService.client.deleteAccount({
      password,
      totp_2fa_token: i.state.deleteAccountForm.totp_2fa_token,
      delete_content: i.state.deleteAccountForm.delete_content || false,
    });
    if (deleteAccountRes.state === "success") {
      await UserService.Instance.logout();
      const context = i.context as RouterContext;
      context.router.history.replace("/");
    } else if (deleteAccountRes.state === "failed") {
      toast(
        I18NextService.i18n.t(deleteAccountRes.err.name as NoOptionI18nKeys),
        "danger",
      );
    }

    i.setState({ deleteAccountRes });
  }
}
