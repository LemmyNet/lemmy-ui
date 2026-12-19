import {
  AddAdmin,
  AddModToCommunity,
  BanFromCommunity,
  BanPerson,
  BlockPerson,
  CreateComment,
  CreateCommentLike,
  CreateCommentReport,
  CreatePostLike,
  CreatePostReport,
  DeleteComment,
  DeletePost,
  DistinguishComment,
  EditComment,
  FeaturePost,
  GetComments,
  Language,
  LockPost,
  MarkPostAsRead,
  PersonView,
  PurgeComment,
  PurgePerson,
  PurgePost,
  RemoveComment,
  RemovePost,
  SaveComment,
  SavePost,
  PostSortType,
  TransferCommunity,
  MyUserInfo,
  PostCommentCombinedView,
  LocalSite,
  NotePerson,
  LockComment,
  BlockCommunity,
  CommentId,
  PostId,
  CreateCommentWarning,
  CreatePostWarning,
  HidePost,
} from "lemmy-js-client";
import { CommentNodes } from "../comment/comment-nodes";
import { PostListing } from "../post/post-listing";
import { commentToFlatNode } from "@utils/app";
import { match } from "ts-pattern";

type PersonDetailsProps = {
  content: PostCommentCombinedView[];
  admins: PersonView[];
  allLanguages: Language[];
  siteLanguages: number[];
  limit: number;
  sort: PostSortType;
  enableNsfw: boolean;
  showAdultConsentModal: boolean;
  myUserInfo: MyUserInfo | undefined;
  localSite: LocalSite;
  createCommentLoading: CommentId | undefined;
  editCommentLoading: CommentId | undefined;
  voteCommentLoading: CommentId | undefined;
  votePostLoading: PostId | undefined;
  onSaveComment: (form: SaveComment) => void;
  onCreateComment: (form: CreateComment) => void;
  onEditComment: (form: EditComment) => void;
  onCommentVote: (form: CreateCommentLike) => void;
  onBlockPerson: (form: BlockPerson) => void;
  onBlockCommunity: (form: BlockCommunity) => void;
  onDeleteComment: (form: DeleteComment) => void;
  onRemoveComment: (form: RemoveComment) => void;
  onDistinguishComment: (form: DistinguishComment) => void;
  onAddModToCommunity: (form: AddModToCommunity) => void;
  onAddAdmin: (form: AddAdmin) => void;
  onBanPersonFromCommunity: (form: BanFromCommunity) => void;
  onBanPerson: (form: BanPerson) => void;
  onTransferCommunity: (form: TransferCommunity) => void;
  onFetchChildren: (form: GetComments) => void;
  onCommentReport: (form: CreateCommentReport) => void;
  onPurgePerson: (form: PurgePerson) => void;
  onPurgeComment: (form: PurgeComment) => void;
  onPostVote: (form: CreatePostLike) => void;
  onPostReport: (form: CreatePostReport) => void;
  onLockPost: (form: LockPost) => void;
  onWarnPost: (form: CreatePostWarning) => void;
  onDeletePost: (form: DeletePost) => void;
  onRemovePost: (form: RemovePost) => void;
  onSavePost: (form: SavePost) => void;
  onFeaturePost: (form: FeaturePost) => void;
  onPurgePost: (form: PurgePost) => void;
  onMarkPostAsRead: (form: MarkPostAsRead) => void;
  onPersonNote: (form: NotePerson) => void;
  onLockComment: (form: LockComment) => void;
  onWarnComment: (form: CreateCommentWarning) => void;
  onHidePost: (form: HidePost) => void;
};

export function PersonDetails(props: PersonDetailsProps) {
  return props.content.map(i =>
    match(i)
      .with({ type_: "comment" }, i => (
        <CommentNodes
          key={i.comment.id}
          nodes={[commentToFlatNode(i)]}
          viewType={"flat"}
          admins={props.admins}
          showCommunity
          showContext
          showMarkRead={"hide"}
          showBadgeForPostCreator={false}
          mutePersonName
          muteCommunityName={false}
          hideAvatar
          markReadLoading={undefined}
          fetchChildrenLoading={undefined}
          createLoading={props.createCommentLoading}
          editLoading={props.editCommentLoading}
          voteLoading={props.voteCommentLoading}
          hideImages={false}
          allLanguages={props.allLanguages}
          siteLanguages={props.siteLanguages}
          myUserInfo={props.myUserInfo}
          localSite={props.localSite}
          onCreateComment={props.onCreateComment}
          onEditComment={props.onEditComment}
          onCommentVote={props.onCommentVote}
          onBlockPerson={props.onBlockPerson}
          onBlockCommunity={props.onBlockCommunity}
          onSaveComment={props.onSaveComment}
          onDeleteComment={props.onDeleteComment}
          onRemoveComment={props.onRemoveComment}
          onDistinguishComment={props.onDistinguishComment}
          onAddModToCommunity={props.onAddModToCommunity}
          onAddAdmin={props.onAddAdmin}
          onBanPersonFromCommunity={props.onBanPersonFromCommunity}
          onBanPerson={props.onBanPerson}
          onTransferCommunity={props.onTransferCommunity}
          onFetchChildren={props.onFetchChildren}
          onCommentReport={props.onCommentReport}
          onPurgePerson={props.onPurgePerson}
          onPurgeComment={props.onPurgeComment}
          onPersonNote={props.onPersonNote}
          onLockComment={props.onLockComment}
          onWarnComment={props.onWarnComment}
          onMarkRead={async () => {}}
        />
      ))
      .with({ type_: "post" }, i => (
        <PostListing
          key={i.post.id}
          postView={i}
          showCrossPosts="show_separately"
          admins={props.admins}
          postListingMode="small_card"
          showCommunity
          topBorder
          crossPosts={[]}
          showBody={"preview"}
          hideImage={false}
          viewOnly={false}
          disableAutoMarkAsRead={false}
          markReadLoading={false}
          mutePersonName
          muteCommunityName={false}
          hideAvatar
          voteLoading={props.votePostLoading === i.post.id}
          enableNsfw={props.enableNsfw}
          showAdultConsentModal={props.showAdultConsentModal}
          allLanguages={props.allLanguages}
          siteLanguages={props.siteLanguages}
          myUserInfo={props.myUserInfo}
          localSite={props.localSite}
          onPostVote={props.onPostVote}
          onPostReport={props.onPostReport}
          onBlockPerson={props.onBlockPerson}
          onBlockCommunity={props.onBlockCommunity}
          onLockPost={props.onLockPost}
          onWarnPost={props.onWarnPost}
          onDeletePost={props.onDeletePost}
          onRemovePost={props.onRemovePost}
          onSavePost={props.onSavePost}
          onFeaturePost={props.onFeaturePost}
          onPurgePerson={props.onPurgePerson}
          onPurgePost={props.onPurgePost}
          onBanPersonFromCommunity={props.onBanPersonFromCommunity}
          onBanPerson={props.onBanPerson}
          onAddModToCommunity={props.onAddModToCommunity}
          onAddAdmin={props.onAddAdmin}
          onTransferCommunity={props.onTransferCommunity}
          onHidePost={props.onHidePost}
          showMarkRead="dropdown"
          onMarkPostAsRead={props.onMarkPostAsRead}
          onPersonNote={props.onPersonNote}
          onScrollIntoCommentsClick={() => {}}
        />
      ))
      .exhaustive(),
  );
}
