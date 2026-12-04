import { KotsuBee } from '@/ui/kotsu-bee';

const BEE_SIZE = 56;

export function AssistantBee() {
  return (
    <div className="absolute -top-11 left-[220px]">
      <div className="group-data-[heading=left]/companion:[scale:-1_1] group-data-[moving=true]/companion:rotate-12 group-data-[moving=true]/companion:group-data-[heading=left]/companion:-rotate-12 motion-safe:transition-[scale,rotate] motion-safe:duration-300">
        <div className="motion-safe:animate-bee-hover [&_[data-slot=bee-wings]]:origin-bottom [&_[data-slot=bee-wings]]:transform-fill motion-safe:[&_[data-slot=bee-wings]]:animate-bee-wings">
          <KotsuBee size={BEE_SIZE} />
        </div>
      </div>
    </div>
  );
}
