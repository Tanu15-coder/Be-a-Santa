import { Loading, PageHeader, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { ClockPanel } from "./ClockPanel";

export function DemoClock() {
  const { data: fund, error, reload } = useLoad(backend.getFundState);
  if (!fund) return error ? <Trouble message={error} onRetry={reload} /> : <Loading />;
  return (
    <>
      <PageHeader title="Demo Clock">Moves the date for the whole site, to show deadlines, waiting time and the next day's payout.</PageHeader>
      {error && <Trouble message={error} onRetry={reload} />}
      <ClockPanel fund={fund} onChange={reload} />
    </>
  );
}
