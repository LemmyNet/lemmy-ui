import { communityTagName } from "@components/community/community-tag";
import { modalMixin } from "@components/mixins/modal-mixin";
import { Button } from "@components/ui/button";
import { I18NextService } from "@services/I18NextService";
import { randomStr } from "@utils/helpers";
import { Component, RefObject, createRef } from "inferno";
import { CommunityTag, MyUserInfo } from "lemmy-js-client";
import { ALL_TIME_INTERVAL, Interval } from "../time-interval-filter";
import {
  FilterCheckboxRow,
  FilterModalHeader,
  FilterModalTrigger,
  TimeFilterAccordion,
} from "./filter-modal";

type AccordionSection = "tags" | "time";

type ListPostsFilterModalProps = {
  show?: boolean;
  tags?: CommunityTag[];
  communityTagId?: number;
  onCommunityTagIdChange: (id: string) => void;
  time: Interval;
  hideTime?: boolean;
  onTimeIntervalChange: (interval: Interval) => void;
  myUserInfo?: MyUserInfo;
  showHidden: boolean;
  onShowHiddenChange: (showHidden: boolean) => void;
  showRead: boolean;
  onHideReadChange: (hideRead: boolean) => void;
  hidePostsWithMedia?: boolean;
  onHidePostsWithMediaChange: (hidePostsWithMedia: boolean) => void;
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

type ListPostsFilterModalState = {
  expandedSection: AccordionSection | undefined;
};

@modalMixin
export class ListPostsFilterModal extends Component<
  ListPostsFilterModalProps,
  ListPostsFilterModalState
> {
  readonly modalDivRef: RefObject<HTMLDivElement>;
  readonly modalId = `posts-filter-modal-${randomStr()}`;
  readonly idPrefix = `posts-filter-${randomStr()}`;
  state: ListPostsFilterModalState;

  constructor(props: ListPostsFilterModalProps, context: object) {
    super(props, context);
    this.modalDivRef = createRef();
    this.state = {
      expandedSection: props.hideTime ? "tags" : "time",
    };
  }

  render() {
    const {
      tags,
      communityTagId,
      onCommunityTagIdChange,
      time,
      hideTime = false,
      onTimeIntervalChange,
      myUserInfo,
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
    } = this.props;

    const titleId = `${this.modalId}-title`;
    const showTags = !!(tags && tags.length > 0);
    const showSearchToggles = !!(
      onSearchTitleOnlyChange || onSearchUrlOnlyChange
    );
    const showLoggedInToggles = !!myUserInfo;
    const hasFilters =
      showTags || !hideTime || showSearchToggles || showLoggedInToggles;

    const selectedTag =
      tags && communityTagId
        ? tags.find(t => t.id === communityTagId)
        : undefined;
    const tagLabel = selectedTag
      ? communityTagName(selectedTag)
      : I18NextService.i18n.t("all");
    const { expandedSection } = this.state;
    const isTagsExpanded = expandedSection === "tags";
    const isTimeExpanded = expandedSection === "time";
    const activeCount = getActivePostFilterCount(this.props);

    return hasFilters ? (
      <>
        <FilterModalTrigger activeCount={activeCount} modalId={this.modalId} />
        <div
          className="modal fade"
          id={this.modalId}
          tabIndex={-1}
          aria-hidden
          aria-labelledby={titleId}
          ref={this.modalDivRef}
        >
          <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content">
              <FilterModalHeader
                titleId={titleId}
                activeCount={activeCount}
                onReset={onReset}
              />
              <div className="modal-body d-flex flex-column gap-3">
                {showTags && tags && (
                  <div>
                    <Button
                      variant="light"
                      className="w-100"
                      text={I18NextService.i18n.t("tags")}
                      secondaryText={tagLabel}
                      trailingIcon={
                        isTagsExpanded ? "chevrons-up" : "chevrons-down"
                      }
                      aria-expanded={isTagsExpanded}
                      aria-controls={`${this.idPrefix}-tags-panel`}
                      onClick={() => handleToggleSection(this, "tags")}
                    />
                    {isTagsExpanded && (
                      <div
                        id={`${this.idPrefix}-tags-panel`}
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
                              onClick={() =>
                                onCommunityTagIdChange(tag.id.toString())
                              }
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {!hideTime && (
                  <TimeFilterAccordion
                    panelId={`${this.idPrefix}-time-panel`}
                    interval={time}
                    isExpanded={isTimeExpanded}
                    onToggle={() => handleToggleSection(this, "time")}
                    onChange={onTimeIntervalChange}
                  />
                )}

                {(showSearchToggles || showLoggedInToggles) && (
                  <div className="d-flex flex-column gap-2">
                    {onSearchTitleOnlyChange && (
                      <FilterCheckboxRow
                        id={`${this.idPrefix}-title-only`}
                        label="title_only"
                        checked={searchTitleOnly ?? false}
                        onChange={onSearchTitleOnlyChange}
                      />
                    )}
                    {onSearchUrlOnlyChange && (
                      <FilterCheckboxRow
                        id={`${this.idPrefix}-url-only`}
                        label="url_only"
                        checked={searchUrlOnly ?? false}
                        onChange={onSearchUrlOnlyChange}
                      />
                    )}
                    {showLoggedInToggles && (
                      <>
                        <FilterCheckboxRow
                          id={`${this.idPrefix}-show-hidden`}
                          label="show_hidden_posts"
                          checked={showHidden}
                          onChange={onShowHiddenChange}
                        />
                        <FilterCheckboxRow
                          id={`${this.idPrefix}-hide-read`}
                          label="hide_read_posts"
                          checked={!showRead}
                          onChange={onHideReadChange}
                        />
                        <FilterCheckboxRow
                          id={`${this.idPrefix}-hide-memes`}
                          label="hide_memes"
                          description="hide_memes_description"
                          checked={hidePostsWithMedia ?? false}
                          onChange={onHidePostsWithMediaChange}
                        />
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </>
    ) : null;
  }
}

function getActivePostFilterCount({
  communityTagId,
  time,
  hideTime = false,
  myUserInfo,
  showHidden,
  showRead,
  hidePostsWithMedia = false,
  searchTitleOnly = false,
  searchUrlOnly = false,
  defaultTime = ALL_TIME_INTERVAL,
  defaultShowHidden = false,
  defaultShowRead = true,
  defaultHidePostsWithMedia = false,
}: ListPostsFilterModalProps): number {
  let count = 0;

  if (communityTagId) {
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
  if (myUserInfo) {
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

function handleToggleSection(
  i: ListPostsFilterModal,
  section: AccordionSection,
) {
  i.setState(s => ({
    expandedSection: s.expandedSection === section ? undefined : section,
  }));
}
