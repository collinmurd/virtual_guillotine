import { getSession } from "@/session";
import LoadError from "@/shared-components/load-error";
import { LoadingFallback } from "@/shared-components/loading-fallback";
import { getTransactions } from "@/stats/transactions";
import Link from "next/link";
import { Suspense } from "react";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function Page(
  props: {
    params: Promise<any>,
    searchParams: Promise<{ [key: string]: string | string[] | undefined | null }>
  }
) {
  const searchParams = await props.searchParams;
  if (!(await getSession())) {
    return <></>
  }

  let page = 1;
  if (searchParams.page && typeof searchParams.page === 'string' && !isNaN(searchParams.page as any)) {
    page = parseInt(searchParams.page);
  }

  return (
    <div>
      <Suspense fallback={<LoadingFallback />}>
        <Content page={page} />
      </Suspense>
      <Paginator currentPage={page}/>
    </div>
  )
}

async function Content(props: {page: number}) {
  const transactions = await getTransactions(props.page).catch(() => null);
  if (!transactions) {
    return <LoadError />
  }

  const transactionSections = transactions.map((t, i) => {
    const bidRows = [<BidRow key={t.teamId} teamId={t.teamId} teamName={t.teamName} bid={t.winningBid} className="text-lime-400"/>]
    t.failedBids.sort((a, b) => b.bid - a.bid).forEach(b => {
      bidRows.push(<BidRow key={b.teamId} teamId={b.teamId} teamName={b.teamName} bid={b.bid} className="text-gray-400"/>)
    })
    return (
      <div key={t + "" + i} className="my-2">
        <div className="flex justify-between">
          <p className="text-base sm:text-lg">{t.playerName}</p>
          <p>{t.date}</p>
        </div>
        <table>
          <tbody>
            {bidRows}
          </tbody>
        </table>
      </div>
    )
  });

  return (
    <div>
      {transactionSections}
    </div>
  );
}

function BidRow(props: {teamId: number, teamName: string, bid: number, className?: string}) {
  return (
    <tr className={props.className}>
      <td className="px-3">${props.bid}</td>
      <td><Link href={"guillotine/team?team=" + props.teamId}>{props.teamName}</Link></td>
    </tr>
  )
}

function Paginator(props: {currentPage: number}) {
  if (props.currentPage > 1) {
    return (
      <div className="flex justify-evenly mb-3">
        <Link href={"transactions?page=" + (props.currentPage - 1)}>&lt; Prev</Link>
        <Link href={"transactions?page=" + (props.currentPage + 1)}>Next &gt;</Link>
      </div>
    )
  } else {
    return (
      <div className="flex justify-evenly mb-3">
        <Link href={"transactions?page=" + (props.currentPage + 1)}>Next &gt;</Link>
      </div>
    )
  }
}