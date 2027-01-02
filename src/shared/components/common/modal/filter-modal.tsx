import { Button } from "@components/ui/button";
import { I18NextService } from "@services/I18NextService";
import { NoOptionI18nKeys } from "i18next";
import { Icon } from "../icon";
import {
  getTimeIntervalLabel,
  Interval,
  TimeIntervalControls,
} from "../time-interval-filter";

type FilterModalTriggerProps = {
  activeCount: number;
  modalId: string;
};

export function FilterModalTrigger({
  activeCount,
  modalId,
}: FilterModalTriggerProps) {
  const badgeText = activeCount > 0 ? activeCount.toString() : undefined;

  return (
    <Button
      variant="light"
      icon="sliders"
      text={I18NextService.i18n.t("filters")}
      badgeText={badgeText}
      badgeVariant="primary"
      data-bs-toggle="modal"
      data-bs-target={`#${modalId}`}
    />
  );
}

type FilterModalHeaderProps = {
  titleId: string;
  activeCount: number;
  onReset: () => void;
};

export function FilterModalHeader({
  titleId,
  activeCount,
  onReset,
}: FilterModalHeaderProps) {
  return (
    <header className="modal-header">
      <h5 className="modal-title fs-6 fw-semibold" id={titleId}>
        {I18NextService.i18n.t("filters")}
      </h5>
      <div className="d-flex align-items-center gap-3 ms-auto">
        {activeCount > 0 && (
          <Button
            variant="link"
            className="p-0 text-decoration-none"
            text={I18NextService.i18n.t("clear_selection")}
            onClick={onReset}
          />
        )}
        <button
          type="button"
          className="btn-close m-0"
          data-bs-dismiss="modal"
          aria-label={I18NextService.i18n.t("close")}
        />
      </div>
    </header>
  );
}

type TimeFilterAccordionProps = {
  panelId: string;
  interval: Interval;
  isExpanded: boolean;
  onToggle: () => void;
  onChange: (interval: Interval) => void;
};

export function TimeFilterAccordion({
  panelId,
  interval,
  isExpanded,
  onToggle,
  onChange,
}: TimeFilterAccordionProps) {
  return (
    <div>
      <Button
        variant="light"
        className="w-100"
        text={I18NextService.i18n.t("time_filter")}
        secondaryText={getTimeIntervalLabel(interval)}
        trailingIcon={isExpanded ? "chevrons-up" : "chevrons-down"}
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={onToggle}
      />
      {isExpanded && (
        <div id={panelId} className="pt-2">
          <TimeIntervalControls interval={interval} onChange={onChange} />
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

export function FilterCheckboxRow({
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
