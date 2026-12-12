import { I18NextService } from "@services/index";
import { Language } from "lemmy-js-client";
import { Component } from "inferno";
import { BADGE_CLASSES } from "@components/common/badges";

interface LanguageListProps {
  allLanguages?: Language[];
  languageIds?: number[];
}

type LanguageListState = {
  expanded: boolean;
};

const MAX_VISIBLE_LANGUAGES = 3;

export class LanguageList extends Component<
  LanguageListProps,
  LanguageListState
> {
  state: LanguageListState = {
    expanded: false,
  };

  render() {
    const { allLanguages, languageIds } = this.props;
    const { expanded } = this.state;

    const selectedLanguages =
      allLanguages && languageIds
        ? allLanguages.filter(language => languageIds.includes(language.id))
        : [];

    const showLanguages =
      allLanguages !== undefined &&
      selectedLanguages.length > 0 &&
      selectedLanguages.length < allLanguages.length;

    const hiddenLanguagesCount =
      selectedLanguages.length - MAX_VISIBLE_LANGUAGES;
    const hasHiddenLanguages = hiddenLanguagesCount > 0;
    const visibleLanguages = expanded
      ? selectedLanguages
      : selectedLanguages.slice(0, MAX_VISIBLE_LANGUAGES);
    const toggleButtonLabel = expanded
      ? `▴ ${I18NextService.i18n.t("close")}`
      : `+${hiddenLanguagesCount} ${I18NextService.i18n.t("more")} ▾`;

    return (
      showLanguages && (
        <div className="small">
          <div className="text-body-emphasis fw-semibold mb-1 text-capitalize">
            {I18NextService.i18n.t("language_plural")}
          </div>
          <div className="d-flex flex-wrap gap-1 align-items-center">
            {visibleLanguages.map(language => (
              <span key={language.id} className={BADGE_CLASSES}>
                {languageName(language)}
              </span>
            ))}

            {hasHiddenLanguages && (
              <button
                type="button"
                className="btn btn-sm btn-light border-light-subtle"
                aria-expanded={expanded}
                onClick={() => handleToggle(this)}
              >
                {toggleButtonLabel}
              </button>
            )}
          </div>
        </div>
      )
    );
  }
}

function handleToggle(i: LanguageList) {
  i.setState({ expanded: !i.state.expanded });
}

export function languageName(l: Language): string {
  if (l.id === 0) {
    return I18NextService.i18n.t("unknown_language");
  } else {
    return l.name;
  }
}
