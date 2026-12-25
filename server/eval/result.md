# Extraction accuracy

Run on 2026-12-25 with sarvam-105b-conversations, on 37 invented Hinglish and Hindi messages.

| Measure | Result |
| --- | --- |
| Things to remember that were found | 91% (21/23) |
| Listed items that were worth listing | 88% (21/24) |
| Found items with the right type | 90% (19/21) |
| Found items with the wrong done/open status | 1 |
| Items rejected for unsupported quotes | 0 |

## Missed

- Papa: Internet bahut slow chal raha hai 2 din se  (expected question or request or info)
- Sneha: मम्मी मैं संडे को आऊंगी  (expected promise)

## Listed but should not be

- Sneha: ho gaya papa, book kar diya  (listed as promise)
- Sneha: battery badal ke dekho maa, drawer mein nayi rakhi hai  (listed as promise)

## Wrong type

- Sneha: papa 15 tareekh last date hai  (expected date, got info)
- Maa: TV ka remote kaam nhi kr rha, kya karu?  (expected question, got request)

## Wrong status

- Maa: phone mein storage full dikha raha hai, photo nahi le pa rahi  (not answered, shown done)

## Note added after the run

This run was made before a last one-line prompt change.
