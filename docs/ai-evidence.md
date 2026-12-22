# AI evidence

[← Documentation](README.md)

| Claim | Status |
| --- | --- |
| The public game uses scripted strikes | **Yes.** Every public strike is labeled **Scripted fallback**. |
| The code can ask a model to choose a strike | **Yes, optionally.** The adapter is off by default. |
| A live model has chosen strikes | **Twice**, in one early experiment. |
| Deep Run has been verified with a live model | **No.** It has been tested with scripts and mock replies only. |
| Model selections have been shown to be reliable | **No.** Two requests can't show that. |

## The DD-02 experiment

On 22 December 2026, two live requests went to `openai/gpt-oss-20b` hosted by Groq. The question was narrow: with everything else fixed, does the order of the claims in a promise change the strike?

**Held constant:** seed 1042, the Export feature, the actions Build → Test → Build, the two eligible risks, strict structured output, low reasoning effort and a 512-token completion limit.

**Changed:** the order of the two claims.

| | Request 1 | Request 2 |
| --- | --- | --- |
| Promise | Export a PDF offline. Export a huge attachment. | Export a huge attachment. Export a PDF offline. |
| Risk selected | Network Lost | Huge Attachment |
| Exact quote | “Export a PDF offline” | “Export a huge attachment” |
| Blocks standing | Export, Themes, Badges | Export, Themes |
| HTTP status | 200 | 200 |
| Latency | 553 ms | 547 ms |
| Input / output tokens | 255 / 98 | 255 / 101 |

The estimated cost of both requests, calculated from their token counts, was US$0.00015834.

## What it shows

Both replies were eligible, both quoted the promise exactly, and each chose the risk behind the first claim. For this pair of promises, changing the order changed the strike.

## What it doesn't show

- **Reliability.** Two observations can't predict the next selection.
- **Today's rules.** In the DD-02 build, one test protected a block against every risk. Tests now cover one named risk, so the same actions can end differently.
- **Deep Run.** Its contracts and two newer chambers have never been sent to a live provider.
- **Public play.** Neither request came from the public site.

## The original record

[`DD-02-results.jsonl`](../DD-02-results.jsonl) is the unedited record. The test suite checks its SHA-256 hash and replays both recorded selections, without contacting a provider:

```text
a989d1459e8d4f436d11db7a8b8ec319b6442b8401761b6dbe814f4c6a84ce76
```

## If you enable a model

Promises are sent to the provider you configure, including text typed in Practice mode. Keep sensitive information out of them. See [Security](security.md) for the limits and [Architecture](architecture.md#the-model-adapter) for how replies are checked.
