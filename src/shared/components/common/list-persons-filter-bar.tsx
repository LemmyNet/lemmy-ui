import {
  GetSiteResponse,
  PersonListingType,
  PersonSortType,
} from "lemmy-js-client";
import { showLocal } from "@utils/app";
import { PersonSortDropdown } from "./sort-dropdown";
import { PersonListingTypeDropdown } from "./person-listing-type-dropdown";
import { FilterChipCheckbox } from "./filter-chip-checkbox";
import { I18NextService } from "@services/I18NextService";
import { Icon, Spinner } from "./icon";

type SearchProps = {
  searchTerm: string | undefined;
  loading: boolean;
  titleOnly: boolean;
  onSearchTermChange: (val: string) => void;
  onTitleOnlyChange: (titleOnly: boolean) => void;
  onSearch: () => Promise<void>;
};

type ListPersonsFilterBarProps = {
  listingType: PersonListingType;
  sort: PersonSortType;
  siteRes: GetSiteResponse;
  // If this is passed, its a search type
  search?: SearchProps;
  onListingTypeChange: (listingType: PersonListingType) => void;
  onSortChange: (sort: PersonSortType) => void;
};
export function ListPersonsFilterBar({
  listingType,
  sort,
  siteRes,
  search,
  onListingTypeChange,
  onSortChange,
}: ListPersonsFilterBarProps) {
  return (
    <>
      <div className="col">
        <PersonSortDropdown
          currentOption={sort}
          onSelect={onSortChange}

          showLabel
        />
      </div>
      <div className="col">
        <PersonListingTypeDropdown
          currentOption={listingType}
          showLocal={showLocal(siteRes)}
          onSelect={onListingTypeChange}
        />
      </div>
      {/* The search-related things */}
      {search && (
        <>
          <div className="col">
            <FilterChipCheckbox
              option={"title_only"}
              isChecked={search.titleOnly}
              onCheck={search.onTitleOnlyChange}
            />
          </div>
          <form
            className="col"
            onSubmit={async e => {
              e.preventDefault();
              await search.onSearch();
            }}
          >
            <div className="input-group">
              <input
                type="text"
                className="form-control"
                defaultValue={search.searchTerm ?? ""}
                placeholder={`${I18NextService.i18n.t("search")}...`}
                aria-label={I18NextService.i18n.t("search")}
                required
                minLength={1}
                onInput={e => search.onSearchTermChange(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-light btn-outline-secondary"
                aria-label={I18NextService.i18n.t("search")}
              >
                {search.loading ? <Spinner /> : <Icon icon="search" />}
              </button>
            </div>
          </form>
        </>
      )}
    </>
  );
}
