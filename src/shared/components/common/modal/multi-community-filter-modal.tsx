import { modalMixin } from "@components/mixins/modal-mixin";
import { randomStr } from "@utils/helpers";
import { Component, RefObject, createRef } from "inferno";
import { MyUserInfo } from "lemmy-js-client";
import { ALL_TIME_INTERVAL, Interval } from "../time-interval-filter";
import {
  FilterCheckboxRow,
  FilterModalHeader,
  FilterModalTrigger,
  TimeFilterAccordion,
} from "./filter-modal";

type MultiCommunityFilterModalProps = {
  show?: boolean;
  time: Interval;
  hideTime?: boolean;
  onTimeIntervalChange: (interval: Interval) => void;
  myUserInfo?: MyUserInfo;
  showHidden: boolean;
  onShowHiddenChange: (showHidden: boolean) => void;
  onReset: () => void;
  defaultTime?: Interval;
};

type MultiCommunityFilterModalState = {
  timeExpanded: boolean;
};

@modalMixin
export class MultiCommunityFilterModal extends Component<
  MultiCommunityFilterModalProps,
  MultiCommunityFilterModalState
> {
  readonly modalDivRef: RefObject<HTMLDivElement>;
  readonly modalId = `multi-filter-modal-${randomStr()}`;
  readonly panelId = `multi-time-panel-${randomStr()}`;
  readonly showHiddenId = `multi-show-hidden-${randomStr()}`;
  state: MultiCommunityFilterModalState = {
    timeExpanded: true,
  };

  constructor(props: MultiCommunityFilterModalProps, context: object) {
    super(props, context);
    this.modalDivRef = createRef();
  }

  render() {
    const {
      time,
      hideTime = false,
      onTimeIntervalChange,
      myUserInfo,
      showHidden,
      onShowHiddenChange,
      onReset,
      defaultTime = ALL_TIME_INTERVAL,
    } = this.props;

    const titleId = `${this.modalId}-title`;
    const showLoggedInToggles = !!myUserInfo;
    const hasFilters = !hideTime || showLoggedInToggles;

    const isTimeActive =
      !hideTime &&
      (time.num !== defaultTime.num || time.unit !== defaultTime.unit);
    const activeCount =
      (isTimeActive ? 1 : 0) + (showLoggedInToggles && showHidden ? 1 : 0);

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
                {!hideTime && (
                  <TimeFilterAccordion
                    panelId={this.panelId}
                    interval={time}
                    isExpanded={this.state.timeExpanded}
                    onToggle={() => handleToggleTime(this)}
                    onChange={onTimeIntervalChange}
                  />
                )}
                {showLoggedInToggles && (
                  <FilterCheckboxRow
                    id={this.showHiddenId}
                    label="show_hidden_posts"
                    checked={showHidden}
                    onChange={onShowHiddenChange}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </>
    ) : null;
  }
}

function handleToggleTime(i: MultiCommunityFilterModal) {
  i.setState(s => ({ timeExpanded: !s.timeExpanded }));
}
