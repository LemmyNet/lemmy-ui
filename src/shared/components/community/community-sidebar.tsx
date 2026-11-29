import { getQueryString, hostname } from "@utils/helpers";
import { amAdmin, amMod } from "@utils/roles";
import { Component, FormEvent } from "inferno";
import { T } from "inferno-i18next-dess";
import { NoOptionI18nKeys } from "i18next";
import {
  BlockCommunity,
  CommunityModeratorView,
  CommunityNotificationsMode,
  CommunityView,
  FollowCommunity,
  Language,
  MyUserInfo,
  PersonView,
  PurgeCommunity,
  RemoveCommunity,
  EditCommunityNotifications,
} from "lemmy-js-client";
import { mdToHtml } from "@utils/markdown";
import { HttpService, I18NextService } from "../../services";
import { CommunityBadges } from "../common/badges";
import { BannerIconHeader } from "../common/banner-icon-header";
import { Icon } from "../common/icon";
import { SubscribeButton } from "../common/subscribe-button";
import { CommunityLink, CommunitySettingsLink } from "./community-link";
import { PersonListing } from "../person/person-listing";
import { tippyMixin } from "../mixins/tippy-mixin";
import CommunityReportModal from "@components/common/modal/community-report-modal";
import { CommunityNotificationsDropdown } from "@components/common/notifications-dropdown";
import { LanguageList } from "@components/common/language-list";
import { canViewCommunity, reportToast } from "@utils/app";
import { CreatePostButton } from "@components/common/content-actions/create-item-buttons";
import ModActionFormModal from "@components/common/modal/mod-action-form-modal";
import { Link } from "inferno-router";
import { RouterContext } from "inferno-router";

interface SidebarProps {
  communityView: CommunityView;
  moderators: CommunityModeratorView[];
  admins: PersonView[];
  allLanguages: Language[];
  siteLanguages: number[];
  communityLanguages?: number[];
  enableNsfw?: boolean;
  showIcon?: boolean;
  hideButtons?: boolean;
  myUserInfo: MyUserInfo | undefined;
  removeLoading: boolean;
  purgeLoading: boolean;
  followLoading: boolean;
  onRemove: (form: RemoveCommunity) => void;
  onPurge: (form: PurgeCommunity) => void;
  onFollow: (form: FollowCommunity) => void;
  onBlock: (form: BlockCommunity) => void;
  onEditNotifs: (form: EditCommunityNotifications) => void;
}

interface SidebarState {
  showRemoveDialog: boolean;
  removeExpires?: string;
  showPurgeDialog: boolean;
  showReportModal: boolean;
  reportLoading: boolean;
  reportError?: string;
  searchText: string;
  notifications: CommunityNotificationsMode;
}

@tippyMixin
export class CommunitySidebar extends Component<SidebarProps, SidebarState> {
  state: SidebarState = {
    showReportModal: false,
    reportLoading: false,
    searchText: "",
    notifications:
      this.props.communityView?.community_actions?.notifications ??
      "replies_and_mentions",
    showRemoveDialog: false,
    showPurgeDialog: false,
  };

