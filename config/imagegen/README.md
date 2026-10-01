# Question-bank ImageGen assets

`question-bank-prompts.jsonl` is the reproducible prompt manifest for the
photorealistic objects derived from the teacher source material.

The OpenAI-compatible Image API is exposed at
`http://127.0.0.1:20128/v1`. On this machine the active 9Router model is
`cx/gpt-5.5-image`; using the unqualified `gpt-image-2` name selects the
unconfigured `openai` provider and returns a credentials error.

The bundled ImageGen CLI validates model names before making the request, so
use the API directly for this provider-qualified model:

Generate review PNGs without modifying the public assets:

```bash
api_key=$(/usr/bin/jq -r '.OPENAI_API_KEY' /Users/haile/.codex/auth.json)
curl -sS http://127.0.0.1:20128/v1/images/generations \
  -H "Authorization: Bearer $api_key" \
  -H 'Content-Type: application/json' \
  --data '{"model":"cx/gpt-5.5-image","prompt":"...","size":"1024x1024","quality":"high","output_format":"png"}'
```

Keep mathematical labels and measurement text deterministic. For the four
reviewed question-bank figures, ImageGen produced the clean base drawing and
`scripts/annotate-question-bank-imagegen.py` added the exact measurements and
captions. Review the finished figure against the teacher PDF before publishing.

## Expanded 1,800-question bank

Create the reproducible 216-object manifest, generate the review PNGs, then
publish optimized WebP files:

```bash
pnpm question-bank:imagegen-manifest
pnpm question-bank:publish-images
```

Generate each manifest prompt through the same endpoint and model before
running the publish command.

ImageGen never renders mathematical labels. The application adds exact
geometry, dimensions, highlights and comparison labels with deterministic SVG
and HTML overlays.
