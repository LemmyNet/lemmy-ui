import { I18NextService } from "@services/index";
import { randomStr } from "@utils/helpers";
import classNames from "classnames";
import { NoOptionI18nKeys } from "i18next";
import { RefObject } from "inferno";
import { InfernoNode } from "inferno";
import { Icon } from "./icon";

export type FilterOption<T extends string> = {
  value: T;
  i18n?: NoOptionI18nKeys;
  // Use this to override i18n
  noI18n?: string;
  // An optional background-color
  bgColor?: string;
};

type FilterChipDropdownProps<T extends string> = {
  allOptions: FilterOption<T>[];
  currentOption: FilterOption<T> | undefined;
  label?: NoOptionI18nKeys;
  icon?: string;
  onSelect: (val: T) => void;
  className?: string;
  menuClassName?: string;
  itemClassName?: string;
  children?: InfernoNode;
  buttonRef?: RefObject<HTMLButtonElement>;
  autoClose?: "true" | "false" | "outside" | "inside";
  noCurrentText?: string;
};

export function FilterChipDropdown<T extends string>({
  allOptions,
  currentOption,
  label,
  icon,
  onSelect,
  className,
  menuClassName,
  itemClassName,
  children,
  buttonRef,
  autoClose,
  noCurrentText = "",
}: FilterChipDropdownProps<T>) {
  const id = randomStr();
  const labelTitle = label ? `${I18NextService.i18n.t(label)}: ` : "";
  const buttonTitle =
    labelTitle +
    ((currentOption && filterOptioni18nStr(currentOption)) || noCurrentText);

  return (
    <div className="dropdown">
      <div className="btn-group d-block">
        <button
          ref={buttonRef}
          className={classNames("dropdown-toggle", className, {
            "btn btn-sm btn-light border-light-subtle": className === undefined,
          })}
          type="button"
          aria-expanded={false}
          data-bs-toggle="dropdown"
          data-bs-auto-close={autoClose}
        >
          {icon && <Icon icon={icon} classes="me-2" />}
          {buttonTitle}
        </button>

        <ul className={classNames("dropdown-menu", menuClassName)}>
          {allOptions.map(opt => (
            <li>
              <button
                className={classNames(
                  "dropdown-item",
                  itemClassName,
                  opt.bgColor && `bg-${opt.bgColor}`,
                  {
                    "fw-bold": currentOption?.value === opt.value,
                  },
                )}
                id={`${id}-${opt.value}`}
                value={opt.value}
                type="button"
                role="option"
                aria-selected={currentOption?.value === opt.value}
                onClick={() => onSelect(opt.value)}
              >
                {filterOptioni18nStr(opt)}
              </button>
            </li>
          ))}
          {children && (
            <>
              <div className="dropdown-divider" />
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
