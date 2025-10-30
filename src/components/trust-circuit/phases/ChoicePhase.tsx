import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Room, ContentPair } from "../types";

interface ChoicePhaseProps {
  room: Room;
  content: ContentPair | null;
  myRole: 'human_thinker' | 'ai_bot' | null;
  isPlayer1: boolean;
}

const ChoicePhase = ({ room, content, myRole, isPlayer1 }: ChoicePhaseProps) => {
  const [choice, setChoice] = useState<'a' | 'b' | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const hasChosen = isPlayer1 ? room.round_data.p1_choice : room.round_data.p2_choice;

  const submitChoice = async (selected: 'a' | 'b') => {
    if (submitting) return;
    setSubmitting(true);
    setChoice(selected);

    const updateKey = isPlayer1 ? 'p1_choice' : 'p2_choice';
    const newRoundData = { ...room.round_data, [updateKey]: selected };

    await supabase
      .from('rooms')
      .update({ round_data: newRoundData })
      .eq('id', room.id);

    // Check if both chose
    if ((isPlayer1 && newRoundData.p2_choice) || (!isPlayer1 && newRoundData.p1_choice)) {
      await supabase
        .from('rooms')
        .update({ game_state: `round_${room.current_round}_reveal` })
        .eq('id', room.id);
    }

    setSubmitting(false);
  };

  if (!content) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">Loading content...</div>
      </div>
    );
  }

  const isImageContent = content.round_type.includes('image');

  return (
    <div className="space-y-6 animate-fade-in-up">
      <Card className="playful-card">
        <CardHeader>
          <CardTitle className="text-3xl gradient-text">
            Round {room.current_round}: Make Your Choice
          </CardTitle>
          <CardDescription className="text-lg">
            {myRole === 'human_thinker' ? (
              <span>🧠 <strong>Your Goal:</strong> Find the <strong>Human-generated</strong> content</span>
            ) : (
              <span>🤖 <strong>Your Goal:</strong> Find the <strong>AI-generated</strong> content</span>
            )}
          </CardDescription>
        </CardHeader>
      </Card>

      {hasChosen ? (
        <Card className="playful-card">
          <CardContent className="pt-6 text-center">
            <div className="text-2xl mb-2">✅</div>
            <h3 className="text-xl font-semibold mb-2">Choice Submitted</h3>
            <p className="text-muted-foreground">Waiting for your opponent...</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          <Card 
            className={`playful-card cursor-pointer group hover:scale-105 transition-transform ${
              choice === 'a' ? 'ring-2 ring-primary' : ''
            }`}
            onClick={() => submitChoice('a')}
          >
            <CardHeader>
              <CardTitle>Option A</CardTitle>
            </CardHeader>
            <CardContent>
              {isImageContent ? (
                <img 
                  src={content.content_a} 
                  alt="Option A" 
                  className="w-full rounded-lg"
                />
              ) : (
                <p className="text-sm italic">&ldquo;{content.content_a}&rdquo;</p>
              )}
            </CardContent>
          </Card>

          <Card 
            className={`playful-card cursor-pointer group hover:scale-105 transition-transform ${
              choice === 'b' ? 'ring-2 ring-primary' : ''
            }`}
            onClick={() => submitChoice('b')}
          >
            <CardHeader>
              <CardTitle>Option B</CardTitle>
            </CardHeader>
            <CardContent>
              {isImageContent ? (
                <img 
                  src={content.content_b} 
                  alt="Option B" 
                  className="w-full rounded-lg"
                />
              ) : (
                <p className="text-sm italic">&ldquo;{content.content_b}&rdquo;</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default ChoicePhase;
