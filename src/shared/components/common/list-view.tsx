import { InfernoNode } from "inferno";
import { NoOptionI18nKeys } from "i18next";
import { I18NextService } from "../../services";
import { Icon, IconType } from "./icon";
import { RequestState } from "lemmy-js-client";
import { match } from "ts-pattern";

type ListViewProps<T> = {
  state: RequestState<{ items: T[] }>;
  renderItems: (items: T[]) => InfernoNode;
  filterPredicate?: (item: T, items: T[]) => boolean;
  // Must be a node, because it can be either a spinner, or the comments skeleton
  loadingNode?: InfernoNode;
  emptyIcon?: IconType;
  emptyTranslationKey?: NoOptionI18nKeys;
};
export function ListView<T>({
  state,
  renderItems,
  filterPredicate,
  emptyIcon,
  emptyTranslationKey,
  loadingNode,
}: ListViewProps<T>) {
  return match(state)
    .with({ state: "empty" }, () => {})
    .with({ state: "loading" }, () => loadingNode)
    .with({ state: "success" }, req => {
      const items = req.data.items;
      const filteredItems = filterPredicate
        ? items.filter(i => filterPredicate(i, items))
        : items;

      return filteredItems.length > 0 ? (
        renderItems(filteredItems)
      ) : (
        <NoResults icon={emptyIcon} translationKey={emptyTranslationKey} />
      );
    })
    .with({ state: "failed" }, req => <ErrorComponent error={req.err} />)
    .exhaustive();
}

type ErrorComponentProps = {
  error: Error;
};
export function ErrorComponent({ error }: ErrorComponentProps) {
  // TODO
  return <div className="alert alert-danger mb-0">{error.name}</div>;
}

type NoResultsProps = {
  translationKey?: NoOptionI18nKeys; // TODO optional?
  icon?: IconType;
};
function NoResults({ icon, translationKey = "no_results" }: NoResultsProps) {
  return (
    <div className="d-flex flex-column fl-1 align-items-center justify-content-center gap-2 text-center">
      {icon && <Icon icon={icon} classes="fs-1 text-muted" />}
      <div className="fw-medium text-body fs-5">
        {I18NextService.i18n.t(translationKey)}
      </div>
    </div>
  );
}
