import asyncio
import json
import os
from collections.abc import AsyncGenerator
from typing import TypeVar

from dotenv import load_dotenv
from openai import AsyncOpenAI
from pydantic import BaseModel

load_dotenv()

T = TypeVar("T", bound=BaseModel)


class AsyncLLMClient:
    def __init__(self):
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            raise RuntimeError("OPENAI_API_KEY is required")

        self.client = AsyncOpenAI(
            base_url="https://api.groq.com/openai/v1",
            api_key=api_key,
            timeout=30,
            max_retries=1,
        )

        self.model = "openai/gpt-oss-20b"
        self.max_tokens = 1024
        self.temperature = 0.7

    async def stream_generation(
        self, system_prompt: str, prompt: str
    ) -> AsyncGenerator[str, None]:
        """Yield text chunks from an OpenAI-compatible async stream."""
        response = await asyncio.wait_for(
            self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": prompt},
                ],
                max_completion_tokens=self.max_tokens,
                temperature=self.temperature,
                reasoning_effort="low",
                stream=True,
            ),
            timeout=70,
        )

        finished = False
        async with response:
            async for chunk in response:
                if chunk.choices:
                    choice = chunk.choices[0]
                    if choice.delta.content:
                        yield choice.delta.content
                    if choice.finish_reason:
                        finished = choice.finish_reason == "stop"
        if not finished:
            raise ValueError("Incomplete generation")

    async def generate_structured(
        self, system_prompt: str, prompt: str, response_model: type[T]
    ) -> T:
        """Ask for JSON and validate the returned verdict locally."""
        example_dict = {key: "..." for key in response_model.model_fields.keys()}
        example_json = json.dumps(example_dict, indent=2)

        json_system_prompt = (
            f"{system_prompt}\n\n"
            f"IMPORTANT: You must output ONLY a valid JSON object.\n"
            f"Do not output schema definitions. Return the actual evaluated data matching this exact structure:\n"
            f"{example_json}"
        )

        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": json_system_prompt},
                {"role": "user", "content": prompt},
            ],
            response_format={"type": "json_object"},
            temperature=0.1,
            max_completion_tokens=1536,
            reasoning_effort="low",
        )

        if response.choices[0].finish_reason != "stop":
            raise ValueError("Incomplete verdict")
        raw_content = response.choices[0].message.content
        if raw_content is None:
            raise ValueError("LLM returned no content for structured response")
        return response_model.model_validate_json(raw_content)


# Singleton instance
llm = AsyncLLMClient()
