import { I18NextService } from "../../services";
import { Icon } from "../common/icon";

type CakeDayProps = {
  creatorName: string;
};

export function CakeDay({ creatorName }: CakeDayProps) {
  return (
    <div
      className="cake-day mx-2 d-inline-block unselectable pointer hint--bottom"
      aria-label={cakeDayTooltip(creatorName)}
    >
      <Icon icon="cake" classes="icon-inline" />
    </div>
  );
}

function cakeDayTooltip(creatorName: string): string {
  return I18NextService.i18n.t("cake_day_info", {
    creator_name: creatorName,
  });
}
