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

    if state.current_turn_count:
        system_prompt += """
- Optionally prefix ONE sentence that directly answers the opponent with
  [[COUNTER]] for a counterargument or [[OBJECTION]] for a disputed premise.
  Use neither for an ordinary reply. Never explain these markers."""

    if intent != TurnIntent.OPENING:
        system_prompt += """
- Answer a specific claim from the last reply in your own voice.
- If your final sentence delivers a sharp payoff to that claim, prefix
  that sentence with [[HIT]] once, after any counter or objection marker.
  Otherwise omit the hit marker.
- Never explain the marker or include other stage directions."""

    user_prompt = f"""Topic: {state.topic}

Debate History:
{history_str}

Your Role This Turn: {intent.name}
Instruction: {get_intent_instruction(intent)}

Deliver your turn now."""

    return system_prompt, user_prompt


# Stream the ordinary prefix. From the first potential cue, hold the suffix
# until we can rule out duplicate cues and validate the final punchline.
_WORDS = ("COUNTER", "OBJECTION", "HIT")
_PARTS = "|".join(word[:i] for word in _WORDS for i in range(1, len(word)))
_CANDIDATE = re.compile(
    rf"\[{{1,2}}\s*(?:(?:{'|'.join(_WORDS)})\b|(?:{_PARTS})?\Z)", re.I
)
_RESERVED = re.compile(
    rf"\[{{1,2}}\s*(?P<word>{'|'.join(_WORDS)})\b\s*\]{{0,2}}|\[\[\s*(?:{_PARTS})?$",
    re.I,
)
_END = (".", "!", "?", "…", "。", "！", "？")


async def dialogue(
    chunks: AsyncIterable[str], eligible: bool, reply: bool = False
) -> AsyncGenerator[tuple[str, str | int | dict[str, str | int]], None]:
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

    text = prefix
    cursor = 0
    cues: dict[str, list[tuple[int, str]]] = {"hit": [], "callout": []}
    for marker in _RESERVED.finditer(tail):
        text += tail[cursor : marker.start()]
        cursor = marker.end()
        while cursor < len(tail) and tail[cursor].isspace():
            cursor += 1
        if text and not text[-1].isspace() and text.endswith(_END):
            text += " "
        word = (marker.group("word") or "").upper()
        if marker.group() == f"[[{word}]]":
            cues["hit" if word == "HIT" else "callout"].append((len(text), word))
    text = (text + tail[cursor:]).rstrip()
    events = []
    for kind, entries in cues.items():
        if len(entries) != 1:
            continue
        pos, word = entries[0]
        line = text[pos:]
        if (pos and not text[:pos].rstrip().endswith(_END)) or not any(
            char.isalnum() for char in re.split(r"[.!?。！？]\s+", line, 1)[0]
        ):
            continue
        if kind == "hit" and eligible and not re.search(r"[.!?。！？]\s+\S", line):
            events.append((pos, word))
        elif kind == "callout" and reply:
            events.append((pos, word))

    emitted = len(prefix)
    for pos, word in sorted(events):
        if pos > emitted:
            yield "chunk", text[emitted:pos]
        emitted = pos
        offset = len(text[:pos].encode("utf-16-le")) // 2
        if word == "HIT":
            yield "punchline", offset
        else:
            yield "callout", {"kind": word.lower(), "offset": offset}
    if text[emitted:]:
        yield "chunk", text[emitted:]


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
    async for kind, value in dialogue(
        chunks, intent != TurnIntent.OPENING, state.current_turn_count > 0
    ):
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
