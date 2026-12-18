import { communityTagName } from "@components/community/community-tag";
import { Button } from "@components/ui/button";
import { I18NextService } from "@services/I18NextService";
import { PostOrCommentType } from "@utils/types";
import { NoOptionI18nKeys } from "i18next";
import { Component } from "inferno";
import { CommunityTag, MyUserInfo } from "lemmy-js-client";
import { Icon } from "./icon";
import { Offcanvas } from "./offcanvas/offcanvas";
import {
  ALL_TIME_INTERVAL,
  getTimeIntervalLabel,
  Interval,
  TimeIntervalControls,
} from "./time-interval-filter";

type AccordionSection = "tags" | "time";

type FeedFiltersDropdownProps = {
  postOrCommentType?: PostOrCommentType;
  onPostOrCommentTypeChange?: (val: PostOrCommentType) => void;
  tags?: CommunityTag[];
  communityTagId?: number;
  onCommunityTagIdChange?: (id: string) => void;
  time: Interval;
  hideTime?: boolean;
  onTimeIntervalChange: (interval: Interval) => void;
  myUserInfo?: MyUserInfo;
  showPostToggles?: boolean;
  showHidden?: boolean;
  onShowHiddenChange?: (showHidden: boolean) => void;
  showRead?: boolean;
  onHideReadChange?: (hideRead: boolean) => void;
  hidePostsWithMedia?: boolean;
  onHidePostsWithMediaChange?: (hidePostsWithMedia: boolean) => void;
  searchTitleOnly?: boolean;
  onSearchTitleOnlyChange?: (titleOnly: boolean) => void;
  searchUrlOnly?: boolean;
  onSearchUrlOnlyChange?: (urlOnly: boolean) => void;
  onReset: () => void;
  defaultTime?: Interval;
  defaultShowHidden?: boolean;
  defaultShowRead?: boolean;
  defaultHidePostsWithMedia?: boolean;
};

type FeedFiltersState = {
  showMobileSheet: boolean;
  expandedSection: AccordionSection | undefined;
};

export class FeedFiltersDropdown extends Component<
  FeedFiltersDropdownProps,
  FeedFiltersState
> {
  state: FeedFiltersState = {
    showMobileSheet: false,
    expandedSection: undefined,
  };

  render() {
    const hasFilters = hasAvailableFilters(this.props);
    const activeCount = getActiveFilterCount(this.props);
    const badgeText = activeCount > 0 ? activeCount.toString() : undefined;
    const { showMobileSheet, expandedSection } = this.state;

    return hasFilters ? (
      <>
        <div className="d-inline-block d-md-none">
          <Button
            variant="light"
            className="dropdown-toggle"
            icon="sliders"
            text={I18NextService.i18n.t("filters")}
            badgeText={badgeText}
            badgeVariant="primary"
            aria-expanded={showMobileSheet}
            onClick={() => handleToggleMobileSheet(this, true)}
          />
          <Offcanvas
            id="feed-filters-offcanvas"
            className="h-auto"
            placement="bottom"
            title={I18NextService.i18n.t("filters")}
            show={showMobileSheet}
            onClose={() => handleToggleMobileSheet(this, false)}
            bodyClasses="pt-2"
          >
            {showMobileSheet && (
              <FiltersBody
                props={this.props}
                id="mobile"
                isMobile
                activeCount={activeCount}
                expandedSection={expandedSection}
                onToggleSection={section => handleToggleSection(this, section)}
              />
            )}
          </Offcanvas>
        </div>

        <div className="d-none d-md-block dropdown">
          <Button
            variant="light"
            className="dropdown-toggle"
            icon="sliders"
            text={I18NextService.i18n.t("filters")}
            badgeText={badgeText}
            badgeVariant="primary"
            aria-expanded={false}
            data-bs-toggle="dropdown"
            data-bs-auto-close="outside"
          />
          <div className="dropdown-menu dropdown-menu-end shadow-sm p-3 filters-dropdown-menu">
            <FiltersBody
              props={this.props}
              id="desktop"
              isMobile={false}
              activeCount={activeCount}
              expandedSection={expandedSection}
              onToggleSection={section => handleToggleSection(this, section)}
            />
          </div>
        </div>
      </>
    ) : null;
  }
}

type FiltersBodyProps = {
  props: FeedFiltersDropdownProps;
  id: string;
  isMobile: boolean;
  activeCount: number;
  expandedSection: AccordionSection | undefined;
  onToggleSection: (section: AccordionSection) => void;
};

