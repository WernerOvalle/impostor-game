"use client";

import type { OnlineState } from "@/lib/impostor/online";
import DebateTimer from "./DebateTimer";
import OnlineResults from "./OnlineResults";
import RoleCard from "./RoleCard";
import VotePanel from "./VotePanel";

type Props = {
  state: Exclude<OnlineState, { phase: "lobby" }>;
  /** Momento (reloj local) en que se recibió/calculó `secondsLeft`. */
  receivedAt: number;
  onVote: (seat: number) => void;
  /** Controles extra del anfitrión. */
  actions?: React.ReactNode;
  isHost?: boolean;
};

/** Vista de un jugador durante la ronda; la usan tanto el anfitrión como los que se unen. */
export default function OnlineView({ state, receivedAt, onVote, actions, isHost = false }: Props) {
  return (
    <div className="flex w-full flex-col gap-4">
      {state.phase === "playing" && (
        <>
          <RoleCard key={`${state.seat}-${state.word}`} isImpostor={state.isImpostor} word={state.word} />
          <DebateTimer secondsLeft={state.secondsLeft} receivedAt={receivedAt} paused={state.paused} isHost={isHost} />
        </>
      )}
      {state.phase === "voting" && (
        <>
          <VotePanel
            players={state.players}
            mySeat={state.seat}
            myVote={state.myVote}
            votedCount={state.votedCount}
            voterCount={state.voterCount}
            onVote={onVote}
          />
          <RoleCard isImpostor={state.isImpostor} word={state.word} compact />
        </>
      )}
      {state.phase === "result" && <OnlineResults state={state} />}
      {actions}
    </div>
  );
}
