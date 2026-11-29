import { I18NextService } from "@services/index";
import { Language } from "lemmy-js-client";
import { Component } from "inferno";

interface LanguageListProps {
  allLanguages?: Language[];
  languageIds?: number[];
}

type LanguageListState = {
  expanded: boolean;
};

const badgeClass =
  "badge bg-body-secondary text-body-secondary fw-normal rounded-pill text-xs px-2 py-1 lh-1";
const maxVisibleLanguages = 3;

export class LanguageList extends Component<
  LanguageListProps,
  LanguageListState
> {
  state: LanguageListState = {
    expanded: false,
  };

  handleToggle = () => {
    this.setState({ expanded: !this.state.expanded });
  };

  render() {
    const { allLanguages, languageIds } = this.props;
    const { expanded } = this.state;

    if (!allLanguages || !languageIds) {
      return null;
    }

    const selectedLanguages = allLanguages.filter(language =>
      languageIds.includes(language.id),
    );

    if (
      selectedLanguages.length === 0 ||
      selectedLanguages.length >= allLanguages.length
    ) {
      return null;
    }

    const hiddenLanguagesCount = selectedLanguages.length - maxVisibleLanguages;
    const hasHiddenLanguages = hiddenLanguagesCount > 0;
    const visibleLanguages = expanded
      ? selectedLanguages
      : selectedLanguages.slice(0, maxVisibleLanguages);
    const toggleButtonLabel = expanded
      ? `▴ ${I18NextService.i18n.t("close")}`
      : `+${hiddenLanguagesCount} ${I18NextService.i18n.t("more")} ▾`;

    return (
      <div className="small">
        <div className="text-body-emphasis fw-semibold mb-1 text-capitalize">
          {I18NextService.i18n.t("language_plural")}
        </div>
        <div className="d-flex flex-wrap gap-1 align-items-center">
          {visibleLanguages.map(language => (
            <span key={language.id} className={badgeClass}>
              {languageName(language)}
            </span>
          ))}

          {hasHiddenLanguages && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary py-1 px-2 rounded-pill text-xs lh-1 d-inline-flex align-items-center"
              aria-expanded={expanded}
              onClick={this.handleToggle}
            >
              {toggleButtonLabel}
            </button>
          )}
        </div>
      </div>
    );
  }
}

export function languageName(l: Language): string {
  if (l.id === 0) {
    return I18NextService.i18n.t("unknown_language");
  } else {
    return l.name;
  }
}
