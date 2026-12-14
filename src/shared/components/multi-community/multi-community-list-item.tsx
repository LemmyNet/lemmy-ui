import { SubscribeButton } from "@components/common/subscribe-button";
import { I18NextService } from "@services/I18NextService";
import { numToSI } from "@utils/helpers";
import {
  MultiCommunityId,
  MultiCommunityView,
  MyUserInfo,
} from "lemmy-js-client";
import { MultiCommunityLink } from "./multi-community-link";

type MultiCommunityListItemProps = {
  multiCommunityView: MultiCommunityView;
  myUserInfo: MyUserInfo | undefined;
  onFollow: (multiCommunityId: MultiCommunityId, follow: boolean) => void;
  loading?: boolean;
};

export function MultiCommunityListItem({
  multiCommunityView,
  myUserInfo,
  onFollow,
  loading = false,
}: MultiCommunityListItemProps) {
  const { multi, follow_state } = multiCommunityView;

  return (
    <li className="list-group-item bg-transparent community-list-item px-0 py-2 py-md-3">
      <div className="d-flex align-items-center justify-content-between gap-2">
        <div className="fw-semibold min-w-0">
          <MultiCommunityLink
            multiCommunity={multi}
            myUserInfo={myUserInfo}
            className="d-flex align-items-center text-decoration-none small"
          />
        </div>

        <div className="flex-shrink-0">
          <SubscribeButton
            followState={follow_state}
            visibility={undefined}
            apId={multi.ap_id}
            onFollow={() => onFollow(multi.id, true)}
            onUnFollow={() => onFollow(multi.id, false)}
            loading={loading}
            modalId={`remoteFetchModal-${multi.id}`}
            showRemoteFetch={!myUserInfo}
          />
        </div>
      </div>

      {multi.summary && (
        <p className="mt-1 mb-0 text-body-secondary small line-clamp-2">
          {multi.summary}
        </p>
      )}

      <div className="d-flex flex-wrap align-items-center column-gap-2 column-gap-sm-3 row-gap-1 mt-1 text-body-secondary text-xs">
        <div>
          <span className="fw-semibold text-body">
            {numToSI(multi.subscribers)}
          </span>{" "}
          {I18NextService.i18n.t("subscribers")}
        </div>
        <div>
          <span className="fw-semibold text-body">
            {numToSI(multi.communities)}
          </span>{" "}
          {I18NextService.i18n.t("communities")}
        </div>
      </div>
    </li>
  );
}
