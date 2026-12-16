import classNames from "classnames";
import { RefObject } from "inferno";

type InputType =
  | "text"
  | "url"
  | "email"
  | "password"
  | "number"
  | "search"
  | "tel"
  | "file"
  | "date"
  | "datetime-local"
  | "time"
  | "month"
  | "week"
  | "color";

const INPUT_BASE_CLASSES = "form-control form-control-sm";

type InputProps = Omit<JSX.IntrinsicElements["input"], "type" | "ref"> & {
  type?: InputType;
  invalid?: boolean;
  inputRef?: RefObject<HTMLInputElement>;
};

export function Input({
  type = "text",
  invalid = false,
  inputRef,
  className,
  ...rest
}: InputProps) {
  const isInvalid =
    invalid || rest["aria-invalid"] === true || rest["aria-invalid"] === "true";

  return (
    <input
      {...rest}
      ref={inputRef}
      type={type}
      aria-invalid={isInvalid ? true : undefined}
      className={classNames(
        INPUT_BASE_CLASSES,
        {
          "is-invalid": isInvalid,
          "form-control-color": type === "color",
        },
        className,
      )}
    />
  );
}
