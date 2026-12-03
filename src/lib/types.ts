export type RoundStatus = "open" | "locked" | "revealed";
export type Choice = "a" | "b";

export type EventRecord = {
  id: string;
  slug: string;
  title: string;
};

export type RoundRecord = {
  id: string;
  event_id: string;
  round_number: number;
  prompt: string;
  option_a: string;
  option_b: string;
  desk_pick: Choice | null;
  status: RoundStatus;
  votes_a: number | null;
  votes_b: number | null;
  result: Choice | null;
  opened_at: string;
  locked_at: string | null;
  revealed_at: string | null;
};

export type EventState = {
  event: EventRecord | null;
  round: RoundRecord | null;
};