  render() {
    const { communityView, myUserInfo } = this.props;
    const {
      community,
      community: {
        name,
        ap_id,
        summary,
        posting_restricted_to_mods,
        visibility,
      },
      community_actions: { received_ban_at } = {},
    } = communityView;

    const visibilityLabel = `community_visibility_${visibility}` as const;
    const visibilityDescription = `${visibilityLabel}_desc` as const;
    const canViewCommunity_ = canViewCommunity(communityView);

    return (
      <div className="community-sidebar">
        <aside className="mb-3">
          <div id="sidebarContainer">
            {!this.props.hideButtons && (
              <section id="sidebarMain" className="card mb-3">
                <div className="card-body d-flex flex-column gap-2">
                  {this.communityTitle()}
                  {summary && (
                    <p className="small text-secondary mb-0 lh-sm">{summary}</p>
                  )}
                  {received_ban_at && (
                    <div
                      className="alert alert-danger text-sm-start text-xs-center"
                      role="alert"
                    >
                      <Icon
                        icon="ban"
                        inline
                        classes="me-sm-2 mx-auto d-sm-inline d-block"
                      />
                      <T
                        i18nKey="banned_from_community_blurb"
                        className="d-inline"
                      >
                        #<strong className="fw-bold">#</strong>#
                      </T>
                    </div>
                  )}
                  {!received_ban_at && (
                    <>
                      <SubscribeButton
                        followState={
                          communityView.community_actions?.follow_state
                        }
                        apId={community.ap_id}
                        onFollow={() => handleFollow(this, true)}
                        onUnFollow={() => handleFollow(this, false)}
                        loading={this.props.followLoading}
                        showRemoteFetch={!this.props.myUserInfo}
                        className="btn-sm py-1 lh-sm text-xs"
                      />
                      {this.canPost() && canViewCommunity_ && (
                        <CreatePostButton
                          communityView={communityView}
                          myUserInfo={myUserInfo}
                          className="btn btn-light border-light-subtle btn-sm py-1 px-2 d-block w-100 text-nowrap lh-sm text-xs"
                        />
                      )}
                    </>
                  )}
                  {canViewCommunity_ ? (
                    <div className="d-flex align-items-center gap-1">
                      <div className="flex-grow-1">
                        <CommunityNotificationsDropdown
                          currentOption={this.state.notifications}
                          onSelect={val => handleNotificationChange(this, val)}
                          className="btn btn-light border-light-subtle btn-sm d-block w-100 text-nowrap py-1 px-2 lh-sm text-xs"
                          menuClassName="text-xs py-1"
                        />
                      </div>
                      {this.moreActionsDropdown()}
                    </div>
                  ) : (
                    <div className="d-flex justify-content-end">
                      {this.moreActionsDropdown()}
                    </div>
                  )}
                  {canViewCommunity_ && (
                    <form onSubmit={e => handleSearchSubmit(this, e)}>
                      <div className="position-relative">
                        <input
                          name="q"
                          type="search"
                          className="form-control form-control-sm rounded-pill pe-5 text-xs"
                          placeholder={`${I18NextService.i18n.t("search")}...`}
                          aria-label={I18NextService.i18n.t("search")}
                          onInput={e => handleSearchChange(this, e)}
                          required
                          minLength={1}
                        />
                        <button
                          type="submit"
                          className="btn btn-sm text-secondary position-absolute top-50 end-0 translate-middle-y me-1 border-0 d-flex align-items-center"
                          aria-label={I18NextService.i18n.t("search")}
                        >
                          <Icon icon="search" />
                        </button>
                      </div>
                    </form>
                  )}
                  {!this.props.myUserInfo && (
                    <div className="alert alert-info mb-0" role="alert">
                      <T
                        i18nKey="community_not_logged_in_alert"
                        interpolation={{
                          community: name,
                          instance: hostname(ap_id),
                        }}
                      >
                        #<code className="user-select-all">#</code>#
                      </T>
                    </div>
                  )}

                  <ModActionFormModal
                    onSubmit={reason => handleRemove(this, reason)}
                    modActionType="remove-community"
                    isRemoved={communityView.community.removed}
                    onCancel={() => handleHideRemoveDialog(this)}
                    show={this.state.showRemoveDialog}
                    loading={false}
                  />
                  <ModActionFormModal
                    onSubmit={reason => handlePurge(this, reason)}
                    modActionType="purge-community"
                    community={communityView.community}
                    onCancel={() => handleHidePurgeDialog(this)}
                    show={this.state.showPurgeDialog}
                    loading={false}
                  />
                  <CommunityReportModal
                    onSubmit={reason => handleSubmitReport(this, reason)}
                    onCancel={() => handleHideReportModal(this)}
                    show={this.state.showReportModal}
                    loading={this.state.reportLoading}
                    error={this.state.reportError}
                  />
                </div>
              </section>
            )}
            <section id="sidebarInfo" className="card mb-3">
              <div className="card-body d-flex flex-column gap-3">
                {posting_restricted_to_mods && (
                  <div
                    className="alert alert-warning text-sm-start text-xs-center"
                    role="alert"
                  >
                    <Icon
                      icon="lock"
                      inline
                      classes="me-sm-2 mx-auto d-sm-inline d-block"
                    />
                    <T i18nKey="community_locked_message" className="d-inline">
                      #<strong className="fw-bold">#</strong>#
                    </T>
                  </div>
                )}
                {this.sidebarMarkdown()}
                <div className="small">
                  <div className="d-flex gap-1 align-items-center lh-sm">
                    <span className="text-body-emphasis fw-semibold text-capitalize">
                      {I18NextService.i18n.t("community_visibility")}:
                    </span>
                    <span className="fw-medium text-body">
                      {I18NextService.i18n.t(visibilityLabel)}
                    </span>
                  </div>
                  <p className="text-body-secondary mb-0 lh-sm">
                    {I18NextService.i18n.t(visibilityDescription)}
                  </p>
                </div>
                <LanguageList
                  allLanguages={this.props.allLanguages}
                  languageIds={this.props.siteLanguages}
                />
                <CommunityBadges
                  community={communityView.community}
                  subtle
                  className="mt-1"
                />
                {this.mods()}
              </div>
            </section>
          </div>
        </aside>
      </div>
    );
  }

