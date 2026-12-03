
"use client";

import { useEffect, useState } from "react";

type Team = {
  name: string;
  score: number;
};

type Stake = 1 | 3 | 6 | 9 | 12;

type PendingTruco = {
  requester: 0 | 1;
  value: 3 | 6 | 9 | 12;
};

type Game = {
  id: string;
  mode: "paulista" | "mineiro";
  teams: [Team, Team];
  date: string;
  winner?: string;
};

const STORAGE_GAME = "truco-baralho-current";
const STORAGE_HISTORY = "truco-baralho-history";

const initialTeams: [Team, Team] = [
  { name: "Nós", score: 0 },
  { name: "Eles", score: 0 },
];

const progression: Stake[] = [1, 3, 6, 9, 12];

const manilhas = [
  { card: "4", suit: "♣", name: "Zap", red: false },
  { card: "7", suit: "♥", name: "Copas", red: true },
  { card: "A", suit: "♠", name: "Espadilha", red: false },
  { card: "7", suit: "♦", name: "Pica-fumo", red: true },
];

// CORREÇÃO: o retorno não pode incluir 1
function nextStake(current: Stake): 3 | 6 | 9 | 12 | null {
  const index = progression.indexOf(current);

  return index >= 0 && index < progression.length - 1
    ? (progression[index + 1] as 3 | 6 | 9 | 12)
    : null;
}

function stakeName(value: Stake): string {
  const names: Record<Stake, string> = {
    1: "Mão normal",
    3: "Truco",
    6: "Seis",
    9: "Nove",
    12: "Doze",
  };

  return names[value];
}

