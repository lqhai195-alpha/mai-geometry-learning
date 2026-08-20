# Question-bank ImageGen assets

`question-bank-prompts.jsonl` is the reproducible prompt manifest for the
photorealistic objects derived from the teacher source material.

The bundled Codex ImageGen CLI remains the only generator. On this machine,
9Router maps `gpt-image-2` to the available image model and exposes the
OpenAI-compatible Image API at `http://127.0.0.1:20128/v1`.

Generate review PNGs without modifying the public assets:

```bash
OPENAI_BASE_URL=http://127.0.0.1:20128/v1 \
OPENAI_API_KEY=9router-local \
"$HOME/.codex/venvs/imagegen/bin/python" \
"$HOME/.codex/skills/.system/imagegen/scripts/image_gen.py" generate-batch \
  --input config/imagegen/question-bank-prompts.jsonl \
  --out-dir output/imagegen/question-bank \
  --model gpt-image-2 \
  --quality high \
  --output-format png \
  --concurrency 3
```

Do not use ImageGen for dimension-sensitive diagrams, nets, mathematical
labels, or measurement text. Those assets stay deterministic and should be
redrawn as SVG when upgraded.

## Expanded 1,800-question bank

Create the reproducible 216-object manifest, generate the review PNGs, then
publish optimized WebP files:

```bash
pnpm question-bank:imagegen-manifest

OPENAI_BASE_URL=http://127.0.0.1:20128/v1 \
OPENAI_API_KEY=9router-local \
"$HOME/.codex/venvs/imagegen/bin/python" \
"$HOME/.codex/skills/.system/imagegen/scripts/image_gen.py" generate-batch \
  --input config/imagegen/question-bank-1800-prompts.jsonl \
  --out-dir output/imagegen/question-bank-1800 \
  --model gpt-image-2 \
  --quality medium \
  --output-format png \
  --concurrency 3

pnpm question-bank:publish-images
```

ImageGen never renders mathematical labels. The application adds exact
geometry, dimensions, highlights and comparison labels with deterministic SVG
and HTML overlays.
