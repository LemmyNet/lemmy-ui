import classNames from "classnames";
import { Component } from "inferno";
import {
  Language,
  LocalSite,
  MyUserInfo,
  PersonView,
  PluginMetadata,
  Site,
} from "lemmy-js-client";
import { mdToHtml } from "@utils/markdown";
import { I18NextService } from "../../services";
import { LocalSiteBadges } from "../common/badges";
import { BannerIconHeader } from "../common/banner-icon-header";
import { Icon } from "../common/icon";
import { PersonListing } from "../person/person-listing";
import { tippyMixin } from "../mixins/tippy-mixin";
import { LanguageList } from "@components/common/language-list";
import {
  CreateCommunityButton,
  CreateMultiCommunityButton,
  CreatePostButton,
} from "@components/common/content-actions/create-item-buttons";
import { Link } from "inferno-router";
import { amAdmin } from "@utils/roles";

interface SiteSidebarProps {
  site: Site;
  localSite?: LocalSite;
  admins?: PersonView[];
  isMobile?: boolean;
  myUserInfo: MyUserInfo | undefined;
  allLanguages?: Language[];
  siteLanguages?: number[];
  activePlugins?: PluginMetadata[];
  hideButtons?: boolean;
}

interface SiteSidebarState {
  collapsed: boolean;
}

const compactButtonClass =
  "btn btn-light border-light-subtle btn-sm py-1 px-2 d-block w-100 text-nowrap lh-sm text-xs";

@tippyMixin
export class SiteSidebar extends Component<SiteSidebarProps, SiteSidebarState> {
  state: SiteSidebarState = {
    collapsed: false,
  };

  render() {
    return (
      <div className="site-sidebar accordion">
        <section id="sidebarInfo" className="card mb-3">
          <header className="card-header p-0" id="sidebarInfoHeader">
            {this.siteName()}
            {!this.state.collapsed && this.props.site.banner && (
              <div className="px-3 pb-2">
                <BannerIconHeader banner={this.props.site.banner} />
              </div>
            )}
          </header>

          {!this.state.collapsed && (
            <div id="sidebarInfoBody" aria-labelledby="sidebarInfoHeader">
              <div className="card-body">{this.siteInfo()}</div>
            </div>
          )}
        </section>
      </div>
    );
  }

  siteName() {
    if (this.props.isMobile) {
      return (
        <div className="px-3 py-2">
          <h6 className="mb-0 text-break">{this.props.site.name}</h6>
        </div>
      );
    }

    return (
      <button
        type="button"
        className="btn w-100 d-flex align-items-center justify-content-between text-start px-3 py-2 border-0 text-body"
        onClick={() => this.handleCollapseSidebar(this)}
        aria-expanded={!this.state.collapsed}
        aria-controls="sidebarInfoBody"
      >
        <h6 className="mb-0 min-w-0 text-break">{this.props.site.name}</h6>
        <Icon
          icon={this.state.collapsed ? "chevrons-down" : "chevrons-up"}
          classes="icon-inline text-muted flex-shrink-0 ms-2"
        />
      </button>
    );
  }

  siteInfo() {
    const { site, activePlugins, myUserInfo } = this.props;

    return (
      <div className="d-flex flex-column gap-3">
        {site.summary && (
          <p className="small text-secondary mb-0 lh-sm">{site.summary}</p>
        )}
        {site.sidebar && (
          <div
            className="md-div"
            dangerouslySetInnerHTML={mdToHtml(site.sidebar, () =>
              this.forceUpdate(),
            )}
          />
        )}
        <LanguageList
          allLanguages={this.props.allLanguages}
          languageIds={this.props.siteLanguages}
        />
        {!this.props.hideButtons && (
          <div className="d-flex flex-column gap-2">
            <CreatePostButton
              myUserInfo={myUserInfo}
              className={compactButtonClass}
            />
            <CreateCommunityButton
              localSite={this.props.localSite}
              myUserInfo={myUserInfo}
              blockButton
              className={compactButtonClass}
            />
            <CreateMultiCommunityButton
              myUserInfo={myUserInfo}
              blockButton
              className={compactButtonClass}
            />
            {amAdmin(myUserInfo) ? (
              <div className="dropdown">
                <button
                  className={classNames(compactButtonClass, "dropdown-toggle")}
                  type="button"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  {I18NextService.i18n.t("more")}
                </button>
                <ul className="dropdown-menu dropdown-menu-end w-100 text-xs py-1">
                  <li>
                    <Link className="dropdown-item py-1" to="/modlog">
                      {I18NextService.i18n.t("modlog")}
                    </Link>
                  </li>
                  <li>
                    <Link className="dropdown-item py-1" to="/admin">
                      {I18NextService.i18n.t("settings")}
                    </Link>
                  </li>
                </ul>
              </div>
            ) : (
              <Link className={compactButtonClass} to="/modlog">
                {I18NextService.i18n.t("modlog")}
              </Link>
            )}
          </div>
        )}
        {this.props.localSite && (
          <LocalSiteBadges localSite={this.props.localSite} subtle />
        )}
        {this.props.admins && this.admins(this.props.admins)}
        {activePlugins && this.plugins(activePlugins)}
      </div>
    );
  }

  admins(admins: PersonView[]) {
    if (!admins.length) {
      return null;
    }

    return (
      <div className="small">
        <div className="text-body-emphasis fw-semibold mb-1 text-capitalize">
          {I18NextService.i18n.t("admins")}
        </div>
        <div className="d-flex flex-wrap column-gap-2 row-gap-1 align-items-center">
          {admins.map(av => (
            <span key={av.person.id}>
              <PersonListing
                person={av.person}
                banned={av.banned}
                myUserInfo={this.props.myUserInfo}
                muted={false}
              />
            </span>
          ))}
        </div>
      </div>
    );
  }

  plugins(plugins: PluginMetadata[]) {
    return (
      plugins.length > 0 && (
        <div className="small">
          <div className="text-body-emphasis fw-semibold mb-1 text-capitalize">
            {I18NextService.i18n.t("active_plugins")}
          </div>
          <ul className="list-inline mb-0">
            {plugins.map(p => (
              <li key={p.name} className="list-inline-item">
                <a href={p.url} data-tippy-content={p.description}>
                  {p.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )
    );
  }

  handleCollapseSidebar(i: SiteSidebar) {
    i.setState({ collapsed: !i.state.collapsed });
  }
}
