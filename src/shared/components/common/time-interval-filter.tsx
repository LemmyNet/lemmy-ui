import { Button } from "@components/ui/button";
import { Input } from "@components/ui/input";
import { Label } from "@components/ui/label";
import { randomStr } from "@utils/helpers";
import { NoOptionI18nKeys } from "i18next";
import { Component, createRef } from "inferno";
import { I18NextService } from "../../services";
import { FilterChipDropdown } from "./filter-chip-dropdown";

export type IntervalUnit = NoOptionI18nKeys &
  ("seconds" | "minutes" | "hours" | "days" | "weeks" | "months" | "years");

export type Interval = {
  num: number;
  unit: IntervalUnit;
};

const intervalRegex = /^(?<num>[0-9.]+)(?<unit>[^0-9]+)$/;

export function intervalFromQuery(query: `${number}${IntervalUnit}`): Interval {
  const { groups: { num, unit } = { ...ALL_TIME_INTERVAL } } =
    intervalRegex.exec(query) ?? {};
  return { num: Number(num), unit: unit as IntervalUnit };
}

export function intervalToQuery(interval: Interval) {
  return `${interval.num}${interval.unit}`;
}

export function intervalToSeconds(interval: Interval): number {
  const num = interval.num ?? 0;
  const mult =
    TIME_RANGE_CONVERSIONS.find(t => t.unit === interval.unit)?.num ?? 1;
  const secs = num * mult;
  return secs;
}

type Props = {
  interval: Interval;
  onChange: (interval: Interval) => void;
};

export const ALL_TIME_INTERVAL: Interval = { unit: "days", num: 0 };

const TIME_RANGE_PRESETS: Interval[] = [
  { ...ALL_TIME_INTERVAL },
  { num: 1, unit: "hours" },
  { num: 6, unit: "hours" },
  { num: 12, unit: "hours" },
  { num: 1, unit: "days" },
  { num: 1, unit: "weeks" },
  { num: 1, unit: "months" },
  { num: 3, unit: "months" },
  { num: 6, unit: "months" },
  { num: 1, unit: "years" },
];

const TIME_RANGE_CONVERSIONS: Interval[] = [
  { num: 1, unit: "seconds" },
  { num: 60, unit: "minutes" },
  { num: 60 * 60, unit: "hours" },
  { num: 60 * 60 * 24, unit: "days" },
  { num: 60 * 60 * 24 * 7, unit: "weeks" },
  { num: 60 * 60 * 24 * 31, unit: "months" },
  { num: 60 * 60 * 24 * 365, unit: "years" },
];

const TIME_RANGE_UNITS: IntervalUnit[] = TIME_RANGE_CONVERSIONS.map(
  c => c.unit,
);

export function getTimeIntervalLabel(interval: Interval): string {
  return interval.num === 0
    ? I18NextService.i18n.t("all_time")
    : I18NextService.i18n.t(`n_${interval.unit}`, {
        count: interval.num,
        formattedCount: interval.num,
      });
}

type CustomTimeFormProps = {
  interval: Interval;
  onChange: (interval: Interval) => void;
  inputId?: string;
};

type CustomTimeFormState = {
  customInterval?: Interval;
};

export class CustomTimeIntervalForm extends Component<
  CustomTimeFormProps,
  CustomTimeFormState
> {
  state: CustomTimeFormState = {};

  render() {
    const { interval, inputId } = this.props;
    const customInterval = this.state.customInterval ?? interval;

    return (
      <form
        className="input-group input-group-sm flex-nowrap"
        onSubmit={e => {
          e.preventDefault();
          handleCustomSubmit(this, customInterval);
        }}
      >
        <Input
          id={inputId}
          type="number"
          min={0}
          className="border-light-subtle interval-filter-input"
          aria-label={I18NextService.i18n.t("time_interval")}
          value={customInterval.num}
          onInput={e =>
            handleCustomIntervalNumberInput(
              this,
              customInterval,
              e.target.value,
            )
          }
        />
        <select
          className="form-select form-select-sm border-light-subtle"
          aria-label={I18NextService.i18n.t("time_unit")}
          value={customInterval.unit}
          onChange={e =>
            handleCustomUnitChange(
              this,
              customInterval,
              e.target.value as IntervalUnit,
            )
          }
        >
          {TIME_RANGE_UNITS.map(u => (
            <option key={u} value={u}>
              {I18NextService.i18n.t(u)}
            </option>
          ))}
        </select>
        <Button
          type="submit"
          variant="primary"
          text={I18NextService.i18n.t("update")}
        />
      </form>
    );
  }
}

