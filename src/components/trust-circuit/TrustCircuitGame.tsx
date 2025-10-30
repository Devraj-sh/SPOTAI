import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Users, Copy, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Room } from "./types";
import GameRoom from "./GameRoom";

interface TrustCircuitGameProps {
  onBack: () => void;
}

const generateRoomCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

const TrustCircuitGame = ({ onBack }: TrustCircuitGameProps) => {
  const { toast } = useToast();
  const [mode, setMode] = useState<'menu' | 'create' | 'join' | 'playing'>('menu');
  const [roomCode, setRoomCode] = useState('');
  const [playerId] = useState(() => `player_${Math.random().toString(36).substr(2, 9)}`);
  const [currentRoom, setCurrentRoom] = useState<Room | null>(null);
  const [copied, setCopied] = useState(false);

  const createRoom = async () => {
    const code = generateRoomCode();
    
    const { data, error } = await supabase
      .from('rooms')
      .insert({
        room_code: code,
        player_1_id: playerId,
        game_state: 'lobby'
      })
      .select()
      .single();

    if (error) {
      toast({
        title: "Error",
        description: "Failed to create room",
        variant: "destructive"
      });
      return;
    }

    setCurrentRoom(data as Room);
    setRoomCode(code);
    setMode('create');
  };

  const joinRoom = async () => {
    if (!roomCode.trim()) {
      toast({
        title: "Error",
        description: "Please enter a room code",
        variant: "destructive"
      });
      return;
    }

    const { data: room, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('room_code', roomCode.toUpperCase())
      .single();

    if (error || !room) {
      toast({
        title: "Error",
        description: "Room not found",
        variant: "destructive"
      });
      return;
    }

    if (room.player_2_id) {
      toast({
        title: "Error",
        description: "Room is full",
        variant: "destructive"
      });
      return;
    }

    // Assign roles randomly
    const roles: ('human_thinker' | 'ai_bot')[] = ['human_thinker', 'ai_bot'];
    const shuffled = roles.sort(() => Math.random() - 0.5);

    // Fetch first content pair
    const { data: content } = await supabase
      .from('content_pairs')
      .select('*')
      .limit(1)
      .single();

    const { data: updatedRoom, error: updateError } = await supabase
      .from('rooms')
      .update({
        player_2_id: playerId,
        player_1_role: shuffled[0],
        player_2_role: shuffled[1],
        current_round: 1,
        game_state: 'round_1_choice',
        round_data: { content_id: content?.id }
      })
      .eq('id', room.id)
      .select()
      .single();

    if (updateError) {
      toast({
        title: "Error",
        description: "Failed to join room",
        variant: "destructive"
      });
      return;
    }

    setCurrentRoom(updatedRoom as Room);
    setMode('playing');
  };

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "Copied!",
      description: "Room code copied to clipboard"
    });
  };

  useEffect(() => {
    if (!currentRoom) return;

    const channel = supabase
      .channel(`room_${currentRoom.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${currentRoom.id}`
        },
        (payload) => {
          if (payload.eventType === 'UPDATE') {
            setCurrentRoom(payload.new as Room);
            if (payload.new.game_state === 'round_1_choice' && mode === 'create') {
              setMode('playing');
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentRoom?.id, mode]);

  if (mode === 'playing' && currentRoom) {
    return <GameRoom room={currentRoom} playerId={playerId} onBack={onBack} />;
  }

  if (mode === 'create' && currentRoom) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-primary/5 to-secondary/5">
        <header className="border-b border-border backdrop-blur-sm bg-background/80">
          <div className="container mx-auto px-4 py-4">
            <Button
              variant="ghost"
              onClick={onBack}
              className="hover:bg-primary/10"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Back
            </Button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="playful-card max-w-md w-full">
            <CardHeader>
              <CardTitle className="text-3xl text-center gradient-text">
                Waiting for Player 2...
              </CardTitle>
              <CardDescription className="text-center">
                Share this code with your friend
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-2">
                <Input
                  value={roomCode}
                  readOnly
                  className="text-center text-2xl font-bold tracking-widest"
                />
                <Button
                  size="icon"
                  onClick={copyRoomCode}
                  className="shrink-0"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
              
              <div className="animate-pulse flex justify-center">
                <Users className="w-16 h-16 text-primary" />
              </div>

              <p className="text-center text-sm text-muted-foreground">
                Game will start automatically when player 2 joins
              </p>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  if (mode === 'join') {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-primary/5 to-secondary/5">
        <header className="border-b border-border backdrop-blur-sm bg-background/80">
          <div className="container mx-auto px-4 py-4">
            <Button
              variant="ghost"
              onClick={() => setMode('menu')}
              className="hover:bg-primary/10"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Back
            </Button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="playful-card max-w-md w-full">
            <CardHeader>
              <CardTitle className="text-3xl text-center gradient-text">
                Join Room
              </CardTitle>
              <CardDescription className="text-center">
                Enter the 6-character room code
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                placeholder="AB12CD"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                maxLength={6}
                className="text-center text-2xl font-bold tracking-widest uppercase"
              />
              <Button
                onClick={joinRoom}
                className="w-full"
                size="lg"
              >
                Join Game
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-primary/5 to-secondary/5">
      <header className="border-b border-border backdrop-blur-sm bg-background/80">
        <div className="container mx-auto px-4 py-4">
          <Button
            variant="ghost"
            onClick={onBack}
            className="hover:bg-primary/10"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back
          </Button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-4xl w-full space-y-8">
          <div className="text-center space-y-4 animate-fade-in-up">
            <h2 className="text-5xl font-bold gradient-text">TRUST CIRCUIT</h2>
            <p className="text-xl text-muted-foreground">Spot the Fake</p>
            <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
              A two-player psychological puzzle game. One of you plays as Human Thinker 🧠, 
              the other as AI Bot 🤖. Identify content, share reasoning, and decide: 
              Collaborate or Optimize?
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <Card 
              className="playful-card cursor-pointer group hover:scale-105 transition-transform"
              onClick={createRoom}
            >
              <CardHeader>
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Users className="w-8 h-8 text-white" />
                </div>
                <CardTitle className="text-2xl">Create Room</CardTitle>
                <CardDescription>
                  Start a new game and invite a friend
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>🎮 Host a new game session</li>
                  <li>🔗 Get a shareable room code</li>
                  <li>👥 Wait for player 2 to join</li>
                  <li>🚀 Auto-start when ready</li>
                </ul>
              </CardContent>
            </Card>

            <Card 
              className="playful-card cursor-pointer group hover:scale-105 transition-transform"
              onClick={() => setMode('join')}
            >
              <CardHeader>
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-accent to-playful-pink flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Users className="w-8 h-8 text-white" />
                </div>
                <CardTitle className="text-2xl">Join Room</CardTitle>
                <CardDescription>
                  Enter a code and join a friend
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>🔑 Enter the 6-character code</li>
                  <li>🎭 Get assigned your role</li>
                  <li>🎯 Start playing immediately</li>
                  <li>💬 Chat with your opponent</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default TrustCircuitGame;
