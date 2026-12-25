# Extraction accuracy

Run on 2026-12-25 with sarvam-105b-conversations, on 33 invented Hinglish and Hindi messages that were not used to tune the prompt.

| Measure | Result |
| --- | --- |
| Things to remember that were found | 95% (19/20) |
| Listed items that were worth listing | 95% (19/20) |
| Found items with the right type | 95% (18/19) |
| Found items with the wrong done/open status | 1 |
| Items rejected for unsupported quotes | 0 |

## Missed

- Daddy: bank wale KYC ke liye 22 tak bula rahe hain  (expected date)

## Listed but should not be

- Ritu: bhej di daddy, kal tak pahunch jayegi  (listed as promise)

## Wrong type

- Daddy: kal subah 6 baje station chhodne aa jaana  (expected request, got promise)

## Wrong status

- Daddy: meri dawai courier se bhej dena  (not answered, shown done)

## Note added after the run

The one "wrong status" line is a labelling mistake: the reply "bhej di daddy" does answer that request, so Sarvam was right. The label is now fixed. The table above is as the run produced it.
