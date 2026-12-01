import * as yahoo from "@/apis/yahoo";
import { getSession } from "@/session";
import * as proj from '../stats/projections';
import { ScoresTable, ScoresTableData } from "./scores-table";
import LoadError from "@/shared-components/load-error";
import { Suspense } from "react";
import { LoadingFallback } from "@/shared-components/loading-fallback";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function Page() {
  return (
    <div>
      <Suspense fallback={<LoadingFallback />}>
        <Scoreboard />
      </Suspense>
    </div>
  )
}

async function Scoreboard() {
  if (!(await getSession())) {
    return <></>
  }

  const [league, leagueTeams] = await Promise.all([
    yahoo.getLeague(),
    yahoo.getLeagueStatsForWeek(),
  ]).catch(e => {
    console.log(e);
    return [null, null];
  });

  if (!league || !leagueTeams) {
    return LoadError();
  }

  const leagueProjections = await proj.getAllLeagueProjections(
    league.current_week,
    leagueTeams.map(team => {return {teamId: parseInt(team.team_id), points: parseFloat(team.team_points!.total)}})
  ).catch(e => {
    console.log(e);
    return null;
  });

  if (!leagueProjections) {
    return LoadError();
  }

  leagueProjections.map(p => {
    p.points = Math.round((p.points + Number.EPSILON) * 100) / 100
  });

  const data: ScoresTableData[] = leagueTeams.map(team => {
    return {
      teamId: team.team_id,
      manager: team.name,
      score: parseFloat(team.team_points?.total!),
      proj: leagueProjections.find(t => t.teamId.toString() === team.team_id)!.points
    }
  })

  return (
    <div>
      <ScoresTable data={data}/>
    </div>
  );
}