  communityTitle() {
    const community = this.props.communityView.community;

    return (
      <div className="d-flex flex-column gap-1">
        <h2 className="fs-6 fw-bold mb-0 lh-sm">
          {this.props.showIcon && !community.removed && (
            <BannerIconHeader icon={community.icon} banner={community.banner} />
          )}
          <span className="me-2">
            <CommunityLink
              community={community}
              hideAvatar
              myUserInfo={this.props.myUserInfo}
              muted={false}
            />
          </span>
          {community.removed && (
            <small className="me-2 text-muted fst-italic">
              {I18NextService.i18n.t("removed")}
            </small>
          )}
          {community.deleted && (
            <small className="me-2 text-muted fst-italic">
              {I18NextService.i18n.t("community_deleted")}
            </small>
          )}
          {community.nsfw && (
            <small className="me-2 text-muted fst-italic">
              {I18NextService.i18n.t("nsfw")}
            </small>
          )}
        </h2>
        <div className="small text-muted lh-1">
          <CommunityLink
            community={community}
            realLink
            useApubName
            muted
            hideAvatar
            myUserInfo={this.props.myUserInfo}
          />
        </div>
      </div>
    );
  }

  mods() {
    if (!this.props.moderators.length) {
      return;
    }

    return (
      <div className="small">
        <div className="text-body-emphasis fw-semibold text-capitalize">
          {I18NextService.i18n.t("mods")}
        </div>
        <div className="d-flex flex-wrap row-gap-1 column-gap-2 align-items-center">
          {this.props.moderators.map(mod => (
            <span key={mod.moderator.id}>
              <PersonListing
                person={mod.moderator}
                banned={false}
                myUserInfo={this.props.myUserInfo}
                muted={false}
              />
            </span>
          ))}
        </div>
      </div>
    );
  }
  moreActionsDropdown() {
    const { communityView, myUserInfo } = this.props;
    const { community } = communityView;

    return (
      <div className="dropdown">
        <button
          className="btn btn-light border-light-subtle btn-sm py-1 px-2 text-xs d-flex align-items-center justify-content-center"
          type="button"
          data-bs-toggle="dropdown"
          aria-expanded="false"
          aria-label={I18NextService.i18n.t("more")}
        >
          <Icon icon="more-vertical" />
        </button>
        <ul className="dropdown-menu dropdown-menu-end text-xs py-1">
          <li>
            <Link
              className="dropdown-item py-1"
              to={`/modlog?communityId=${community.id}`}
            >
              {I18NextService.i18n.t("modlog")}
            </Link>
          </li>
          {this.amModOrAdminAndLocal() && (
            <li>
              <CommunitySettingsLink
                community={community}
                className="dropdown-item py-1"
              />
            </li>
          )}
          {amAdmin(myUserInfo) && (
            <>
              <li>
                <button
                  type="button"
                  className="dropdown-item py-1"
                  onClick={() => handleShowRemoveDialog(this)}
                >
                  {I18NextService.i18n.t(
                    !communityView.community.removed ? "remove" : "restore",
                  )}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="dropdown-item py-1"
                  onClick={() => handleShowPurgeDialog(this)}
                >
                  {I18NextService.i18n.t("purge_community")}
                </button>
              </li>
            </>
          )}
          {this.props.myUserInfo && this.blockCommunityMenuItem()}
          <li>
            <button
              type="button"
              className="dropdown-item py-1"
              onClick={() => handleShowReportModal(this)}
            >
              {I18NextService.i18n.t("report_community")}
            </button>
          </li>
        </ul>
      </div>
    );
  }

