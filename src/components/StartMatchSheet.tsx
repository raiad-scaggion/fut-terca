import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { startMatch } from "../data/match";
import { matchLabel } from "../lib/cup";
import type { Player } from "../lib/players";
import type { Match, Session } from "../lib/session";

const MIN_MINUTES = 1;
const MAX_MINUTES = 60;

type StartMatchSheetProps = {
  session: Session;
  match: Match;
  // Set only when the live pointer names a match that isn't running, so the start may replace it.
  staleId: string | null;
  byId: Map<string, Player>;
  onClose: () => void;
};

export function StartMatchSheet({ session, match, staleId, byId, onClose }: StartMatchSheetProps) {
  const navigate = useNavigate();
  const lastPlayed = [...session.matches].reverse().find((item) => item.keepers);
  const [first, second] = session.keeperIds;
  const tonight = (id: string | undefined) => (id && session.keeperIds.includes(id) ? id : undefined);

  const [homeKeeper, setHomeKeeper] = useState(tonight(lastPlayed?.keepers?.home) ?? first);
  const [awayKeeper, setAwayKeeper] = useState(() => {
    const last = tonight(lastPlayed?.keepers?.away);
    return last && last !== homeKeeper ? last : session.keeperIds.find((id) => id !== homeKeeper) ?? second;
  });
  const [minutes, setMinutes] = useState(Math.round((lastPlayed?.timer?.durationSec ?? match.timer?.durationSec ?? 600) / 60));
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  const home = session.teams.find((team) => team.id === match.homeId);
  const away = session.teams.find((team) => team.id === match.awayId);
  const keeperName = (id: string) => byId.get(id)?.name ?? "Goleiro";

  // One keeper can't defend both goals, so picking the other side's keeper swaps them.
  const pick = (side: "home" | "away", id: string) => {
    const [mine, other, setMine, setOther] =
      side === "home" ? [homeKeeper, awayKeeper, setHomeKeeper, setAwayKeeper] : [awayKeeper, homeKeeper, setAwayKeeper, setHomeKeeper];
    if (id === other) {
      setOther(mine);
    }
    setMine(id);
  };

  const handleStart = async () => {
    setStarting(true);
    setError("");
    try {
      if (await startMatch(session.id, match.id, { home: homeKeeper, away: awayKeeper }, minutes * 60, staleId)) {
        navigate("/partida");
        return;
      }
      setError("Já tem uma partida em andamento.");
    } catch {
      setError("Não deu para começar a partida. Tente de novo.");
    }
    setStarting(false);
  };

  return (
    <div className="sheet-backdrop" onClick={() => !starting && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`Começar ${matchLabel(match)}`} onClick={(event) => event.stopPropagation()}>
        <div className="sheet__handle" aria-hidden="true" />
        <div className="sheet__header">
          <h2 className="sheet__title">{matchLabel(match)}</h2>
          <button type="button" className="button button--ghost" disabled={starting} onClick={onClose}>
            Fechar
          </button>
        </div>

        {([["home", home, homeKeeper], ["away", away, awayKeeper]] as const).map(([side, team, keeper]) => (
          <div key={side} className="form-field">
            <span className="form-field__label">Quem defende o {team?.name}?</span>
            <div className="segmented segmented--wrap" role="group" aria-label={`Goleiro do ${team?.name}`}>
              {session.keeperIds.map((id) => (
                <button key={id} type="button" className={`segmented__btn${keeper === id ? " is-active" : ""}`} onClick={() => pick(side, id)}>
                  {keeperName(id)}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="form-field">
          <span className="form-field__label">Minutos de jogo</span>
          <div className="minutes-stepper">
            <button type="button" className="stepper-btn" aria-label="Menos um minuto" disabled={minutes <= MIN_MINUTES} onClick={() => setMinutes(minutes - 1)}>
              −
            </button>
            <span className="minutes-stepper__value">{minutes}</span>
            <button type="button" className="stepper-btn" aria-label="Mais um minuto" disabled={minutes >= MAX_MINUTES} onClick={() => setMinutes(minutes + 1)}>
              +
            </button>
          </div>
        </div>

        {error && <p className="form-error">{error}</p>}

        <div className="sheet__actions">
          <button type="button" className="button button--primary" disabled={starting} onClick={handleStart}>
            {starting ? "Começando..." : "Começar partida"}
          </button>
        </div>
      </div>
    </div>
  );
}
