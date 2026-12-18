import { I18NextService } from "@services/index";
import classNames from "classnames";
import { NoOptionI18nKeys } from "i18next";
import { InfernoNode, RefObject } from "inferno";
import { Icon, IconType } from "./icon";

export type FilterOption<T extends string> = {
  value: T;
  i18n?: NoOptionI18nKeys;
  // Use this to override i18n
  noI18n?: string;
  // An optional background-color
  bgColor?: string;
  className?: string;
  icon?: IconType;
};

type FilterChipDropdownProps<T extends string> = {
  allOptions: FilterOption<T>[];
  currentOption: FilterOption<T> | undefined;
  label?: NoOptionI18nKeys;
  icon?: IconType;
  header?: NoOptionI18nKeys;
  hideButtonText?: boolean;
  onSelect: (val: T) => void;
  className?: string;
  children?: InfernoNode;
  buttonRef?: RefObject<HTMLButtonElement>;
  autoClose?: "true" | "false" | "outside" | "inside";
  noCurrentText?: string;
};

export function FilterChipDropdown<T extends string>({
  allOptions,
  currentOption,
  label,
  header,
  icon,
  hideButtonText = false,
  onSelect,
  className,
  children,
  buttonRef,
  autoClose,
  noCurrentText = "",
}: FilterChipDropdownProps<T>) {
  const labelTitle = label ? `${I18NextService.i18n.t(label)}: ` : "";
  const buttonTitle =
    labelTitle +
    ((currentOption && filterOptioni18nStr(currentOption)) || noCurrentText);
  const triggerIcon = currentOption?.icon ?? icon;
  return (
    <div className="dropdown">
      <div className="btn-group d-block">
        <button
          ref={buttonRef}
          className={classNames(
            "dropdown-toggle btn btn-sm btn-light border-light-subtle d-inline-flex align-items-center",
            className,
          )}
          type="button"
          aria-expanded={false}
          aria-label={hideButtonText ? buttonTitle : undefined}
          title={hideButtonText ? buttonTitle : undefined}
          data-bs-toggle="dropdown"
          data-bs-auto-close={autoClose}
        >
          {triggerIcon && (
            <Icon
              icon={triggerIcon}
              classes={classNames(
                "icon-inline",
                hideButtonText ? "me-1" : "me-2",
              )}
            />
          )}
          {!hideButtonText && buttonTitle}
        </button>

        <ul className="dropdown-menu shadow-sm">
          {header && (
            <li>
              <h6 className="dropdown-header small fw-semibold py-1">
                {I18NextService.i18n.t(header)}
              </h6>
            </li>
          )}
          {allOptions.map(opt => {
            const isSelected = currentOption?.value === opt.value;
            return (
              <li key={opt.value}>
                <button
                  className={classNames(
                    "dropdown-item small d-flex align-items-center justify-content-between gap-2",
                    opt.bgColor && `text-bg-${opt.bgColor}`,
                    opt.className,
                    {
                      "fw-semibold": isSelected,
                    },
                  )}
                  value={opt.value}
                  type="button"
                  aria-current={isSelected ? "true" : undefined}
                  onClick={() => onSelect(opt.value)}
                >
                  <span className="d-inline-flex align-items-center gap-2">
                    {opt.icon && (
                      <Icon
                        icon={opt.icon}
                        classes="icon-inline flex-shrink-0"
                      />
                    )}
                    <span>{filterOptioni18nStr(opt)}</span>
                  </span>
                  {isSelected && (
                    <span className="flex-shrink-0 text-xs" aria-hidden="true">
                      <Icon icon="check" />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
          {children && (
            <>
              <li>
                <hr className="dropdown-divider my-1" />
              </li>
              <li>{children}</li>
            </>
          )}
        </ul>
      </div>
    </div>
  );
}

function filterOptioni18nStr<T extends string>(
  option: FilterOption<T>,
): string {
  return option.noI18n
    ? option.noI18n
    : I18NextService.i18n.t(option.i18n ?? (option.value as NoOptionI18nKeys));
}