function FiltersBody({
  props,
  id,
  isMobile,
  activeCount,
  expandedSection,
  onToggleSection,
}: FiltersBodyProps) {
  const {
    postOrCommentType,
    onPostOrCommentTypeChange,
    tags,
    communityTagId,
    onCommunityTagIdChange,
    time,
    hideTime = false,
    onTimeIntervalChange,
    myUserInfo,
    showPostToggles = true,
    showHidden,
    onShowHiddenChange,
    showRead,
    onHideReadChange,
    hidePostsWithMedia,
    onHidePostsWithMediaChange,
    searchTitleOnly,
    onSearchTitleOnlyChange,
    searchUrlOnly,
    onSearchUrlOnlyChange,
    onReset,
  } = props;

  const showTypeToggle = !!(postOrCommentType && onPostOrCommentTypeChange);
  const showTags = !!(
    tags &&
    tags.length > 0 &&
    onCommunityTagIdChange &&
    postOrCommentType !== "comment"
  );
  const showSearchToggles = !!(
    onSearchTitleOnlyChange || onSearchUrlOnlyChange
  );
  const showLoggedInToggles = !!(
    myUserInfo &&
    showPostToggles &&
    (onShowHiddenChange || onHideReadChange || onHidePostsWithMediaChange)
  );
  const selectedTag =
    tags && communityTagId
      ? tags.find(t => t.id === communityTagId)
      : undefined;
  const tagLabel = selectedTag
    ? communityTagName(selectedTag)
    : I18NextService.i18n.t("all");
  const isTagsExpanded = expandedSection === "tags";
  const isTimeExpanded = expandedSection === "time";

  return (
    <div className="d-flex flex-column gap-3">
      {!isMobile && (
        <>
          <div className="d-flex align-items-center justify-content-between gap-2">
            <span className="small fw-semibold">
              {I18NextService.i18n.t("filters")}
            </span>
            {activeCount > 0 && <ClearFiltersButton onReset={onReset} />}
          </div>
          <hr className="dropdown-divider my-0" />
        </>
      )}

      {isMobile && !showTypeToggle && activeCount > 0 && (
        <div className="d-flex justify-content-end">
          <ClearFiltersButton onReset={onReset} />
        </div>
      )}

      {showTypeToggle && postOrCommentType && onPostOrCommentTypeChange && (
        <div>
          <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
            <span className="small fw-semibold text-body-secondary">
              {I18NextService.i18n.t("type")}
            </span>
            {isMobile && activeCount > 0 && (
              <ClearFiltersButton onReset={onReset} />
            )}
          </div>
          <div
            className="btn-group btn-group-sm w-100"
            role="group"
            aria-label={I18NextService.i18n.t("type")}
          >
            <Button
              variant={postOrCommentType === "post" ? "secondary" : "light"}
              aria-pressed={postOrCommentType === "post"}
              text={I18NextService.i18n.t("posts")}
              onClick={() => onPostOrCommentTypeChange("post")}
            />
            <Button
              variant={postOrCommentType === "comment" ? "secondary" : "light"}
              aria-pressed={postOrCommentType === "comment"}
              text={I18NextService.i18n.t("comments")}
              onClick={() => onPostOrCommentTypeChange("comment")}
            />
          </div>
        </div>
      )}

      {showTags && tags && onCommunityTagIdChange && (
        <div>
          <Button
            variant="light"
            className="w-100"
            text={I18NextService.i18n.t("tags")}
            secondaryText={tagLabel}
            trailingIcon={isTagsExpanded ? "chevrons-up" : "chevrons-down"}
            aria-expanded={isTagsExpanded}
            aria-controls={`${id}-tags-panel`}
            onClick={() => onToggleSection("tags")}
          />
          {isTagsExpanded && (
            <div
              id={`${id}-tags-panel`}
              className="d-flex flex-wrap gap-1 pt-2"
            >
              <Button
                variant={!communityTagId ? "secondary" : "light"}
                className="mw-100 text-truncate"
                aria-pressed={!communityTagId}
                text={I18NextService.i18n.t("all")}
                onClick={() => onCommunityTagIdChange("0")}
              />
              {tags.map(tag => {
                const isSelected = communityTagId === tag.id;
                return (
                  <Button
                    key={tag.id}
                    variant={isSelected ? "secondary" : "light"}
                    className="mw-100 text-truncate"
                    aria-pressed={isSelected}
                    text={communityTagName(tag)}
                    onClick={() => onCommunityTagIdChange(tag.id.toString())}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {!hideTime && (
        <div>
          <Button
            variant="light"
            className="w-100"
            text={I18NextService.i18n.t("time_filter")}
            secondaryText={getTimeIntervalLabel(time)}
            trailingIcon={isTimeExpanded ? "chevrons-up" : "chevrons-down"}
            aria-expanded={isTimeExpanded}
            aria-controls={`${id}-time-panel`}
            onClick={() => onToggleSection("time")}
          />
          {isTimeExpanded && (
            <div id={`${id}-time-panel`} className="pt-2">
              <TimeIntervalControls
                interval={time}
                onChange={onTimeIntervalChange}
              />
            </div>
          )}
        </div>
      )}

      {(showSearchToggles || showLoggedInToggles) && (
        <div className="d-flex flex-column gap-2">
          {onSearchTitleOnlyChange && (
            <FilterCheckboxRow
              id={`${id}-title-only`}
              label="title_only"
              checked={searchTitleOnly ?? false}
              onChange={onSearchTitleOnlyChange}
            />
          )}
          {onSearchUrlOnlyChange && (
            <FilterCheckboxRow
              id={`${id}-url-only`}
              label="url_only"
              checked={searchUrlOnly ?? false}
              onChange={onSearchUrlOnlyChange}
            />
          )}
          {myUserInfo && showPostToggles && onShowHiddenChange && (
            <FilterCheckboxRow
              id={`${id}-show-hidden`}
              label="show_hidden_posts"
              checked={showHidden ?? false}
              onChange={onShowHiddenChange}
            />
          )}
          {myUserInfo && showPostToggles && onHideReadChange && (
            <FilterCheckboxRow
              id={`${id}-hide-read`}
              label="hide_read_posts"
              checked={!(showRead ?? true)}
              onChange={onHideReadChange}
            />
          )}
          {myUserInfo && showPostToggles && onHidePostsWithMediaChange && (
            <FilterCheckboxRow
              id={`${id}-hide-memes`}
              label="hide_memes"
              description="hide_memes_description"
              checked={hidePostsWithMedia ?? false}
              onChange={onHidePostsWithMediaChange}
            />
          )}
        </div>
      )}
    </div>
  );
}

type FilterCheckboxRowProps = {
  id: string;
  label: NoOptionI18nKeys;
  description?: NoOptionI18nKeys;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

function FilterCheckboxRow({
  id,
  label,
  description,
  checked,
  onChange,
}: FilterCheckboxRowProps) {
  return (
    <div className="form-check mb-0">
      <input
        id={id}
        type="checkbox"
        className="form-check-input"
        checked={checked}
        onChange={e => onChange(e.target.checked)}
      />
      <label className="form-check-label small" htmlFor={id}>
        {I18NextService.i18n.t(label)}
      </label>
      {description && (
        <span
          className="hint--bottom text-muted ms-1"
          data-hint={I18NextService.i18n.t(description)}
          aria-label={I18NextService.i18n.t(description)}
        >
          <Icon icon="help-circle" inline />
        </span>
      )}
    </div>
  );
}

function ClearFiltersButton({ onReset }: { onReset: () => void }) {
  return (
    <Button
      variant="link"
      className="p-0 text-decoration-none"
      text={I18NextService.i18n.t("clear_selection")}
      onClick={onReset}
    />
  );
}

function getActiveFilterCount({
  postOrCommentType,
  communityTagId,
  time,
  hideTime = false,
  myUserInfo,
  showPostToggles = true,
  showHidden = false,
  showRead = true,
  hidePostsWithMedia = false,
  searchTitleOnly = false,
  searchUrlOnly = false,
  defaultTime = ALL_TIME_INTERVAL,
  defaultShowHidden = false,
  defaultShowRead = true,
  defaultHidePostsWithMedia = false,
}: FeedFiltersDropdownProps): number {
  let count = 0;

  if (postOrCommentType === "comment") {
    count += 1;
  }
  if (postOrCommentType !== "comment" && communityTagId) {
    count += 1;
  }
  if (
    !hideTime &&
    (time.num !== defaultTime.num || time.unit !== defaultTime.unit)
  ) {
    count += 1;
  }
  if (searchTitleOnly) {
    count += 1;
  }
  if (searchUrlOnly) {
    count += 1;
  }
  if (myUserInfo && showPostToggles) {
    if (showHidden !== defaultShowHidden) {
      count += 1;
    }
    if (showRead !== defaultShowRead) {
      count += 1;
    }
    if (hidePostsWithMedia !== defaultHidePostsWithMedia) {
      count += 1;
    }
  }

  return count;
}

function handleToggleMobileSheet(i: FeedFiltersDropdown, show: boolean) {
  i.setState({ showMobileSheet: show });
}

function handleToggleSection(
  i: FeedFiltersDropdown,
  section: AccordionSection,
) {
  i.setState(s => ({
    expandedSection: s.expandedSection === section ? undefined : section,
  }));
}

function hasAvailableFilters(props: FeedFiltersDropdownProps): boolean {
  const {
    postOrCommentType,
    onPostOrCommentTypeChange,
    tags,
    onCommunityTagIdChange,
    hideTime = false,
    myUserInfo,
    showPostToggles = true,
    onShowHiddenChange,
    onHideReadChange,
    onHidePostsWithMediaChange,
    onSearchTitleOnlyChange,
    onSearchUrlOnlyChange,
  } = props;

  const showTypeToggle = !!(postOrCommentType && onPostOrCommentTypeChange);
  const showTags = !!(
    tags &&
    tags.length > 0 &&
    onCommunityTagIdChange &&
    postOrCommentType !== "comment"
  );
  const showTime = !hideTime;
  const showSearchToggles = !!(
    onSearchTitleOnlyChange || onSearchUrlOnlyChange
  );
  const showLoggedInToggles = !!(
    myUserInfo &&
    showPostToggles &&
    (onShowHiddenChange || onHideReadChange || onHidePostsWithMediaChange)
  );

  return (
    showTypeToggle ||
    showTags ||
    showTime ||
    showSearchToggles ||
    showLoggedInToggles
  );
}
