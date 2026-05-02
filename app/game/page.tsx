"use client";

import { useState } from "react";
import SetupScreen from "@/components/SetupScreen";
import WordRevealScreen from "@/components/WordRevealScreen";
import GameScreen from "@/components/GameScreen";
import { assignRoles, GameState } from "@/lib/gameLogic";

type Screen = "setup" | "reveal" | "game" | "result";

export default function GamePage() {
  const [screen, setScreen] = useState<Screen>("setup");
  const [gameState, setGameState] = useState<GameState | null>(null);

  const handleStart = (playerNames: string[], impostorCount: number) => {
    const state = assignRoles(playerNames, impostorCount);
    setGameState(state);
    setScreen("reveal");
  };

  const handleAllRevealed = () => {
    setScreen("game");
  };

  const handleRevealResult = () => {
    setScreen("result");
  };

  const handlePlayAgain = () => {
    setGameState(null);
    setScreen("setup");
  };

  if (screen === "setup") {
    return <SetupScreen onStart={handleStart} />;
  }

  if (screen === "reveal" && gameState) {
    return (
      <WordRevealScreen
        players={gameState.players}
        onAllRevealed={handleAllRevealed}
      />
    );
  }

  if ((screen === "game" || screen === "result") && gameState) {
    return (
      <GameScreen
        players={gameState.players}
        secretWord={gameState.secretWord}
        category={gameState.category}
        onReveal={handleRevealResult}
        onPlayAgain={handlePlayAgain}
        showResult={screen === "result"}
      />
    );
  }

  return null;
}
