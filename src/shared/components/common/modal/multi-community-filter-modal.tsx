import { I18NextService } from "@services/I18NextService";
import { randomStr } from "@utils/helpers";
import { MyUserInfo } from "lemmy-js-client";
import {
  ALL_TIME_INTERVAL,
  Interval,
  TimeIntervalControls,
} from "../time-interval-filter";
import { FilterCheckboxRow, FilterModal } from "./filter-modal";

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

export function MultiCommunityFilterModal({
  time,
  hideTime = false,
  onTimeIntervalChange,
  myUserInfo,
  showHidden,
  onShowHiddenChange,
  onReset,
  defaultTime = ALL_TIME_INTERVAL,
}: MultiCommunityFilterModalProps) {
  const showLoggedInToggles = !!myUserInfo;
  const hasFilters = !hideTime || showLoggedInToggles;

  const isTimeActive =
    !hideTime &&
    (time.num !== defaultTime.num || time.unit !== defaultTime.unit);
  const activeCount =
    (isTimeActive ? 1 : 0) + (showLoggedInToggles && showHidden ? 1 : 0);
  const showHiddenId = `multi-show-hidden-${randomStr()}`;

  return hasFilters ? (
    <FilterModal activeCount={activeCount} onReset={onReset}>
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
          id={showHiddenId}
          label="show_hidden_posts"
          checked={showHidden}
          onChange={onShowHiddenChange}
        />
      )}
    </FilterModal>
  ) : null;
}
