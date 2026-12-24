import { modalMixin } from "@components/mixins/modal-mixin";
import { Button } from "@components/ui/button";
import { I18NextService } from "@services/I18NextService";
import { randomStr } from "@utils/helpers";
import { NoOptionI18nKeys } from "i18next";
import { Component, InfernoNode, RefObject, createRef } from "inferno";
import { Icon } from "../icon";

type FilterModalProps = {
  activeCount: number;
  onReset: () => void;
  children: InfernoNode;
};

type FilterModalState = {
  show: boolean;
};

export class FilterModal extends Component<FilterModalProps, FilterModalState> {
  readonly modalId = `filter-modal-${randomStr()}`;
  state: FilterModalState = {
    show: false,
  };

  render() {
    const { activeCount, onReset, children } = this.props;
    const badgeText = activeCount > 0 ? activeCount.toString() : undefined;

    return (
      <>
        <Button
          variant="light"
          icon="sliders"
          text={I18NextService.i18n.t("filters")}
          badgeText={badgeText}
          badgeVariant="primary"
          onClick={() => handleOpenModal(this)}
        />
        <FilterModalDialog
          modalId={this.modalId}
          show={this.state.show}
          activeCount={activeCount}
          onReset={onReset}
          onClose={() => handleCloseModal(this)}
        >
          {children}
        </FilterModalDialog>
      </>
    );
  }
}

type FilterModalDialogProps = {
  modalId: string;
  show: boolean;
  activeCount: number;
  onReset: () => void;
  onClose: () => void;
  children: InfernoNode;
};

@modalMixin
class FilterModalDialog extends Component<FilterModalDialogProps, object> {
  readonly modalDivRef: RefObject<HTMLDivElement>;

  constructor(props: FilterModalDialogProps, context: object) {
    super(props, context);
    this.modalDivRef = createRef();
  }

  handleHide() {
    this.props.onClose();
  }

  render() {
    const { modalId, activeCount, onReset, children } = this.props;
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
            <div className="modal-body d-flex flex-column gap-3">
              {children}
            </div>
          </div>
        </div>
      </div>
    );
  }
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

function handleOpenModal(i: FilterModal) {
  i.setState({ show: true });
}

function handleCloseModal(i: FilterModal) {
  i.setState({ show: false });
}