  blockCommunityMenuItem() {
    const { community_actions: { follow_state: subscribed, blocked_at } = {} } =
      this.props.communityView;

    if (subscribed) {
      return null;
    }

    return (
      <li>
        <button
          type="button"
          className="dropdown-item text-danger py-1"
          onClick={() => handleBlock(this)}
        >
          {I18NextService.i18n.t(
            blocked_at ? "unblock_community" : "block_community",
          )}
        </button>
      </li>
    );
  }

  sidebarMarkdown() {
    const { sidebar } = this.props.communityView.community;
    return (
      sidebar && (
        <div
          className="md-div"
          dangerouslySetInnerHTML={mdToHtml(sidebar, () => this.forceUpdate())}
        />
      )
    );
  }

  canPost(): boolean {
    return (
      !this.props.communityView.community.posting_restricted_to_mods ||
      this.amModOrAdmin()
    );
  }

  amModOrAdmin(): boolean {
    return amMod(this.props.communityView) || amAdmin(this.props.myUserInfo);
  }

  /**
   * Only allow viewing community sidebar if you're a mod, or you're an admin and its a local community
   **/
  amModOrAdminAndLocal(): boolean {
    return (
      amMod(this.props.communityView) ||
      (amAdmin(this.props.myUserInfo) &&
        this.props.communityView.community.local)
    );
  }
}

function handleSearchChange(
  i: CommunitySidebar,
  event: FormEvent<HTMLInputElement>,
) {
  i.setState({ searchText: event.target.value });
}

function handleSearchSubmit(
  i: CommunitySidebar,
  event: FormEvent<HTMLFormElement>,
) {
  event.preventDefault();
  const searchParamEncoded = i.state.searchText;
  const context = i.context as RouterContext;
  context.router.history.push(
    `/search${getQueryString({ q: searchParamEncoded, communityId: i.props.communityView.community.id.toString() })}`,
  );
}

function handleShowReportModal(i: CommunitySidebar) {
  i.setState({ showReportModal: true, reportError: undefined });
}

function handleHideReportModal(i: CommunitySidebar) {
  i.setState({ showReportModal: false, reportError: undefined });
}

async function handleSubmitReport(i: CommunitySidebar, reason: string) {
  i.setState({ reportLoading: true, reportError: undefined });

  const res = await HttpService.client.createCommunityReport({
    community_id: i.props.communityView.community.id,
    reason,
  });

  if (res.state === "success") {
    i.setState({
      showReportModal: false,
      reportLoading: false,
      reportError: undefined,
    });
    reportToast(res);
  } else if (res.state === "failed") {
    i.setState({
      reportLoading: false,
      reportError: I18NextService.i18n.t(res.err.name as NoOptionI18nKeys),
    });
  } else {
    i.setState({ reportLoading: false });
  }
}

function handleShowRemoveDialog(i: CommunitySidebar) {
  i.setState({ showRemoveDialog: true });
}

function handleHideRemoveDialog(i: CommunitySidebar) {
  i.setState({ showRemoveDialog: false });
}

function handleRemove(i: CommunitySidebar, reason: string) {
  i.setState({ showRemoveDialog: false });
  i.props.onRemove({
    community_id: i.props.communityView.community.id,
    removed: !i.props.communityView.community.removed,
    reason,
  });
}

function handleShowPurgeDialog(i: CommunitySidebar) {
  i.setState({ showPurgeDialog: true });
}

function handleHidePurgeDialog(i: CommunitySidebar) {
  i.setState({ showPurgeDialog: false });
}

function handlePurge(i: CommunitySidebar, reason: string) {
  i.props.onPurge({
    community_id: i.props.communityView.community.id,
    reason,
  });
  i.setState({ showPurgeDialog: false });
}

function handleNotificationChange(
  i: CommunitySidebar,
  val: CommunityNotificationsMode,
) {
  i.setState({ notifications: val });
  const form = {
    community_id: i.props.communityView.community.id,
    mode: i.state.notifications,
  };
  i.props.onEditNotifs(form);
}

function handleFollow(i: CommunitySidebar, follow: boolean) {
  i.props.onFollow({
    community_id: i.props.communityView.community.id,
    follow,
  });
}

function handleBlock(i: CommunitySidebar) {
  const { community, community_actions: { blocked_at } = {} } =
    i.props.communityView;

  i.props.onBlock({
    community_id: community.id,
    block: !blocked_at,
  });
}