export class TimeIntervalControls extends Component<Props> {
  render() {
    const { interval, onChange } = this.props;
    const { num, unit } = interval;
    const customInputId = `custom-time-input-${randomStr()}`;

    return (
      <div className="d-flex flex-column gap-2">
        <div className="row row-cols-2 row-cols-sm-3 g-1">
          {TIME_RANGE_PRESETS.map((preset, index) => {
            const isSelected = preset.num === num && preset.unit === unit;
            return (
              <div className="col" key={index}>
                <Button
                  variant={isSelected ? "secondary" : "light"}
                  className="w-100 text-truncate"
                  aria-pressed={isSelected}
                  text={getTimeIntervalLabel(preset)}
                  onClick={() => onChange(preset)}
                />
              </div>
            );
          })}
        </div>
        <div>
          <Label
            htmlFor={customInputId}
            text={I18NextService.i18n.t("custom_time")}
            className="text-body-secondary"
          />
          <CustomTimeIntervalForm
            inputId={customInputId}
            interval={interval}
            onChange={onChange}
          />
        </div>
      </div>
    );
  }
}

export class TimeIntervalFilter extends Component<Props> {
  buttonRef = createRef<HTMLButtonElement>();

  render() {
    const { interval } = this.props;
    const { num, unit } = interval;

    const allOptions = TIME_RANGE_PRESETS.map((preset, index) => ({
      value: index.toString(),
      noI18n: getTimeIntervalLabel(preset),
      interval: preset,
    }));
    const currentOption = allOptions.find(
      option => option.interval.num === num && option.interval.unit === unit,
    );

    return (
      <FilterChipDropdown
        buttonRef={this.buttonRef}
        label="time_filter"
        allOptions={allOptions}
        currentOption={currentOption}
        onSelect={value => {
          const selected = allOptions.find(
            option => option.value === value,
          )?.interval;
          if (selected) {
            handleIntervalChange(this, selected);
          }
        }}
        autoClose="outside"
        noCurrentText={I18NextService.i18n.t(`n_${unit}`, {
          count: num,
          formattedCount: num,
        })}
      >
        <div className="dropdown-header small py-1">
          {I18NextService.i18n.t("custom_time")}
        </div>
        <div className="dropdown-item-text">
          <CustomTimeIntervalForm
            interval={interval}
            onChange={selected => handleIntervalChange(this, selected)}
          />
        </div>
      </FilterChipDropdown>
    );
  }
}

function handleCustomIntervalNumberInput(
  i: CustomTimeIntervalForm,
  current: Interval,
  rawValue: string,
) {
  const nextNum = Number(rawValue);
  if (!Number.isNaN(nextNum) && nextNum >= 0) {
    i.setState({
      customInterval: {
        num: nextNum,
        unit: current.unit,
      },
    });
  }
}

function handleCustomUnitChange(
  i: CustomTimeIntervalForm,
  current: Interval,
  unit: IntervalUnit,
) {
  i.setState({
    customInterval: {
      num: current.num,
      unit,
    },
  });
}

function handleCustomSubmit(i: CustomTimeIntervalForm, interval: Interval) {
  i.setState({ customInterval: undefined });
  i.props.onChange(interval);
}

function handleIntervalChange(i: TimeIntervalFilter, interval: Interval) {
  if (i.buttonRef.current?.getAttribute("aria-expanded") === "true") {
    i.buttonRef.current?.click();
  }
  i.props.onChange(interval);
}

export function secondsToLargestInterval(
  seconds?: number,
): Interval | undefined {
  if (seconds === undefined) {
    return undefined;
  }
  let bestInterval = TIME_RANGE_CONVERSIONS[0];
  for (const interval of TIME_RANGE_CONVERSIONS) {
    if (seconds >= (interval.num ?? 1)) {
      bestInterval = interval;
    }
  }
  return {
    num: Math.floor(seconds / (bestInterval.num ?? 1)),
    unit: bestInterval.unit,
  };
}
