import { modalMixin } from "@components/mixins/modal-mixin";
import { randomStr } from "@utils/helpers";
import { Component, RefObject, createRef } from "inferno";
import { ALL_TIME_INTERVAL, Interval } from "../time-interval-filter";
import {
  FilterModalHeader,
  FilterModalTrigger,
  TimeFilterAccordion,
} from "./filter-modal";

type ListCommentsFilterModalProps = {
  show?: boolean;
  time: Interval;
  hideTime?: boolean;
  onTimeIntervalChange: (interval: Interval) => void;
  onReset: () => void;
  defaultTime?: Interval;
};

type ListCommentsFilterModalState = {
  timeExpanded: boolean;
};

@modalMixin
export class ListCommentsFilterModal extends Component<
  ListCommentsFilterModalProps,
  ListCommentsFilterModalState
> {
  readonly modalDivRef: RefObject<HTMLDivElement>;
  readonly modalId = `comments-filter-modal-${randomStr()}`;
  readonly panelId = `comments-time-panel-${randomStr()}`;
  state: ListCommentsFilterModalState = {
    timeExpanded: true,
  };

  constructor(props: ListCommentsFilterModalProps, context: object) {
    super(props, context);
    this.modalDivRef = createRef();
  }

  render() {
    const {
      time,
      hideTime = false,
      onTimeIntervalChange,
      onReset,
      defaultTime = ALL_TIME_INTERVAL,
    } = this.props;

    const titleId = `${this.modalId}-title`;
    const isTimeActive =
      !hideTime &&
      (time.num !== defaultTime.num || time.unit !== defaultTime.unit);
    const activeCount = isTimeActive ? 1 : 0;

    return !hideTime ? (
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
                <TimeFilterAccordion
                  panelId={this.panelId}
                  interval={time}
                  isExpanded={this.state.timeExpanded}
                  onToggle={() => handleToggleTime(this)}
                  onChange={onTimeIntervalChange}
                />
              </div>
            </div>
          </div>
        </div>
      </>
    ) : null;
  }
}

function handleToggleTime(i: ListCommentsFilterModal) {
  i.setState(s => ({ timeExpanded: !s.timeExpanded }));
}
