import TrustCircuitGame from "./trust-circuit/TrustCircuitGame";

interface GameModeProps {
  onComplete: (score: number) => void;
  onBack: () => void;
}

const GameMode = ({ onBack }: GameModeProps) => {
  return <TrustCircuitGame onBack={onBack} />;
};

export default GameMode;
