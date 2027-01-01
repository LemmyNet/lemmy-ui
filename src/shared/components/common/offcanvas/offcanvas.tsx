import { Component, InfernoNode, createRef } from "inferno";
import classNames from "classnames";
import { I18NextService } from "@services/I18NextService";

const transitionMS = 300;

interface OffcanvasProps {
  id: string;
  show: boolean;
  onClose: () => void;
  children: InfernoNode;
  placement?: "start" | "end" | "top" | "bottom";
  title?: string;
  isAlwaysMounted?: boolean;
  headerClasses?: string;
  bodyClasses?: string;
}

interface OffcanvasState {
  isShown: boolean;
}

export class Offcanvas extends Component<OffcanvasProps, OffcanvasState> {
  state: OffcanvasState = { isShown: false };

  private closeTimer?: ReturnType<typeof setTimeout>;
  private previousBodyOverflow = "";
  private offcanvasRef = createRef<HTMLDivElement>();
  private closeButtonRef = createRef<HTMLButtonElement>();
  private opener?: HTMLElement;

  componentDidMount() {
    if (this.props.show) {
      this.open();
    }
  }

  componentDidUpdate(prevProps: OffcanvasProps) {
    const drawer = this.offcanvasRef.current;
    if (drawer) {
      // Keep Tab out of the drawer during its exit transition, but not inline navigation.
      drawer.inert =
        !this.props.show &&
        this.state.isShown &&
        getComputedStyle(drawer).position === "fixed";
    }

    if (prevProps.show === this.props.show) return;

    if (this.props.show) {
      this.open();
    } else {
      this.close();
    }
  }

  componentWillUnmount() {
    this.clearCloseTimer();
    if (this.props.show) {
      this.restorePage();
    }
  }

  render() {
    const {
      id,
      show,
      children,
      placement = "end",
      onClose,
      title,
      isAlwaysMounted = false,
      headerClasses,
      bodyClasses,
    } = this.props;
    const isOpen = show && this.state.isShown;
    const isHiding = !show && this.state.isShown;
    const showBackdrop = show || this.state.isShown;
    const isDialogActive = !isAlwaysMounted || isOpen;

    if (!isAlwaysMounted && !show && !this.state.isShown) {
      return null;
    }

    return (
      <>
        <div
          ref={this.offcanvasRef}
          id={id}
          className={classNames("offcanvas", `offcanvas-${placement}`, {
            show: isOpen,
            hiding: isHiding,
          })}
          tabIndex={isDialogActive ? -1 : undefined}
          role={isDialogActive ? "dialog" : undefined}
          aria-modal={isDialogActive ? "true" : undefined}
          aria-labelledby={title ? `${id}Label` : undefined}
        >
          <div className={classNames("offcanvas-header", headerClasses)}>
            {title && (
              <h5
                className="offcanvas-title fs-6 fw-semibold"
                id={`${id}Label`}
              >
                {title}
              </h5>
            )}
            <button
              ref={this.closeButtonRef}
              type="button"
              className="btn-close"
              aria-label={I18NextService.i18n.t("close")}
              onClick={onClose}
            />
          </div>
          <div className={classNames("offcanvas-body", bodyClasses)}>
            {children}
          </div>
        </div>

        {showBackdrop && (
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            className={classNames("offcanvas-backdrop fade border-0 p-0", {
              show: isOpen,
            })}
            onClick={onClose}
          />
        )}
      </>
    );
  }

  private open() {
    this.clearCloseTimer();
    const active = document.activeElement;
    this.opener = active instanceof HTMLElement ? active : undefined;
    this.previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", this.keyDownHandler);
    window.addEventListener("resize", this.resizeHandler);

    this.closeTimer = setTimeout(() => {
      this.setState({ isShown: true }, () => {
        this.closeButtonRef.current?.focus({ preventScroll: true });
      });
    }, 0);
  }

  private close() {
    this.restorePage();
    this.clearCloseTimer();

    // Delay hiding the component to allow the CSS close transition to finish
    this.closeTimer = setTimeout(
      () => this.setState({ isShown: false }),
      transitionMS,
    );
  }

  private restorePage() {
    document.body.style.overflow = this.previousBodyOverflow;
    document.removeEventListener("keydown", this.keyDownHandler);
    window.removeEventListener("resize", this.resizeHandler);
    this.opener?.focus({ preventScroll: true });
    this.opener = undefined;
  }

  private clearCloseTimer() {
    if (this.closeTimer !== undefined) {
      clearTimeout(this.closeTimer);
      this.closeTimer = undefined;
    }
  }

  private keyDownHandler = (event: KeyboardEvent) => {
    const drawer = this.offcanvasRef.current;
    if (drawer) {
      handleKeyDown(drawer, this.props.onClose, event);
    }
  };

  private resizeHandler = () => {
    const element = this.offcanvasRef.current;
    if (!this.props.show || !element) return;

    const { position } = getComputedStyle(element);
    // Close when CSS switches the drawer inline or hides an ancestor via display: none;
    if (position !== "fixed" || element.getClientRects().length === 0) {
      this.props.onClose();
    }
  };
}

function handleKeyDown(
  drawer: HTMLElement,
  onClose: () => void,
  event: KeyboardEvent,
) {
  // Let a nested modal or dropdown handle its own keyboard events.
  if (
    event.defaultPrevented ||
    (event.target instanceof Element && event.target.closest(".modal"))
  ) {
    return;
  }

  if (event.key === "Escape") {
    event.stopPropagation();
    onClose();
  } else if (event.key === "Tab") {
    // Sidebar content can change while the drawer is open.
    const controls = Array.from(
      drawer.querySelectorAll<HTMLElement>(
        "a[href], button, input, select, textarea, summary, [tabindex]",
      ),
    ).filter(
      el =>
        el.tabIndex >= 0 &&
        !el.matches(":disabled, [inert] *") &&
        el.getClientRects().length > 0 &&
        getComputedStyle(el).visibility === "visible",
    );
    const first = controls[0] ?? drawer;
    const last = controls.at(-1) ?? drawer;
    const active = document.activeElement;
    if (
      !drawer.contains(active) ||
      active === drawer ||
      active === (event.shiftKey ? first : last)
    ) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }
}