export default function Home() {
  const [mode, setMode] = useState<"paulista" | "mineiro">("paulista");
  const [teams, setTeams] = useState<[Team, Team]>(initialTeams);
  const [history, setHistory] = useState<Game[]>([]);
  const [screen, setScreen] = useState<"game" | "history">("game");
  const [loaded, setLoaded] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [currentStake, setCurrentStake] = useState<Stake>(1);
  const [pendingTruco, setPendingTruco] =
    useState<PendingTruco | null>(null);

  useEffect(() => {
    try {
      const savedGame = localStorage.getItem(STORAGE_GAME);
      const savedHistory = localStorage.getItem(STORAGE_HISTORY);

      if (savedGame) {
        const parsed = JSON.parse(savedGame);

        if (Array.isArray(parsed.teams) && parsed.teams.length === 2) {
          setTeams(parsed.teams);
        }

        if (parsed.mode === "paulista" || parsed.mode === "mineiro") {
          setMode(parsed.mode);
        }

        setGameOver(Boolean(parsed.gameOver));

        if (progression.includes(parsed.currentStake)) {
          setCurrentStake(parsed.currentStake);
        }

        if (
          parsed.pendingTruco &&
          [0, 1].includes(parsed.pendingTruco.requester) &&
          [3, 6, 9, 12].includes(parsed.pendingTruco.value)
        ) {
          setPendingTruco(parsed.pendingTruco);
        }
      }

      if (savedHistory) {
        const parsed = JSON.parse(savedHistory);
        if (Array.isArray(parsed)) setHistory(parsed);
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded) return;

    try {
      localStorage.setItem(
        STORAGE_GAME,
        JSON.stringify({
          teams,
          mode,
          gameOver,
          currentStake,
          pendingTruco,
        })
      );

      localStorage.setItem(STORAGE_HISTORY, JSON.stringify(history));
    } catch (error) {
      console.error("Erro ao salvar dados:", error);
    }
  }, [
    teams,
    mode,
    gameOver,
    currentStake,
    pendingTruco,
    history,
    loaded,
  ]);

  function changeName(index: number, name: string) {
    if (gameOver) return;

    setTeams((current) =>
      current.map((team, i) =>
        i === index ? { ...team, name } : team
      ) as [Team, Team]
    );
  }

  function awardPoints(index: number, points: Stake) {
    if (gameOver) return;

    const updated = teams.map((team, i) =>
      i === index
        ? { ...team, score: Math.min(12, team.score + points) }
        : team
    ) as [Team, Team];

    setTeams(updated);

    const winner = updated.find((team) => team.score >= 12);

    if (winner) {
      const finishedGame: Game = {
        id: crypto.randomUUID(),
        mode,
        teams: updated,
        date: new Date().toISOString(),
        winner: winner.name,
      };

      setHistory((current) => [finishedGame, ...current]);
      setGameOver(true);
      setPendingTruco(null);
    }

    setCurrentStake(1);
  }

  function finishHand(index: number) {
    if (gameOver || pendingTruco) return;
    awardPoints(index, currentStake);
  }

  function requestTruco(index: 0 | 1) {
    if (gameOver || pendingTruco) return;

    const next = nextStake(currentStake);
    if (!next) return;

    setPendingTruco({ requester: index, value: next });
  }

  function acceptTruco() {
    if (!pendingTruco || gameOver) return;

    setCurrentStake(pendingTruco.value);
    setPendingTruco(null);
  }

  function runFromTruco() {
    if (!pendingTruco || gameOver) return;

    awardPoints(pendingTruco.requester, currentStake);
    setPendingTruco(null);
  }

  function raiseTruco() {
    if (!pendingTruco || gameOver) return;

    const next = nextStake(pendingTruco.value);
    if (!next) return;

    const newRequester = pendingTruco.requester === 0 ? 1 : 0;

    setCurrentStake(pendingTruco.value);
    setPendingTruco({
      requester: newRequester,
      value: next,
    });
  }

  // ADICIONAR MANUALMENTE 1 TENTO
  function addPoint(index: number) {
    if (gameOver || pendingTruco) return;

    const updated = teams.map((team, i) =>
      i === index
        ? { ...team, score: Math.min(12, team.score + 1) }
        : team
    ) as [Team, Team];

    setTeams(updated);

    const winner = updated.find((team) => team.score >= 12);

    if (winner) {
      const finishedGame: Game = {
        id: crypto.randomUUID(),
        mode,
        teams: updated,
        date: new Date().toISOString(),
        winner: winner.name,
      };

      setHistory((current) => [finishedGame, ...current]);
      setGameOver(true);
      setPendingTruco(null);
    }
  }

  // RETIRAR MANUALMENTE 1 TENTO
  function undoPoint(index: number) {
    if (gameOver || pendingTruco) return;

    setTeams((current) =>
      current.map((team, i) =>
        i === index
          ? { ...team, score: Math.max(0, team.score - 1) }
          : team
      ) as [Team, Team]
    );
  }

  function newGame() {
    if (
      !gameOver &&
      (teams.some((team) => team.score > 0) ||
        currentStake !== 1 ||
        pendingTruco !== null) &&
      !window.confirm(
        "Deseja iniciar uma nova partida? A pontuação atual será zerada."
      )
    ) {
      return;
    }

    setTeams((current) =>
      current.map((team) => ({ ...team, score: 0 })) as [Team, Team]
    );

    setCurrentStake(1);
    setPendingTruco(null);
    setGameOver(false);
    setScreen("game");
  }

  function deleteHistory(id: string) {
    if (!window.confirm("Deseja excluir esta partida do histórico?")) return;
    setHistory((current) => current.filter((game) => game.id !== id));
  }

  function clearHistory() {
    if (!window.confirm("Deseja apagar todo o histórico?")) return;
    setHistory([]);
  }

  if (!loaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#101513] text-[#E6D9B9]">
        <div className="text-center">
          <div className="mb-3 text-5xl">🦈</div>
          <p className="text-xs uppercase tracking-[0.25em] text-[#B89550]">
            Preparando a mesa...
          </p>
        </div>
      </main>
    );
  }

  const next = nextStake(currentStake);

  return (
    <main className="relative isolate min-h-screen overflow-x-hidden bg-[#101513] text-[#E6D9B9]">

      {/* FUNDO */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_top,_rgba(7,61,45,0.35),_transparent_65%)]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[#101513]/20"
      />

      {/* TUBARÃO */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 left-0 z-0 hidden h-[75vh] w-[28vw] max-w-[380px] bg-left-bottom bg-contain bg-no-repeat opacity-40 xl:block"
        style={{ backgroundImage: "url('/tubarao-gustta.jpeg')" }}
      />

      {/* CONTEÚDO PRINCIPAL */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-2 py-3 sm:px-5 sm:py-5">

        {/* CABEÇALHO */}
        <header className="mb-3 flex items-center justify-between gap-2 border-b border-[#B89550]/30 pb-3">
          <div>
            <h1 className="text-xl font-black uppercase tracking-wider sm:text-3xl">
              GUSTTA <span className="text-[#B89550]">TRUCO</span> 🦈
            </h1>
            <p className="mt-0.5 text-[8px] uppercase tracking-[0.25em] text-[#68736D] sm:text-[10px]">
              O marcador oficial do Gustta
            </p>
          </div>

          <div className="flex gap-1.5">
            <button
              onClick={() => setScreen("game")}
              className={`rounded-lg border px-3 py-2 text-[9px] font-black uppercase tracking-wider sm:px-4 sm:text-xs ${
                screen === "game"
                  ? "border-[#B89550] bg-[#B89550] text-[#101513]"
                  : "border-[#68736D]/50 bg-[#171E1A] text-[#E6D9B9]"
              }`}
            >
              ♠ Partida
            </button>

            <button
              onClick={() => setScreen("history")}
              className={`rounded-lg border px-3 py-2 text-[9px] font-black uppercase tracking-wider sm:px-4 sm:text-xs ${
                screen === "history"
                  ? "border-[#B89550] bg-[#B89550] text-[#101513]"
                  : "border-[#68736D]/50 bg-[#171E1A] text-[#E6D9B9]"
              }`}
            >
              ♦ Histórico ({history.length})
            </button>
          </div>
        </header>

        {screen === "game" ? (
          <section className="space-y-3">

            {/* MODALIDADE E VALOR DA MÃO */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-[#B89550]/30 bg-[#151D18] p-2 sm:p-3">
                <p className="mb-2 text-center text-[8px] font-black uppercase tracking-wider text-[#B89550] sm:text-[10px]">
                  Modalidade
                </p>

                <div className="grid grid-cols-2 gap-1">
                  {(["paulista", "mineiro"] as const).map((item) => (
                    <button
                      key={item}
                      disabled={
                        teams.some((team) => team.score > 0) ||
                        gameOver ||
                        currentStake !== 1 ||
                        pendingTruco !== null
                      }
                      onClick={() => setMode(item)}
                      className={`rounded-md border px-1 py-2 text-[8px] font-black uppercase sm:text-[10px] ${
                        mode === item
                          ? "border-[#B89550] bg-[#073D2D] text-[#D7BB7B]"
                          : "border-[#68736D]/40 bg-[#101513] text-[#68736D]"
                      } disabled:opacity-40`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col items-center justify-center rounded-lg border border-[#B89550]/40 bg-[#073D2D] p-2 text-center sm:p-3">
                <p className="text-[8px] font-black uppercase tracking-wider text-[#E6D9B9]/60 sm:text-[10px]">
                  Valor da mão
                </p>

                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black text-[#D7BB7B] sm:text-4xl">
                    {currentStake}
                  </span>
                  <span className="text-[8px] font-bold uppercase text-[#D7BB7B]">
                    {currentStake === 1 ? "Tento" : "Tentos"}
                  </span>
                </div>

                <p className="text-[9px] font-bold uppercase tracking-wider text-[#E6D9B9]/70">
                  {stakeName(currentStake)}
                </p>
              </div>
            </div>

            {/* MANILHAS MINEIRO */}
            {mode === "mineiro" && (
              <div className="flex items-center justify-center gap-2 rounded-lg border border-[#B89550]/20 bg-[#151D18] px-2 py-2">
                <span className="mr-1 text-[8px] font-black uppercase text-[#B89550]">
                  Manilhas
                </span>

                {manilhas.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center gap-1 rounded border border-[#B89550]/40 bg-[#E6D9B9] px-2 py-1"
                  >
                    <span className={`text-base font-black ${item.red ? "text-red-700" : "text-[#101513]"}`}>
                      {item.card}{item.suit}
                    </span>
                    <span className="hidden text-[8px] font-black uppercase text-[#101513] sm:inline">
                      {item.name}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* FIM DE JOGO */}
            {gameOver && (
              <div className="rounded-lg border border-[#B89550] bg-[#073D2D] p-3 text-center">
                <p className="text-lg font-black uppercase text-[#D7BB7B]">
                  🏆 Fim de jogo!
                </p>
                <p className="text-sm font-bold">
                  {teams.find((team) => team.score >= 12)?.name} venceu!
                </p>
                <p className="text-[9px] uppercase text-[#E6D9B9]/60">
                  Vitória registrada no histórico
                </p>
              </div>
            )}

            {/* PEDIDO DE TRUCO */}
            {pendingTruco && !gameOver && (
              <div className="rounded-lg border-2 border-[#B89550] bg-[#073D2D] p-3 text-center shadow-lg">
                <p className="text-xs font-black uppercase text-[#D7BB7B] sm:text-sm">
                  🃏 {teams[pendingTruco.requester].name} pediu {stakeName(pendingTruco.value)}!
                </p>

                <p className="my-2 text-[10px] text-[#E6D9B9]/70">
                  {teams[pendingTruco.requester === 0 ? 1 : 0].name}, qual é sua resposta?
                </p>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={acceptTruco}
                    className="rounded-md bg-[#B89550] px-1 py-3 text-[9px] font-black uppercase text-[#101513] sm:text-xs"
                  >
                    Aceitar
                  </button>

                  <button
                    onClick={runFromTruco}
                    className="rounded-md border border-[#68736D] bg-[#171E1A] px-1 py-3 text-[9px] font-black uppercase text-[#E6D9B9] sm:text-xs"
                  >
                    Correr
                  </button>

                  {nextStake(pendingTruco.value) ? (
                    <button
                      onClick={raiseTruco}
                      className="rounded-md border border-[#B89550] bg-[#101513] px-1 py-3 text-[9px] font-black uppercase text-[#D7BB7B] sm:text-xs"
                    >
                      Aumentar
                    </button>
                  ) : (
                    <div className="flex items-center justify-center rounded-md border border-[#68736D]/40 text-[8px] uppercase text-[#68736D]">
                      Limite
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PLACAR DAS EQUIPES */}
            <div className="grid grid-cols-2 gap-2 sm:gap-4">
              {teams.map((team, index) => (
                <article
                  key={index}
                  className="relative overflow-hidden rounded-xl border border-[#B89550]/50 bg-[#073D2D] p-2 shadow-[0_8px_25px_rgba(0,0,0,0.3)] sm:p-4"
                >
                  <div className="pointer-events-none absolute right-2 top-0 text-5xl text-[#B89550] opacity-10">
                    {index === 0 ? "♠" : "♥"}
                  </div>

                  <div className="relative text-center">
                    <p className="text-[8px] font-black uppercase tracking-widest text-[#B89550] sm:text-[10px]">
                      Equipe {index + 1}
                    </p>

                    <input
                      value={team.name}
                      onChange={(e) => changeName(index, e.target.value)}
                      maxLength={24}
                      disabled={gameOver}
                      aria-label={`Nome da equipe ${index + 1}`}
                      className="my-1 w-full border-b border-[#B89550]/30 bg-transparent pb-1 text-center text-sm font-black text-[#E6D9B9] outline-none focus:border-[#D7BB7B] disabled:opacity-60 sm:text-lg"
                    />

                    <div className="my-1 text-5xl font-black tabular-nums tracking-tighter text-[#D7BB7B] sm:text-7xl">
                      {String(team.score).padStart(2, "0")}
                    </div>

                    <p className="mb-2 text-[8px] font-black uppercase tracking-widest text-[#E6D9B9]/50">
                      TENTOS
                    </p>

                    {/* MARCADORES DE PONTOS */}
                    <div className="mb-3 grid grid-cols-12 gap-[2px]">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <div
                          key={i}
                          className={`h-2 rounded-[2px] border sm:h-3 ${
                            i < team.score
                              ? "border-[#D7BB7B] bg-[#B89550]"
                              : "border-[#E6D9B9]/10 bg-[#101513]/50"
                          }`}
                        />
                      ))}
                    </div>

                    {/* COMANDOS DA EQUIPE */}
                    {!gameOver && !pendingTruco && (
                      <div className="space-y-1.5">
                        <button
                          onClick={() => finishHand(index)}
                          className="w-full rounded-md border border-[#D7BB7B] bg-[#B89550] px-1 py-2.5 text-[9px] font-black uppercase text-[#101513] shadow sm:text-xs"
                        >
                          Venceu a mão +{currentStake}
                        </button>

                        {next && (
                          <button
                            onClick={() => requestTruco(index as 0 | 1)}
                            className="w-full rounded-md border border-[#B89550]/70 bg-[#101513]/50 px-1 py-2 text-[9px] font-black uppercase text-[#D7BB7B] sm:text-xs"
                          >
                            Pedir {next}
                          </button>
                        )}

                        {/* ADICIONAR 1 TENTO */}
                        <button
                          onClick={() => addPoint(index)}
                          disabled={team.score >= 12}
                          className="w-full rounded-md border border-[#B89550]/60 bg-[#073D2D] px-1 py-2 text-[9px] font-black uppercase text-[#D7BB7B] transition hover:bg-[#0A503B] disabled:opacity-20 sm:text-xs"
                        >
                          + Adicionar 1 tento
                        </button>

                        {/* RETIRAR 1 TENTO */}
                        <button
                          disabled={team.score === 0}
                          onClick={() => undoPoint(index)}
                          className="w-full py-1 text-[8px] font-bold uppercase text-[#E6D9B9]/60 underline underline-offset-2 disabled:opacity-20 sm:text-[10px]"
                        >
                          − Retirar 1 tento
                        </button>
                      </div>
                    )}

                    {pendingTruco && !gameOver && (
                      <p className="rounded-md bg-[#101513]/50 p-3 text-[8px] font-bold uppercase text-[#E6D9B9]/60">
                        Aguardando resposta
                      </p>
                    )}

                    {gameOver && (
                      <p className="rounded-md bg-[#101513]/50 p-2 text-[9px] font-bold uppercase text-[#D7BB7B]">
                        Partida encerrada
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>

            {/* PROGRESSÃO DO TRUCO */}
            <div className="rounded-lg border border-[#B89550]/25 bg-[#151D18] p-2">
              <p className="mb-2 text-center text-[8px] font-black uppercase tracking-widest text-[#B89550]">
                Progressão dos tentos
              </p>

              <div className="grid grid-cols-5 gap-1">
                {progression.map((value) => (
                  <div
                    key={value}
                    className={`rounded-md border py-2 text-center ${
                      currentStake === value
                        ? "border-[#B89550] bg-[#B89550] text-[#101513]"
                        : "border-[#68736D]/30 bg-[#101513] text-[#68736D]"
                    }`}
                  >
                    <p className="text-sm font-black">{value}</p>
                    <p className="text-[7px] font-bold uppercase">
                      {stakeName(value)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* NOVA PARTIDA */}
            <button
              onClick={newGame}
              className="w-full rounded-lg border border-[#D7BB7B] bg-[#B89550] py-3 text-[10px] font-black uppercase tracking-[0.2em] text-[#101513] shadow-lg transition hover:bg-[#D7BB7B] sm:text-xs"
            >
              ♣ Nova partida
            </button>

            <div className="flex items-center justify-between px-1 text-[8px] uppercase tracking-wider text-[#68736D]">
              <span>Gustta Truco 🦈</span>
              <span>Partida até 12 tentos</span>
            </div>
          </section>
        ) : (
          /* HISTÓRICO */
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[9px] uppercase tracking-widest text-[#68736D]">
                  Registro das partidas
                </p>
                <h2 className="text-xl font-black uppercase text-[#D7BB7B]">
                  ♦ Histórico
                </h2>
              </div>

              {history.length > 0 && (
                <button
                  onClick={clearHistory}
                  className="rounded-md border border-[#68736D]/50 px-3 py-2 text-[9px] font-bold uppercase text-[#E6D9B9]"
                >
                  Limpar histórico
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="rounded-lg border border-[#B89550]/30 bg-[#151D18] p-10 text-center">
                <p className="text-4xl">🃏</p>
                <p className="mt-3 text-xs font-black uppercase text-[#D7BB7B]">
                  Nenhuma partida registrada
                </p>
                <p className="mt-2 text-[10px] text-[#68736D]">
                  Suas partidas finalizadas aparecerão aqui.
                </p>
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {history.map((game) => (
                  <article
                    key={game.id}
                    className="rounded-lg border border-[#B89550]/30 bg-[#151D18] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[9px] font-black uppercase text-[#B89550]">
                          Truco {game.mode}
                        </p>

                        <p className="mt-2 break-words text-sm font-black text-[#E6D9B9]">
                          {game.teams[0].name}{" "}
                          <span className="text-[#D7BB7B]">
                            {game.teams[0].score} × {game.teams[1].score}
                          </span>{" "}
                          {game.teams[1].name}
                        </p>

                        <p className="mt-1 text-[9px] text-[#68736D]">
                          {new Date(game.date).toLocaleString("pt-BR")}
                        </p>

                        <p className="mt-1 text-[9px] font-bold uppercase text-[#D7BB7B]">
                          🏆 Vencedor: {game.winner}
                        </p>
                      </div>

                      <button
                        onClick={() => deleteHistory(game.id)}
                        aria-label="Excluir partida"
                        className="shrink-0 rounded-md border border-[#68736D]/40 px-2 py-2 text-[8px] font-bold uppercase text-[#68736D] hover:border-red-400 hover:text-red-300"
                      >
                        Excluir
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        <footer className="mt-4 border-t border-[#B89550]/20 pt-3 text-center">
          <p className="text-[8px] uppercase tracking-[0.25em] text-[#68736D]">
            Feito para quem gosta de jogar 🦈
          </p>
        </footer>
      </div>
    </main>
  );
}
