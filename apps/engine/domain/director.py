import re
from collections.abc import AsyncGenerator, AsyncIterable
from typing import Any

from domain.personas import get_persona
from domain.schemas import DebateTurn, MatchState, TurnIntent
from infra.llm_client import llm


def get_turn_intent(current_turn: int, max_turns: int) -> TurnIntent:
    """Calculates the dramatic intent of the turn based on progression."""
    if current_turn < 2:
        return TurnIntent.OPENING
    elif current_turn >= max_turns - 2:
        return TurnIntent.CLOSING
    elif current_turn % 2 == 0:
        return TurnIntent.COUNTER
    else:
        return TurnIntent.REBUTTAL


def get_intent_instruction(intent: TurnIntent) -> str:
    """Map intent to strict LLM directives."""
    instructions = {
        TurnIntent.OPENING: "Establish your fundamental stance on the topic. Be bold and provocative.",
        TurnIntent.COUNTER: "Directly attack the core premise of your opponent's last message.",
        TurnIntent.REBUTTAL: "Identify a logical fallacy or weakness in the opponent's argument and exploit it.",
        TurnIntent.CLOSING: "Deliver a final, mic-drop summary of why your philosophy triumphs. No new arguments.",
    }
    return instructions[intent]


def build_prompts(
    state: MatchState, speaker_id: str, intent: TurnIntent
) -> tuple[str, str]:
    """Compiles the System and User prompts for the LLM."""
    persona = get_persona(speaker_id)

    # Compile History
    history_lines = []
    for turn in state.turns:
        p = get_persona(turn.speaker_id)
        history_lines.append(f"[{p.name}]: {turn.text}")

    history_str = (
        "\n\n".join(history_lines)
        if history_lines
        else "(The debate is just beginning.)"
    )

    system_prompt = f"""You are an AI actor in a theatrical debate game.
Your Persona: {persona.name} ({persona.tagline})
Voice: {persona.voice}
Strategy: {persona.strategy}
Weakness: {persona.weakness}

STRICT RULES:
- NEVER break character.
- NEVER use pleasantries (e.g., "Hello", "As an AI", "I understand").
- Keep it punchy and dramatic. Maximum 60 words and 4 sentences per turn.
- Speak directly to the audience or your opponent."""

    if intent != TurnIntent.OPENING:
        system_prompt += """
- Answer a specific claim from the last reply in your own voice.
- If your final sentence delivers a sharp payoff to that claim, prefix
  that sentence with [[HIT]] once. Otherwise omit the marker.
- Never explain the marker or include other stage directions."""

    user_prompt = f"""Topic: {state.topic}

Debate History:
{history_str}

Your Role This Turn: {intent.name}
Instruction: {get_intent_instruction(intent)}

Deliver your turn now."""

    return system_prompt, user_prompt


# Only the potential final sentence needs buffering. Validate it before
# emitting a cue so malformed output cannot trigger an irreversible hit.
_MARKER = "[[HIT]]"
# Hold incomplete marker prefixes across chunks. Release ordinary brackets
# as soon as they stop matching, even if another marker could follow.
_CANDIDATE = re.compile(r"\[{1,2}\s*(?:hit\b|(?:h|hi)?\Z)", re.I)
_RESERVED = re.compile(r"\[{1,2}\s*hit\s*\]{1,2}|\[\[HIT\b|\[\[(?:H|HI)?$", re.I)


async def dialogue(
    chunks: AsyncIterable[str], eligible: bool
) -> AsyncGenerator[tuple[str, str | int], None]:
    prefix = ""
    tail = ""
    async for chunk in chunks:
        pending = tail + chunk
        candidate = _CANDIDATE.search(pending)
        split = candidate.start() if candidate else len(pending)
        plain, tail = pending[:split], pending[split:]
        if not prefix:
            plain = plain.lstrip()
        if plain:
            prefix += plain
            yield "chunk", plain

    if not tail:
        return
    markers = list(_RESERVED.finditer(tail))
    if eligible and len(markers) == 1 and markers[0].group() == _MARKER:
        before, _, after = tail.partition(_MARKER)
        line = after.strip()
        intro = (prefix + before).lstrip()
        if (
            (
                not intro
                or intro.rstrip().endswith((".", "!", "?", "…", "。", "！", "？"))
            )
            and any(char.isalnum() for char in line)
            and not re.search(r"[.!?。！？]\s+\S", line)
        ):
            if intro and not intro[-1].isspace():
                intro += " "
            if extra := intro[len(prefix) :]:
                yield "chunk", extra
            # JS indexes strings in UTF-16 code units.
            yield "punchline", len(intro.encode("utf-16-le")) // 2
            yield "chunk", line
            return
    clean = _RESERVED.sub("", tail).rstrip()
    if not prefix:
        clean = clean.lstrip()
    if clean:
        yield "chunk", clean


async def execute_turn(state: MatchState) -> AsyncGenerator[tuple[str, Any], None]:
    """
    Execute a single turn.
    Yields start, cleaned chunks, an optional punchline cue and end.
    Mutates the state by appending the completed turn.
    """
    if state.current_turn_count >= state.max_turns:
        return

    is_fighter_a = state.current_turn_count % 2 == 0
    speaker_id = state.fighter_a if is_fighter_a else state.fighter_b

    intent = get_turn_intent(state.current_turn_count, state.max_turns)
    system_prompt, user_prompt = build_prompts(state, speaker_id, intent)

    yield (
        "start",
        {
            "speaker_id": speaker_id,
            "intent": intent.value,
        },
    )

    full_text = ""
    chunks = llm.stream_generation(system_prompt, user_prompt)
    async for kind, value in dialogue(chunks, intent != TurnIntent.OPENING):
        if isinstance(value, str):
            full_text += value
        yield kind, value

    if not full_text.strip():
        raise ValueError("Empty debate turn")
    completed_turn = DebateTurn(
        speaker_id=speaker_id,
        text=full_text.strip(),
        intent=intent,
    )
    state.turns.append(completed_turn)

    yield ("end", full_text.strip())
