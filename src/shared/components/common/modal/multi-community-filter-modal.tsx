import { modalMixin } from "@components/mixins/modal-mixin";
import { I18NextService } from "@services/I18NextService";
import { randomStr } from "@utils/helpers";
import { Component, RefObject, createRef } from "inferno";
import { MyUserInfo } from "lemmy-js-client";
import {
  ALL_TIME_INTERVAL,
  Interval,
  TimeIntervalControls,
} from "../time-interval-filter";
import {
  FilterCheckboxRow,
  FilterModalHeader,
  FilterModalTrigger,
} from "./filter-modal";

type MultiCommunityFilterModalProps = {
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
  show: boolean;
};

export class MultiCommunityFilterModal extends Component<
  MultiCommunityFilterModalProps,
  MultiCommunityFilterModalState
> {
  readonly modalId = `multi-filter-modal-${randomStr()}`;
  state: MultiCommunityFilterModalState = {
    show: false,
  };

  render() {
    const {
      time,
      hideTime = false,
      myUserInfo,
      showHidden,
      defaultTime = ALL_TIME_INTERVAL,
    } = this.props;

    const showLoggedInToggles = !!myUserInfo;
    const hasFilters = !hideTime || showLoggedInToggles;

    const isTimeActive =
      !hideTime &&
      (time.num !== defaultTime.num || time.unit !== defaultTime.unit);
    const activeCount =
      (isTimeActive ? 1 : 0) + (showLoggedInToggles && showHidden ? 1 : 0);

    return hasFilters ? (
      <>
        <FilterModalTrigger
          activeCount={activeCount}
          onClick={() => handleOpenModal(this)}
        />
        <MultiCommunityFilterDialog
          modalId={this.modalId}
          show={this.state.show}
          activeCount={activeCount}
          filterProps={this.props}
          onClose={() => handleCloseModal(this)}
        />
      </>
    ) : null;
  }
}

type MultiCommunityFilterDialogProps = {
  modalId: string;
  show: boolean;
  activeCount: number;
  filterProps: MultiCommunityFilterModalProps;
  onClose: () => void;
};

@modalMixin
class MultiCommunityFilterDialog extends Component<
  MultiCommunityFilterDialogProps,
  object
> {
  readonly modalDivRef: RefObject<HTMLDivElement>;
  readonly showHiddenId = `multi-show-hidden-${randomStr()}`;

  constructor(props: MultiCommunityFilterDialogProps, context: object) {
    super(props, context);
    this.modalDivRef = createRef();
  }

  handleHide() {
    this.props.onClose();
  }

  render() {
    const { modalId, activeCount, filterProps } = this.props;
    const {
      time,
      hideTime = false,
      onTimeIntervalChange,
      myUserInfo,
      showHidden,
      onShowHiddenChange,
      onReset,
    } = filterProps;

    const titleId = `${modalId}-title`;
    const showLoggedInToggles = !!myUserInfo;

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
              {!hideTime && (
                <div>
                  <div className="small fw-semibold text-body-secondary mb-2">
                    {I18NextService.i18n.t("time_filter")}
                  </div>
                  <TimeIntervalControls
                    interval={time}
                    onChange={onTimeIntervalChange}
                  />
                </div>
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
    );
  }
}

function handleOpenModal(i: MultiCommunityFilterModal) {
  i.setState({ show: true });
}

function handleCloseModal(i: MultiCommunityFilterModal) {
  i.setState({ show: false });
}
