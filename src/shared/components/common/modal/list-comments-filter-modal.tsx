import { I18NextService } from "@services/I18NextService";
import {
  ALL_TIME_INTERVAL,
  Interval,
  TimeIntervalControls,
} from "../time-interval-filter";
import { FilterModal } from "./filter-modal";

type ListCommentsFilterModalProps = {
  time: Interval;
  hideTime?: boolean;
  onTimeIntervalChange: (interval: Interval) => void;
  onReset: () => void;
  defaultTime?: Interval;
};

export function ListCommentsFilterModal({
  time,
  hideTime = false,
  onTimeIntervalChange,
  onReset,
  defaultTime = ALL_TIME_INTERVAL,
}: ListCommentsFilterModalProps) {
  const isTimeActive =
    !hideTime &&
    (time.num !== defaultTime.num || time.unit !== defaultTime.unit);
  const activeCount = isTimeActive ? 1 : 0;

  return !hideTime ? (
    <FilterModal activeCount={activeCount} onReset={onReset}>
      <div>
        <div className="small fw-semibold text-body-secondary mb-2">
          {I18NextService.i18n.t("time_filter")}
        </div>
        <TimeIntervalControls interval={time} onChange={onTimeIntervalChange} />
      </div>
    </FilterModal>
  ) : null;
}
