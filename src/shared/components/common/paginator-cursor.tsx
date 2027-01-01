import { I18NextService } from "../../services";
import { PaginationCursor } from "lemmy-js-client";
import { RequestState } from "@services/HttpService";

type PaginatedResource = {
  next_page?: PaginationCursor;
  prev_page?: PaginationCursor;
};

type PaginatorCursorProps = {
  current: PaginationCursor | undefined;
  resource: RequestState<PaginatedResource>;
  onPageChange: (cursor?: PaginationCursor) => void;
};

function nextPage(props: PaginatorCursorProps): PaginationCursor | undefined {
  return props.resource.state === "success"
    ? props.resource.data.next_page
    : undefined;
}

function prevPage(props: PaginatorCursorProps): PaginationCursor | undefined {
  return props.resource.state === "success"
    ? props.current
      ? props.resource.data.prev_page
      : undefined
    : undefined;
}

export function PaginatorCursor(props: PaginatorCursorProps) {
  const { current, resource, onPageChange } = props;
  const nextPage_ = nextPage(props);
  const prevPage_ = prevPage(props);

  const isLoading = resource.state === "loading";
  const showBackToFirstPage =
    !isLoading &&
    resource.state !== "empty" &&
    !prevPage_ &&
    !nextPage_ &&
    !!current;

  return (
    <div className="paginator d-flex align-items-center gap-2 my-2">
      <button
        type="button"
        className="btn btn-sm btn-light border-light-subtle"
        disabled={isLoading || !prevPage_}
        onClick={() => onPageChange(prevPage_)}
      >
        {I18NextService.i18n.t("prev")}
      </button>
      <button
        type="button"
        className={"btn btn-sm btn-light border-light-subtle"}
        disabled={isLoading || !nextPage_}
        onClick={() => onPageChange(nextPage_)}
      >
        {I18NextService.i18n.t("next")}
      </button>
      {showBackToFirstPage && (
        <button
          type="button"
          className="btn btn-sm btn-light border-light-subtle"
          onClick={() => onPageChange(undefined)}
        >
          {I18NextService.i18n.t("back_to_first_page")}
        </button>
      )}
    </div>
  );
}
