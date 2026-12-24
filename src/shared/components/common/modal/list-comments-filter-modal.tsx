import { modalMixin } from "@components/mixins/modal-mixin";
import { I18NextService } from "@services/I18NextService";
import { randomStr } from "@utils/helpers";
import { Component, RefObject, createRef } from "inferno";
import {
  ALL_TIME_INTERVAL,
  Interval,
  TimeIntervalControls,
} from "../time-interval-filter";
import { FilterModalHeader, FilterModalTrigger } from "./filter-modal";

type ListCommentsFilterModalProps = {
  time: Interval;
  hideTime?: boolean;
  onTimeIntervalChange: (interval: Interval) => void;
  onReset: () => void;
  defaultTime?: Interval;
};

type ListCommentsFilterModalState = {
  show: boolean;
};

export class ListCommentsFilterModal extends Component<
  ListCommentsFilterModalProps,
  ListCommentsFilterModalState
> {
  readonly modalId = `comments-filter-modal-${randomStr()}`;
  state: ListCommentsFilterModalState = {
    show: false,
  };

  render() {
    const {
      time,
      hideTime = false,
      onTimeIntervalChange,
      onReset,
      defaultTime = ALL_TIME_INTERVAL,
    } = this.props;

    const isTimeActive =
      !hideTime &&
      (time.num !== defaultTime.num || time.unit !== defaultTime.unit);
    const activeCount = isTimeActive ? 1 : 0;

    return !hideTime ? (
      <>
        <FilterModalTrigger
          activeCount={activeCount}
          onClick={() => handleOpenModal(this)}
        />
        <ListCommentsFilterDialog
          modalId={this.modalId}
          show={this.state.show}
          activeCount={activeCount}
          time={time}
          onTimeIntervalChange={onTimeIntervalChange}
          onReset={onReset}
          onClose={() => handleCloseModal(this)}
        />
      </>
    ) : null;
  }
}

type ListCommentsFilterDialogProps = {
  modalId: string;
  show: boolean;
  activeCount: number;
  time: Interval;
  onTimeIntervalChange: (interval: Interval) => void;
  onReset: () => void;
  onClose: () => void;
};

@modalMixin
class ListCommentsFilterDialog extends Component<
  ListCommentsFilterDialogProps,
  object
> {
  readonly modalDivRef: RefObject<HTMLDivElement>;

  constructor(props: ListCommentsFilterDialogProps, context: object) {
    super(props, context);
    this.modalDivRef = createRef();
  }

  handleHide() {
    this.props.onClose();
  }

  render() {
    const { modalId, activeCount, time, onTimeIntervalChange, onReset } =
      this.props;
    const titleId = `${modalId}-title`;

    return (
      <div
        className="modal fade"
        id={modalId}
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
              <div>
                <div className="small fw-semibold text-body-secondary mb-2">
                  {I18NextService.i18n.t("time_filter")}
                </div>
                <TimeIntervalControls
                  interval={time}
                  onChange={onTimeIntervalChange}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

function handleOpenModal(i: ListCommentsFilterModal) {
  i.setState({ show: true });
}

function handleCloseModal(i: ListCommentsFilterModal) {
  i.setState({ show: false });
}
